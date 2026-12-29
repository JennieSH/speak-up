import { useEffect, useRef, useState } from 'react'
import { createPlayer, type PlayerState, type SpeakOptions } from './player'
import { usableVoices } from './voices'

const VOICE_KEY = 'speak-up-voice'
const supported = 'speechSynthesis' in window

export function useVoices() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  useEffect(() => {
    if (!supported) return
    const load = () => setVoices(usableVoices(speechSynthesis.getVoices(), localStorage.getItem(VOICE_KEY)))
    load()
    // 有些瀏覽器的語音清單會晚一點才載入
    speechSynthesis.addEventListener?.('voiceschanged', load)
    const timer = setTimeout(load, 1000)
    return () => {
      speechSynthesis.removeEventListener?.('voiceschanged', load)
      clearTimeout(timer)
    }
  }, [])
  return voices
}

/** 使用者選的 → en-CA → Samantha → 第一個 */
export const pickVoice = (voices: SpeechSynthesisVoice[], saved = localStorage.getItem(VOICE_KEY)) =>
  voices.find((v) => v.voiceURI === saved) ??
  voices.find((v) => /CA$/i.test(v.lang)) ??
  voices.find((v) => v.name.includes('Samantha')) ??
  voices[0]

export const forgetVoice = () => localStorage.removeItem(VOICE_KEY)

export const saveVoice = (voiceURI: string) => localStorage.setItem(VOICE_KEY, voiceURI)

export function useSpeaker(voice?: SpeechSynthesisVoice) {
  const [state, setState] = useState<PlayerState>('idle')
  const [error, setError] = useState('')
  const player = useRef<ReturnType<typeof createPlayer> | null>(null)

  useEffect(() => {
    if (!supported) return
    const next = createPlayer(setState, setError)
    player.current = next
    return () => next.stop()
  }, [])

  return {
    state,
    error,
    speak: (text: string, options?: Pick<SpeakOptions, 'slow'>) => {
      setError('')
      if (player.current) player.current.speak(text, { ...options, voice })
      else setError('這個瀏覽器不支援朗讀')
    },
    pause: () => player.current?.pause(),
    resume: () => player.current?.resume(),
    stop: () => player.current?.stop(),
  }
}
