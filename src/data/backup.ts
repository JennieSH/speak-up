import { isCustomTag, isTag, tagName, type Tag } from '../content/sentences'
import { db, getMeta, type Capture, type Progress, type Review, type StoredCard } from './db'
import type { DeckCard } from './deck'

/** 格式改到舊版 App 讀不懂時才加一 */
const VERSION = 2

export type Backup = {
  app: 'speak-up'
  version: typeof VERSION
  exportedAt: number
  cards: StoredCard[]
  progress: Progress[]
  reviews: Review[]
  captures: Capture[]
  hiddenTags: Tag[]
}

const tables = [db.cards, db.progress, db.reviews, db.captures, db.meta]

export const createBackup = (now = Date.now()): Promise<Backup> =>
  db.transaction('r', tables, async () => ({
    app: 'speak-up',
    version: VERSION,
    exportedAt: now,
    cards: await db.cards.toArray(),
    progress: await db.progress.toArray(),
    reviews: await db.reviews.toArray(),
    captures: await db.captures.toArray(),
    hiddenTags: (await getMeta()).hiddenTags ?? [],
  }))

type Check = (value: unknown) => boolean
const text: Check = (v) => typeof v === 'string'
const number: Check = (v) => typeof v === 'number' && Number.isFinite(v)
const texts: Check = (v) => Array.isArray(v) && v.every(text)

const tag: Check = (v) => typeof v === 'string' && isTag(v)

const SHAPES: Record<'cards' | 'progress' | 'reviews' | 'captures', Record<string, Check>> = {
  cards: {
    id: text,
    tag,
    situation: text,
    answer: text,
    alternatives: texts,
    hints: texts,
    note: text,
    createdAt: number,
  },
  progress: {
    id: text,
    introducedAt: number,
    due: number,
    lastReview: number,
    stability: number,
    difficulty: number,
    scheduledDays: number,
    learningSteps: number,
    reps: number,
    lapses: number,
    state: number,
  },
  reviews: {
    id: number,
    cardId: text,
    rating: (v) => v === 'again' || v === 'hard' || v === 'good',
    at: number,
  },
  captures: { id: number, meaning: text, said: text, context: text, createdAt: number },
}

/** 還原會覆蓋全部資料，所以先完整檢查，有問題就丟出可以直接給使用者看的錯誤 */
export function parseBackup(source: string): Backup {
  let data: Record<string, unknown> | null
  try {
    data = JSON.parse(source)
  } catch {
    throw new Error('檔案不完整，或不是備份檔。')
  }
  if (typeof data !== 'object' || data?.app !== 'speak-up') throw new Error('這不是 speak-up 的備份檔。')
  if (data.version !== VERSION) {
    throw new Error(
      number(data.version) && Number(data.version) < VERSION
        ? '這是舊版的備份檔，已經不能還原。'
        : '備份檔的版本不符，請先更新 App。',
    )
  }
  if (!number(data.exportedAt)) throw new Error('備份檔缺少日期。')
  for (const [name, shape] of Object.entries(SHAPES)) {
    const rows = data[name]
    const valid =
      Array.isArray(rows) &&
      rows.every((row) => row && typeof row === 'object' && Object.entries(shape).every(([key, ok]) => ok(row[key])))
    if (!valid) throw new Error(`備份檔的內容有誤（${name}），沒有還原任何資料。`)
  }
  if (!Array.isArray(data.hiddenTags) || !data.hiddenTags.every(tag)) {
    throw new Error('備份檔的內容有誤（hiddenTags），沒有還原任何資料。')
  }
  return data as Backup
}

/** 完整覆蓋。放在同一個 transaction，中途失敗會整個取消，保留原本的資料。 */
export const restoreBackup = (backup: Backup) =>
  db.transaction('rw', tables, async () => {
    await Promise.all(tables.map((table) => table.clear()))
    await db.cards.bulkAdd(backup.cards)
    await db.progress.bulkAdd(backup.progress)
    await db.reviews.bulkAdd(backup.reviews)
    await db.captures.bulkAdd(backup.captures)
    await db.meta.add({ key: 'app', lastBackupAt: backup.exportedAt, hiddenTags: backup.hiddenTags })
  })

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')
const csvCell = (s: string) => `"${s.replace(/"/g, '""')}"`

/** Anki 用空白分隔標籤、用 :: 分層，自訂分類的名稱要避開 */
const ankiTag = (t: Tag) => `speak-up::${isCustomTag(t) ? tagName(t).replace(/\s+|::+/g, '_') : t}`

/** Anki 匯入用：正面、背面、標籤 */
export function toAnkiCsv(deck: DeckCard[]): string {
  const rows = deck.map((c) => [
    escapeHtml(c.situation),
    [`<b>${escapeHtml(c.answer)}</b>`, ...c.alternatives.map(escapeHtml), escapeHtml(c.note)].filter(Boolean).join('<br>'),
    ankiTag(c.tag),
  ])
  return ['#separator:Comma', '#html:true', '#tags column:3', ...rows.map((r) => r.map(csvCell).join(','))].join('\n')
}
