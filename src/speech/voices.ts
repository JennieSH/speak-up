/** Apple 內建的音效類語音，不是正常人聲 */
const NOVELTY =
  /(^|\.)(Albert|Bad ?News|Bahh|Bells|Boing|Bubbles|Cellos|Deranged|Good ?News|Hysterical|Jester|(Pipe )?Organ|Princess|Superstar|Trinoids|Whisper|Wobble|Zarvox)\b/i

type Voice = Pick<SpeechSynthesisVoice, 'name' | 'lang' | 'voiceURI'>

/** 北美英文的正常人聲。之前選過的語音一律保留。 */
export const usableVoices = <T extends Voice>(voices: T[], saved: string | null): T[] =>
  voices.filter(
    (v) =>
      /^en[-_](CA|US)/i.test(v.lang) &&
      (v.voiceURI === saved || !(NOVELTY.test(v.name) || NOVELTY.test(v.voiceURI))),
  )
