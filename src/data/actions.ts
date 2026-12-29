import { sentences } from '../content/sentences'
import type { Sentence } from '../content/sentences'
import { applyRating, dayStart, NEW_PER_DAY } from '../practice/schedule'
import { db, getMeta, updateMeta, type Rating } from './db'

export type CardContent = Omit<Sentence, 'id'>

/** 每張卡每天只有第一次自評會影響排程，當天重練只留紀錄 */
export const rateCard = (cardId: string, rating: Rating, now = Date.now()) =>
  db.transaction('rw', db.progress, db.reviews, async () => {
    const progress = await db.progress.get(cardId)
    await db.progress.put(applyRating(cardId, progress, rating, now))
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

const builtinIds = sentences.map((s) => s.id)

/** 有幾句內建句子被改過 */
export const countEdited = () => db.cards.where('id').anyOf(builtinIds).count()

/** 把改過的內建句子全部改回原文。練習進度、自己新增的句子和題庫開關都不動。 */
export const resetBuiltin = () => db.cards.where('id').anyOf(builtinIds).delete()

/** 刪掉這支手機上的所有資料，回到第一次使用的狀態。同一個 transaction，不會只清一半。 */
export const clearAll = () =>
  db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((table) => table.clear()))
  })
