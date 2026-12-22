import type { useSpeaker } from '../speech/useSpeech'

type Props = { speaker: ReturnType<typeof useSpeaker>; text: string }

export function SpeechControls({ speaker, text }: Props) {
  return (
    <>
      <div className="row">
        {speaker.state === 'idle' ? (
          <>
            <button onClick={() => speaker.speak(text)}>朗讀</button>
            <button onClick={() => speaker.speak(text, { slow: true })}>慢速</button>
          </>
        ) : (
          <>
            <button onClick={speaker.state === 'paused' ? speaker.resume : speaker.pause}>
              {speaker.state === 'paused' ? '繼續' : '暫停'}
            </button>
            <button onClick={speaker.stop}>停止</button>
          </>
        )}
      </div>
      {speaker.error && <p role="alert">無法朗讀：{speaker.error}</p>}
    </>
  )
}
