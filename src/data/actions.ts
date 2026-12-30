import { isOwnTag, isCustomTag, sentences, type Sentence, type Tag } from '../content/sentences'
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

const setHidden = async (change: (hidden: Tag[]) => Tag[]) => {
  const { hiddenTags } = await getMeta()
  if (hiddenTags) await updateMeta({ hiddenTags: change(hiddenTags) })
}

/** 存進關掉的自訂分類或「其他」時自動打開，不然剛存的句子會不見 */
const showOwn = (tag: Tag) => (isOwnTag(tag) ? setHidden((hidden) => hidden.filter((t) => t !== tag)) : undefined)

export const saveCard = (id: string, content: CardContent) =>
  db.transaction('rw', db.cards, db.meta, async () => {
    await showOwn(content.tag)
    const existing = await db.cards.get(id)
    await db.cards.put({ ...content, id, createdAt: existing?.createdAt ?? Date.now() })
  })

export const createCard = (content: CardContent, captureId?: number) =>
  db.transaction('rw', db.cards, db.captures, db.meta, async () => {
    await showOwn(content.tag)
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

/** 把整個分類的句子移到另一個分類，用來改名、合併和刪除。練習進度不動。 */
export const moveTag = (from: Tag, to: Tag) =>
  db.transaction('rw', db.cards, db.meta, async () => {
    if (from === to) return
    const merging = !isCustomTag(to) || (await db.cards.filter((c) => c.tag === to).count()) > 0
    await db.cards.filter((c) => c.tag === from).modify({ tag: to })
    // 改名時保留開關狀態，合併時以目標分類為準。移到「其他」則打開，不然句子會不見
    await setHidden((hidden) => {
      const rest = hidden.filter((t) => t !== from && (merging || t !== to))
      if (to === 'other') return rest.filter((t) => t !== to)
      return !merging && hidden.includes(from) ? [...rest, to] : rest
    })
  })

const builtinIds = sentences.map((s) => s.id)

/** 有幾句內建句子被改過 */
export const countEdited = () => db.cards.where('id').anyOf(builtinIds).count()

/** 讓內建句子全部回來：打開所有內建主題，改過的改回原文。練習進度、自己新增的句子、自訂分類和「其他」的開關都不動。 */
export const restoreBuiltin = () =>
  db.transaction('rw', db.cards, db.meta, async () => {
    await db.cards.where('id').anyOf(builtinIds).delete()
    await updateMeta({ hiddenTags: (await getMeta()).hiddenTags?.filter(isOwnTag) ?? [] })
  })

/** 刪掉這個裝置上的所有資料，回到第一次使用的狀態。同一個 transaction，不會只清一半。 */
export const clearAll = () =>
  db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((table) => table.clear()))
  })
