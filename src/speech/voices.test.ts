import { expect, test } from 'vitest'
import { usableVoices } from './voices'

const voice = (name: string, lang = 'en-US', voiceURI = name) => ({ name, lang, voiceURI })
const names = (list: { name: string }[]) => list.map((v) => v.name)

test('只留北美英文的正常人聲', () => {
  const list = [voice('Samantha'), voice('Bad News'), voice('Bubbles'), voice('Daniel', 'en-GB'), voice('Evan', 'en_CA')]
  expect(names(usableVoices(list, null))).toEqual(['Samantha', 'Evan'])
})

test('名稱被翻成中文時，用語音代號判斷', () => {
  const list = [voice('壞消息', 'en-US', 'com.apple.speech.synthesis.voice.BadNews')]
  expect(usableVoices(list, null)).toEqual([])
})

test('之前選過的語音不會消失', () => {
  expect(names(usableVoices([voice('Bells')], 'Bells'))).toEqual(['Bells'])
})
