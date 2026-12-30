import { isCustomTag, isOwnTag, sentences, TAG_OPTIONS, tagName, type Sentence, type Tag } from '../content/sentences'
import type { StoredCard } from './db'

export type DeckCard = Sentence & { source: 'builtin' | 'edited' | 'mine'; createdAt: number }

/**
 * 內建句子不存進資料庫，只存使用者的修改，讀取時再合併。
 * 這樣 APP 更新內建句子時，改過的保留修改，沒改過的自動換新。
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

/** 有內建句子、可以在題庫開關的主題 */
export const TOPICS = TAG_OPTIONS.map(([tag, name]) => ({
  tag,
  name,
  count: sentences.filter((s) => s.tag === tag).length,
})).filter((topic) => topic.count > 0)

/** 拿掉關閉分類的句子，練習進度不會動。自己新增的句子放在內建主題時一律保留。 */
export const activeDeck = (deck: DeckCard[], hiddenTags: Tag[] = []): DeckCard[] =>
  deck.filter((c) => !hiddenTags.includes(c.tag) || (c.source === 'mine' && !isOwnTag(c.tag)))

/** 自訂分類和各有幾句，包含關掉的。最近新增過句子的排前面，「其他」有句子時排最後 */
export function ownTopics(cards: Pick<StoredCard, 'tag' | 'createdAt'>[]) {
  const newestFirst = [...cards].sort((a, b) => b.createdAt - a.createdAt)
  const counts = new Map<Tag, number>()
  for (const { tag } of newestFirst) if (isOwnTag(tag)) counts.set(tag, (counts.get(tag) ?? 0) + 1)
  const topics = [...counts].map(([tag, count]) => ({ tag, name: tagName(tag), count }))
  return [...topics.filter((t) => t.tag !== 'other'), ...topics.filter((t) => t.tag === 'other')]
}

/** 可以選的分類：tags 裡的自訂分類照原本順序排最前面，接著是「其他」和內建主題 */
export function tagOptions(tags: Tag[]): (readonly [Tag, string])[] {
  const custom = [...new Set(tags)].filter(isCustomTag).map((tag) => [tag, tagName(tag)] as const)
  return [...custom, ['other', tagName('other')], ...TAG_OPTIONS.filter(([tag]) => tag !== 'other')]
}

/** 篩選選單只列出真的有句子的分類 */
export function tagOptionsIn(deck: DeckCard[] = []) {
  const used = new Set(deck.map((c) => c.tag))
  return tagOptions(ownTopics(deck).map((t) => t.tag)).filter(([tag]) => used.has(tag))
}

export type SortOrder = 'newest' | 'oldest'

/** 自己新增的句子依建立時間排。內建句子沒有新增時間，維持原本順序，視為最舊的。 */
export function sortDeck(deck: DeckCard[], order: SortOrder): DeckCard[] {
  const mine = deck.filter((c) => c.source === 'mine').sort((a, b) => a.createdAt - b.createdAt)
  const builtin = deck.filter((c) => c.source !== 'mine')
  return order === 'newest' ? [...mine.reverse(), ...builtin] : [...builtin, ...mine]
}

/** 自己記的依建立時間排最前面，其餘由各情境輪流 */
export function newCardOrder(deck: DeckCard[]): DeckCard[] {
  const mine = deck.filter((c) => c.source === 'mine').sort((a, b) => a.createdAt - b.createdAt)
  const others = deck.filter((c) => c.source !== 'mine')
  const byTag = tagOptionsIn(others).map(([tag]) => others.filter((c) => c.tag === tag))
  const rounds = Math.max(0, ...byTag.map((cards) => cards.length))
  const rotated = Array.from({ length: rounds }, (_, i) => byTag.flatMap((cards) => cards[i] ?? [])).flat()
  return [...mine, ...rotated]
}
