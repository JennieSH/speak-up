import { expect, test } from 'vitest'
import { sentences } from './sentences'

test('id 不重複，而且以情境標籤開頭', () => {
  expect(new Set(sentences.map((s) => s.id)).size).toBe(sentences.length)
  for (const s of sentences) expect(s.id).toMatch(new RegExp(`^${s.tag}-\\d{3}$`))
})

test.each(sentences)('$id 的欄位完整', (s) => {
  for (const text of [s.situation, s.answer, s.note, ...s.alternatives, ...s.hints]) {
    expect(text.trim()).not.toBe('')
  }
  expect(s.alternatives.length).toBeGreaterThanOrEqual(2)
  expect(s.alternatives.length).toBeLessThanOrEqual(4)
  expect(s.hints.length).toBeGreaterThan(0)
})
