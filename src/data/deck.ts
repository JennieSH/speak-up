import { TAGS, type Sentence, type Tag } from '../content/sentences'
import type { StoredCard } from './db'

export type DeckCard = Sentence & { source: 'builtin' | 'edited' | 'mine'; createdAt: number }

/**
 * 內建句子不存進資料庫，只存使用者的修改，讀取時再合併。
 * 這樣 App 更新內建句子時，改過的保留修改，沒改過的自動換新。
 */
export function mergeDeck(builtin: Sentence[], stored: StoredCard[]): DeckCard[] {
  const overrides = new Map(stored.map((c) => [c.id, c]))
  const merged = builtin.map((s): DeckCard => {
    const override = overrides.get(s.id)
    overrides.delete(s.id)
    return override ? { ...override, source: 'edited' } : { ...s, source: 'builtin', createdAt: 0 }
  })
  return [...merged, ...[...overrides.values()].map((c): DeckCard => ({ ...c, source: 'mine' }))]
}

/** 自己記的依建立時間排最前面，其餘由各情境輪流 */
export function newCardOrder(deck: DeckCard[]): DeckCard[] {
  const mine = deck.filter((c) => c.source === 'mine').sort((a, b) => a.createdAt - b.createdAt)
  const byTag = (Object.keys(TAGS) as Tag[]).map((tag) =>
    deck.filter((c) => c.source !== 'mine' && c.tag === tag),
  )
  const rounds = Math.max(0, ...byTag.map((cards) => cards.length))
  const rotated = Array.from({ length: rounds }, (_, i) => byTag.flatMap((cards) => cards[i] ?? [])).flat()
  return [...mine, ...rotated]
}
