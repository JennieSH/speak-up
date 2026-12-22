import type { Sentence } from '../content/sentences'
import { dayStart, NEW_PER_DAY, schedule } from '../practice/schedule'
import { db, getMeta, updateMeta, type Rating } from './db'

export type CardContent = Omit<Sentence, 'id'>

/** 每張卡每天只有第一次自評會影響排程，當天重練只留紀錄 */
export const rateCard = (cardId: string, rating: Rating, now = Date.now()) =>
  db.transaction('rw', db.progress, db.reviews, async () => {
    const progress = await db.progress.get(cardId)
    if (!progress || progress.lastReview < dayStart(now)) {
      await db.progress.put(schedule(cardId, progress, rating, now))
    }
    await db.reviews.add({ cardId, rating, at: now })
  })

export const saveCard = (id: string, content: CardContent) =>
  db.transaction('rw', db.cards, async () => {
    const existing = await db.cards.get(id)
    await db.cards.put({ ...content, id, createdAt: existing?.createdAt ?? Date.now() })
  })

export const createCard = (content: CardContent, captureId?: number) =>
  db.transaction('rw', db.cards, db.captures, async () => {
    await db.cards.add({ ...content, id: `mine-${crypto.randomUUID()}`, createdAt: Date.now() })
    if (captureId !== undefined) await db.captures.delete(captureId)
  })

/** 刪除自己的句子 */
export const deleteCard = (id: string) =>
  db.transaction('rw', db.cards, db.progress, async () => {
    await db.cards.delete(id)
    await db.progress.delete(id)
  })

/** 放棄修改，改回內建內容，練習紀錄保留 */
export const resetCard = (id: string) => db.cards.delete(id)

export async function addExtraNew(now = Date.now()) {
  const today = dayStart(now)
  const { extraNew } = await getMeta()
  const count = extraNew?.dayStart === today ? extraNew.count : 0
  await updateMeta({ extraNew: { dayStart: today, count: count + NEW_PER_DAY } })
}
