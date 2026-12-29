import { expect, test } from 'vitest'
import { sentences } from '../content/sentences'
import { buildQueue, schedule } from '../practice/schedule'
import { activeDeck, mergeDeck, tagOptionsIn, TOPICS } from './deck'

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
