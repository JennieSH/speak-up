import { expect, test } from 'vitest'
import { sentences } from '../content/sentences'
import { buildQueue, schedule } from '../practice/schedule'
import { activeDeck, mergeDeck, newCardOrder, ownTopics, sortDeck, tagOptionsIn, TOPICS } from './deck'

const NOW = new Date('2027-01-13T10:00:00').getTime()
const DAY = 86_400_000
const housing = sentences.find((s) => s.tag === 'housing')!
const mine = { ...housing, id: 'mine-1', createdAt: 1 }
const deck = mergeDeck(sentences, [mine])

test('關掉主題只拿掉內建句子，自己新增的還在', () => {
  const left = activeDeck(deck, ['housing']).filter((c) => c.tag === 'housing')
  expect(left.map((c) => c.id)).toEqual(['mine-1'])
  expect(activeDeck(deck)).toHaveLength(sentences.length + 1)
})

test('全部關掉時只剩自己的句子，分類選單也只剩那一類', () => {
  const only = activeDeck(deck, TOPICS.map((t) => t.tag))
  expect(only.map((c) => c.id)).toEqual(['mine-1'])
  expect(tagOptionsIn(only).map(([tag]) => tag)).toEqual(['housing'])
})

test('關掉的主題連到期的複習也不出現，打開後接著複習', () => {
  const progress = [{ ...schedule(housing.id, undefined, 'good', NOW - 10 * DAY), due: NOW - DAY }]
  const next = (hidden: 'housing'[]) =>
    buildQueue({ deck: activeDeck(mergeDeck(sentences, []), hidden), progress, reviews: [], now: NOW }).next
  expect(next([])?.id).toBe(housing.id)
  expect(next(['housing'])?.tag).not.toBe('housing')
})

test('自訂分類排最前面，接著是「其他」，改到自訂分類的內建句子也會排進新卡片', () => {
  const edited = { ...housing, tag: 'my:面試' as const, createdAt: 1 }
  const custom = mergeDeck(sentences, [edited, { ...mine, tag: 'other' }])
  expect(tagOptionsIn(custom).slice(0, 2)).toEqual([['my:面試', '面試'], ['other', '其他']])
  expect(newCardOrder(custom)).toHaveLength(custom.length)
  expect(activeDeck(custom, ['housing']).some((c) => c.id === housing.id)).toBe(true)
})

test('關掉自訂分類時，自己新增的句子也一起隱藏', () => {
  const custom = mergeDeck(sentences, [{ ...mine, tag: 'my:面試' }])
  expect(activeDeck(custom, ['my:面試']).some((c) => c.id === 'mine-1')).toBe(false)
  expect(activeDeck(custom, ['housing']).some((c) => c.id === 'mine-1')).toBe(true)
})

test('「其他」有句子才列出，排在自訂分類後面，自訂分類由新到舊，關掉後自己新增的句子也會隱藏', () => {
  expect(ownTopics([{ tag: 'housing', createdAt: 1 }])).toEqual([])
  const topics = ownTopics([
    { tag: 'my:面試', createdAt: 1 },
    { tag: 'other', createdAt: 3 },
    { tag: 'my:同事', createdAt: 2 },
    { tag: 'other', createdAt: 4 },
  ])
  expect(topics.map((t) => [t.name, t.count])).toEqual([['同事', 1], ['面試', 1], ['其他', 2]])
  const deck = mergeDeck([], [{ ...sentences[0]!, id: 'mine-1', tag: 'other', createdAt: 1 }])
  expect(activeDeck(deck, ['other'])).toEqual([])
  expect(activeDeck(deck, ['housing'])).toHaveLength(1)
})

test('新到舊時自己新增的排最前面，舊到新時排最後，內建句子順序不變', () => {
  const builtin = sentences.slice(0, 2)
  const edited = { ...builtin[1]!, answer: '改過', createdAt: 9 }
  const cards = mergeDeck(builtin, [{ ...mine, id: 'b', createdAt: 2 }, { ...mine, id: 'a', createdAt: 1 }, edited])
  const ids = (order: 'newest' | 'oldest') => sortDeck(cards, order).map((c) => c.id)
  expect(ids('newest')).toEqual(['b', 'a', builtin[0]!.id, builtin[1]!.id])
  expect(ids('oldest')).toEqual([builtin[0]!.id, builtin[1]!.id, 'a', 'b'])
})
