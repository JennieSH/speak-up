import { useLiveQuery } from 'dexie-react-hooks'
import { sentences } from '../content/sentences'
import { db } from '../data/db'
import { mergeDeck } from '../data/deck'

export const useDeck = () => useLiveQuery(async () => mergeDeck(sentences, await db.cards.toArray()))
