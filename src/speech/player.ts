export type PlayerState = 'idle' | 'playing' | 'paused'

export type SpeakOptions = { slow?: boolean; voice?: SpeechSynthesisVoice }

const MAX_WORDS = 3
const SLOW_GAP_MS = 450
const SLOW_RATE = 0.7

/** 依標點切開。慢速時再切成每段最多 3 個字，而且盡量不留下單獨一個字。 */
export function splitText(text: string, slow: boolean): string[] {
  const clauses = text.trim().split(slow ? /(?<=[,.!?;:])\s+/ : /(?<=[.!?])\s+/).filter(Boolean)
  if (!slow) return clauses
  return clauses.flatMap((clause) => {
    const words = clause.split(/\s+/)
    const groups = Math.ceil(words.length / MAX_WORDS)
    return Array.from({ length: groups }, (_, i) =>
      words
        .slice(Math.floor((i * words.length) / groups), Math.floor(((i + 1) * words.length) / groups))
        .join(' '),
    )
  })
}

/**
 * 分段朗讀。實測 utterance.rate 設 0.7 只慢約 4%，所以慢速靠段落之間的停頓。
 * 暫停是取消目前這段、繼續時重念這段，不依賴各瀏覽器表現不一的 pause()。
 */
export function createPlayer(
  onState: (state: PlayerState) => void,
  onError: (message: string) => void,
  synth: SpeechSynthesis = speechSynthesis,
) {
  let chunks: string[] = []
  let index = 0
  let options: SpeakOptions = {}
  let state: PlayerState = 'idle'
  let timer: ReturnType<typeof setTimeout> | undefined
  // 每次中斷就換一個編號，忽略已取消的朗讀晚到的事件
  let run = 0

  const setState = (next: PlayerState) => {
    state = next
    onState(next)
  }

  const interrupt = () => {
    run++
    clearTimeout(timer)
    synth.cancel()
  }

  const playChunk = () => {
    const current = run
    const text = chunks[index]
    if (text === undefined) {
      setState('idle')
      return
    }
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = options.voice?.lang ?? 'en-US'
    if (options.voice) utterance.voice = options.voice
    utterance.rate = options.slow ? SLOW_RATE : 1
    utterance.onend = () => {
      if (current !== run) return
      index++
      if (options.slow && index < chunks.length) timer = setTimeout(playChunk, SLOW_GAP_MS)
      else playChunk()
    }
    utterance.onerror = (e) => {
      if (current !== run) return
      run++
      setState('idle')
      onError(e.error)
    }
    synth.speak(utterance)
  }

  return {
    speak(text: string, next: SpeakOptions = {}) {
      interrupt()
      options = next
      chunks = splitText(text, next.slow ?? false)
      index = 0
      setState('playing')
      playChunk()
    },
    pause() {
      if (state !== 'playing') return
      interrupt()
      setState('paused')
    },
    resume() {
      if (state !== 'paused') return
      setState('playing')
      playChunk()
    },
    stop() {
      interrupt()
      setState('idle')
    },
  }
}
