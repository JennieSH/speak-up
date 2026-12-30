import { createEmptyCard, fsrs, Rating as FsrsRating, type State } from 'ts-fsrs'
import type { Tag } from '../content/sentences'
import type { Progress, Rating, Review } from '../data/db'
import { newCardOrder, type DeckCard } from '../data/deck'

export const NEW_PER_DAY = 5
export const REVIEWS_PER_DAY = 30
/** 說不出來的句子，至少隔這麼多張再出現 */
const RETRY_GAP = 4
const DAY_STARTS_AT_HOUR = 4
/** 最多隔幾天。預設會拉到好幾個月，三個月內就練不到了。 */
const MAX_INTERVAL_DAYS = 30

const scheduler = fsrs({ enable_short_term: false, maximum_interval: MAX_INTERVAL_DAYS })
const RATINGS = { again: FsrsRating.Again, hard: FsrsRating.Hard, good: FsrsRating.Good } as const

/** 這個時間屬於哪個練習日，回傳那天凌晨 4 點（手機當地時間） */
export function dayStart(time: number, offsetDays = 0): number {
  const d = new Date(time)
  const beforeStart = d.getHours() < DAY_STARTS_AT_HOUR ? 1 : 0
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - beforeStart + offsetDays, DAY_STARTS_AT_HOUR).getTime()
}

export function schedule(id: string, previous: Progress | undefined, rating: Rating, now: number): Progress {
  const card = previous
    ? {
        due: new Date(previous.due),
        last_review: new Date(previous.lastReview),
        stability: previous.stability,
        difficulty: previous.difficulty,
        scheduled_days: previous.scheduledDays,
        learning_steps: previous.learningSteps,
        reps: previous.reps,
        lapses: previous.lapses,
        state: previous.state as State,
      }
    : createEmptyCard(new Date(now))
  const next = scheduler.next(card, new Date(now), RATINGS[rating]).card
  return {
    id,
    introducedAt: previous?.introducedAt ?? now,
    due: next.due.getTime(),
    lastReview: now,
    stability: next.stability,
    difficulty: next.difficulty,
    scheduledDays: next.scheduled_days,
    learningSteps: next.learning_steps,
    reps: next.reps,
    lapses: next.lapses,
    state: next.state,
  }
}

/** 同一天再練同一張，不會改變原本排好的複習日 */
export const applyRating = (id: string, previous: Progress | undefined, rating: Rating, now: number): Progress =>
  previous && previous.lastReview >= dayStart(now) ? previous : schedule(id, previous, rating, now)

/** 這樣評分的話，幾天後會再出現 */
export const daysUntilReview = (id: string, previous: Progress | undefined, rating: Rating, now: number): number =>
  Math.max(1, Math.round((dayStart(applyRating(id, previous, rating, now).due) - dayStart(now)) / 86_400_000))

export type QueueInput = {
  deck: DeckCard[]
  progress: Progress[]
  reviews: Review[]
  now: number
  tag?: Tag
  extraNew?: { dayStart: number; count: number }
}

/** done 是今天已經練完、不會再出現的張數。remaining 由 parts 三種加起來：複習、新句子、說不出來要重練的。 */
export type Queue = {
  next?: DeckCard
  done: number
  remaining: number
  parts: { review: number; fresh: number; retry: number }
  unseen: number
}

/** 今天的練習佇列完全由紀錄算出來，中途關掉 APP 也能接著練 */
export function buildQueue({ deck, progress, reviews, now, tag, extraNew }: QueueInput): Queue {
  const today = dayStart(now)
  const tomorrow = dayStart(now, 1)
  const progressById = new Map(progress.map((p) => [p.id, p]))
  const inTag = (c: DeckCard) => !tag || c.tag === tag

  const todayReviews = reviews.filter((r) => r.at >= today)
  const lastToday = new Map(todayReviews.map((r, index) => [r.cardId, { rating: r.rating, index }]))

  const due = deck
    .filter((c) => !lastToday.has(c.id) && (progressById.get(c.id)?.due ?? Infinity) < tomorrow)
    .sort((a, b) => progressById.get(a.id)!.due - progressById.get(b.id)!.due)
  const reviewed = [...lastToday.keys()].filter((id) => (progressById.get(id)?.introducedAt ?? today) < today).length
  const introduced = progress.filter((p) => p.introducedAt >= today).length

  const newQuota = reviewed + due.length >= REVIEWS_PER_DAY ? 0 : NEW_PER_DAY
  const extra = extraNew?.dayStart === today ? extraNew.count : 0
  const unseen = newCardOrder(deck).filter((c) => !progressById.has(c.id) && inTag(c))

  const review = due.filter(inTag).slice(0, Math.max(0, REVIEWS_PER_DAY - reviewed))
  const fresh = unseen.slice(0, Math.max(0, newQuota + extra - introduced))
  const main = [...review, ...fresh]
  const retries = deck
    .filter((c) => lastToday.get(c.id)?.rating === 'again' && inTag(c))
    .sort((a, b) => lastToday.get(a.id)!.index - lastToday.get(b.id)!.index)

  const retry = retries[0]
  const retryReady = retry && todayReviews.length - lastToday.get(retry.id)!.index > RETRY_GAP
  return {
    next: retryReady ? retry : (main[0] ?? retry),
    done: deck.filter((c) => lastToday.has(c.id) && lastToday.get(c.id)?.rating !== 'again' && inTag(c)).length,
    remaining: main.length + retries.length,
    parts: { review: review.length, fresh: fresh.length, retry: retries.length },
    unseen: unseen.length,
  }
}

/** 本週一到日各有沒有練，today 是今天的位置（0 是星期一） */
export function practiceWeek(reviews: Review[], now: number): { days: boolean[]; today: number } {
  const today = (new Date(dayStart(now)).getDay() + 6) % 7
  const practised = new Set(reviews.map((r) => dayStart(r.at)))
  return { days: Array.from({ length: 7 }, (_, i) => practised.has(dayStart(now, i - today))), today }
}

/** 練完後的小結。firstTry 是今天第一次遇到就說得出來的張數。 */
export function summarizeToday({ deck, progress, reviews, now }: Pick<QueueInput, 'deck' | 'progress' | 'reviews' | 'now'>) {
  const first = new Map<string, Rating>()
  for (const r of reviews) if (r.at >= dayStart(now) && !first.has(r.cardId)) first.set(r.cardId, r.rating)
  const inDeck = new Set(deck.map((c) => c.id))
  const due = progress.filter((p) => inDeck.has(p.id) && p.due < dayStart(now, 2)).length
  return {
    practised: first.size,
    firstTry: [...first.values()].filter((r) => r === 'good').length,
    dueTomorrow: Math.min(REVIEWS_PER_DAY, due),
  }
}
