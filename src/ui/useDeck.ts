import { useLiveQuery } from 'dexie-react-hooks'
import { sentences } from '../content/sentences'
import { db, getMeta } from '../data/db'
import { activeDeck, customTopics, mergeDeck } from '../data/deck'

/** 目前會用到的句子：題庫裡開啟的分類，加上自己新增的 */
export const useDeck = () =>
  useLiveQuery(async () => activeDeck(mergeDeck(sentences, await db.cards.toArray()), (await getMeta()).hiddenTags))

/** 所有自訂分類，包含關掉的 */
export const useCustomTopics = () => useLiveQuery(async () => customTopics(await db.cards.toArray()), [], [])
