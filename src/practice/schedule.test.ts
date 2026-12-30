import { expect, test } from 'vitest'
import { sentences, type Tag } from '../content/sentences'
import type { Progress, Rating, Review } from '../data/db'
import { mergeDeck, newCardOrder, type DeckCard } from '../data/deck'
import { applyRating, buildQueue, dayStart, daysUntilReview, practiceWeek, schedule, summarizeToday } from './schedule'

const DAY = 86_400_000
const at = (text: string) => new Date(text).getTime()
const NOW = at('2027-01-13T10:00:00') // 星期三
const deck = mergeDeck(sentences, [])

const seen = (id: string, due: number): Progress => ({
  ...schedule(id, undefined, 'good', NOW - 10 * DAY),
  due,
})
const review = (cardId: string, rating: Rating, time = NOW): Review => ({ id: 0, cardId, rating, at: time })
const mine = (id: string, createdAt: number): DeckCard => ({ ...deck[0]!, id, source: 'mine', createdAt })

/** 一路練到沒有下一張，回傳依序出現的 id */
function practise(rate: (id: string, times: number) => Rating, input: { tag?: Tag; extraNew?: number } = {}) {
  const progress = new Map<string, Progress>()
  const reviews: Review[] = []
  const shown: string[] = []
  const extraNew = input.extraNew ? { dayStart: dayStart(NOW), count: input.extraNew } : undefined
  for (let i = 0; i < 100; i++) {
    const { next } = buildQueue({ deck, progress: [...progress.values()], reviews, now: NOW, tag: input.tag, extraNew })
    if (!next) return shown
    shown.push(next.id)
    const rating = rate(next.id, shown.filter((id) => id === next.id).length)
    if (!progress.has(next.id)) progress.set(next.id, schedule(next.id, undefined, rating, NOW))
    reviews.push(review(next.id, rating))
  }
  throw new Error('佇列沒有結束')
}

test('凌晨 4 點換日', () => {
  expect(dayStart(at('2027-01-13T03:59:00'))).toBe(at('2027-01-12T04:00:00'))
  expect(dayStart(at('2027-01-13T04:00:00'))).toBe(at('2027-01-13T04:00:00'))
})

test('間隔：說不出來隔天再練，越熟隔越久，但不超過 30 天', () => {
  expect(schedule('a', undefined, 'again', NOW).due).toBe(NOW + DAY)
  let p = schedule('a', undefined, 'good', NOW)
  const intervals = [p.scheduledDays]
  for (let i = 0; i < 5; i++) {
    p = schedule('a', p, 'good', p.due)
    intervals.push(p.scheduledDays)
  }
  expect(intervals[1]).toBeGreaterThan(intervals[0]!)
  expect(Math.max(...intervals)).toBe(30)
  expect(p.introducedAt).toBe(NOW)
})

test('新句子：自己的優先，其餘各情境輪流', () => {
  const order = newCardOrder([...deck, mine('b', 2), mine('a', 1)])
  expect(order.slice(0, 9).map((c) => c.id)).toEqual([
    'a', 'b', 'repair-001', 'smalltalk-001', 'class-001', 'housing-001', 'travel-001', 'dining-001', 'repair-002',
  ])
})

test('一天只出 5 句新的，加練再多 5 句', () => {
  expect(practise(() => 'good')).toHaveLength(5)
  expect(practise(() => 'good', { extraNew: 5 })).toHaveLength(10)
})

test('只練某個情境', () => {
  const shown = practise(() => 'good', { tag: 'housing' })
  expect(shown).toHaveLength(5)
  expect(shown.every((id) => id.startsWith('housing'))).toBe(true)
})

test('說不出來的隔 4 張再出現，直到說出來為止', () => {
  const shown = practise((id, times) => (id === 'repair-001' && times < 3 ? 'again' : 'good'))
  expect(shown.slice(0, 6)).toEqual(['repair-001', 'smalltalk-001', 'class-001', 'housing-001', 'travel-001', 'repair-001'])
  expect(shown.filter((id) => id === 'repair-001')).toHaveLength(3)
})

test('複習最多 30 張，達到上限不出新句子，練到一半也不會多出來', () => {
  const progress = deck.slice(0, 40).map((c) => seen(c.id, NOW - DAY))
  expect(buildQueue({ deck, progress, reviews: [], now: NOW }).remaining).toBe(30)

  const done = progress.slice(0, 12).map((p) => ({ ...p, due: NOW + 9 * DAY }))
  const queue = buildQueue({
    deck,
    progress: [...done, ...progress.slice(12)],
    reviews: done.map((p) => review(p.id, 'good')),
    now: NOW,
  })
  expect(queue.remaining).toBe(18)
})

test('今天稍晚到期的也算今天，明天的不算', () => {
  const progress = [seen('repair-001', at('2027-01-14T03:00:00')), seen('repair-002', at('2027-01-14T05:00:00'))]
  const queue = buildQueue({ deck, progress, reviews: [], now: NOW })
  expect(queue.next?.id).toBe('repair-001')
  expect(queue.remaining).toBe(1 + 5)
})

test('本週紀錄從星期一算起，凌晨 4 點前算前一天', () => {
  const times = ['2027-01-10T20:00', '2027-01-11T03:00', '2027-01-12T09:00', '2027-01-12T21:00', '2027-01-14T03:00']
  const week = practiceWeek(times.map((t) => review('a', 'good', at(t))), NOW)
  expect(week).toEqual({ days: [false, true, true, false, false, false, false], today: 2 })
})

test('剩下的張數分成複習、新句子和重練，選範圍時只算那一類', () => {
  const progress = [seen('repair-001', NOW - DAY), { ...seen('repair-002', NOW + DAY), introducedAt: NOW }]
  const input = { deck, progress, reviews: [review('repair-002', 'again')], now: NOW }
  const all = buildQueue(input)
  expect(all.parts).toEqual({ review: 1, fresh: 4, retry: 1 })
  expect(all.remaining).toBe(6)
  expect(buildQueue({ ...input, tag: 'dining' }).parts).toEqual({ review: 0, fresh: 4, retry: 0 })
})

test('APP 更新內建句子：改過的不覆蓋，沒改過的換新', () => {
  const [a, b] = sentences as [(typeof sentences)[0], (typeof sentences)[0]]
  const updated = [{ ...a, answer: 'new a' }, { ...b, answer: 'new b' }]
  const merged = mergeDeck(updated, [{ ...a, answer: 'my a', createdAt: 1 }])
  expect(merged.map((c) => [c.answer, c.source])).toEqual([['my a', 'edited'], ['new b', 'builtin']])
})

test('按鈕上的天數和實際排定的複習日一致，而且越熟隔越久', () => {
  const hard = daysUntilReview('a', undefined, 'hard', NOW)
  const good = daysUntilReview('a', undefined, 'good', NOW)
  expect(hard).toBeGreaterThanOrEqual(1)
  expect(good).toBeGreaterThan(hard)
  const { due } = applyRating('a', undefined, 'good', NOW)
  expect(dayStart(due)).toBe(dayStart(NOW, good))
})

test('當天重練同一張，不會改變原本排好的複習日', () => {
  const first = applyRating('a', undefined, 'again', NOW)
  expect(applyRating('a', first, 'good', NOW + 60_000)).toBe(first)
  expect(applyRating('a', first, 'good', NOW + DAY)).not.toBe(first)
})

test('說不出來的句子還會再出現，所以不算進已完成的張數', () => {
  const [a, b] = deck
  const progress = [seen(a!.id, NOW + 3 * DAY), seen(b!.id, NOW + 3 * DAY)]
  const reviews = [review(a!.id, 'good'), review(b!.id, 'again')]
  expect(buildQueue({ deck, progress, reviews, now: NOW }).done).toBe(1)
})

test('小結只看今天的第一次自評，並算出明天到期的張數', () => {
  const [a, b, c] = deck
  const progress = [seen(a!.id, NOW + DAY), seen(b!.id, NOW + 5 * DAY), seen('deleted', NOW + DAY)]
  const reviews = [
    review(c!.id, 'good', NOW - DAY),
    review(a!.id, 'again'),
    review(b!.id, 'good'),
    review(a!.id, 'good', NOW + 60_000),
  ]
  expect(summarizeToday({ deck, progress, reviews, now: NOW + 120_000 })).toEqual({
    practised: 2,
    firstTry: 1,
    dueTomorrow: 1,
  })
})
