import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createPlayer, splitText } from './player'

const TEXT = 'Sorry, I missed that last part. Could you say it again?'

class FakeUtterance {
  onend?: () => void
  onerror?: (e: { error: string }) => void
  constructor(public text: string) {}
}

let spoken: FakeUtterance[]
let states: string[]
let errors: string[]
const setup = () =>
  createPlayer(
    (s) => states.push(s),
    (e) => errors.push(e),
    { speak: (u: FakeUtterance) => spoken.push(u), cancel: () => {} } as unknown as SpeechSynthesis,
  )
const texts = () => spoken.map((u) => u.text)

beforeEach(() => {
  spoken = []
  states = []
  errors = []
  vi.useFakeTimers()
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

test('正常依句子切，慢速切成小段，內容都不遺漏', () => {
  expect(splitText(TEXT, false)).toEqual(['Sorry, I missed that last part.', 'Could you say it again?'])
  expect(splitText(TEXT, true)).toEqual(['Sorry,', 'I missed', 'that last part.', 'Could you', 'say it again?'])
  expect(splitText(TEXT, true).join(' ')).toBe(TEXT)
})

test('慢速會在段落之間停頓，念完回到 idle', () => {
  setup().speak('Could you say it again?', { slow: true })
  spoken[0]!.onend!()
  expect(texts()).toEqual(['Could you'])
  vi.runAllTimers()
  expect(texts()).toEqual(['Could you', 'say it again?'])
  spoken[1]!.onend!()
  expect(states).toEqual(['playing', 'idle'])
})

test('暫停後從同一段繼續，忽略被取消那段晚到的事件', () => {
  const player = setup()
  player.speak(TEXT)
  spoken[0]!.onend!()
  player.pause()
  spoken[1]!.onend!()
  spoken[1]!.onerror!({ error: 'interrupted' })
  expect(spoken).toHaveLength(2)
  player.resume()
  expect(texts()[2]).toBe('Could you say it again?')
  expect(states).toEqual(['playing', 'paused', 'playing'])
  expect(errors).toEqual([])
})

test('在段落停頓時按停止，不會再念下去', () => {
  const player = setup()
  player.speak(TEXT, { slow: true })
  spoken[0]!.onend!()
  player.stop()
  vi.runAllTimers()
  player.resume()
  expect(spoken).toHaveLength(1)
  expect(states.at(-1)).toBe('idle')
})

test('朗讀失敗會回報並回到 idle', () => {
  setup().speak(TEXT)
  spoken[0]!.onerror!({ error: 'synthesis-failed' })
  expect(errors).toEqual(['synthesis-failed'])
  expect(states.at(-1)).toBe('idle')
})
