import { useLiveQuery } from 'dexie-react-hooks'
import { sentences } from '../content/sentences'
import { db, getMeta } from '../data/db'
import { activeDeck, mergeDeck } from '../data/deck'

/** 目前會用到的句子：題庫開啟的主題，加上自己新增的 */
export const useDeck = () =>
  useLiveQuery(async () => activeDeck(mergeDeck(sentences, await db.cards.toArray()), (await getMeta()).hiddenTags))
