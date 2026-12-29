import Dexie, { type EntityTable } from 'dexie'
import type { Sentence, Tag } from '../content/sentences'

/** 自己新增的句子，或是對內建句子的修改（id 相同） */
export type StoredCard = Sentence & { createdAt: number }

/** 時間一律存毫秒數，備份檔轉成 JSON 再讀回來才不會變樣 */
export type Progress = {
  id: string
  introducedAt: number
  due: number
  lastReview: number
  stability: number
  difficulty: number
  scheduledDays: number
  learningSteps: number
  reps: number
  lapses: number
  state: number
}

export type Rating = 'again' | 'hard' | 'good'
export type Review = { id: number; cardId: string; rating: Rating; at: number }
export type Capture = { id: number; meaning: string; said: string; context: string; createdAt: number }
export type Meta = {
  lastBackupAt?: number
  /** 上次關閉備份提醒的時間 */
  backupReminderClosedAt?: number
  extraNew?: { dayStart: number; count: number }
  /** 題庫裡關掉的主題。undefined 代表還沒選過。 */
  hiddenTags?: Tag[]
}

export const db = new Dexie('speak-up') as Dexie & {
  cards: EntityTable<StoredCard, 'id'>
  progress: EntityTable<Progress, 'id'>
  reviews: EntityTable<Review, 'id'>
  captures: EntityTable<Capture, 'id'>
  meta: EntityTable<{ key: 'app' } & Meta, 'key'>
}

db.version(1).stores({
  cards: 'id',
  progress: 'id',
  reviews: '++id',
  captures: '++id',
  meta: 'key',
})

export const getMeta = async (): Promise<Meta> => (await db.meta.get('app')) ?? {}

export const updateMeta = (changes: Meta) =>
  db.transaction('rw', db.meta, async () => {
    await db.meta.put({ ...(await getMeta()), ...changes, key: 'app' })
  })
