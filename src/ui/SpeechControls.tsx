import type { useSpeaker } from '../speech/useSpeech'
import { Icon } from './Icon'

type Props = { speaker: ReturnType<typeof useSpeaker>; text: string }

export function SpeechControls({ speaker, text }: Props) {
  return (
    <>
      <div className="row player">
        {speaker.state === 'idle' ? (
          <>
            <button onClick={() => speaker.speak(text)}>
              <Icon name="speak" />
              朗讀
            </button>
            <button onClick={() => speaker.speak(text, { slow: true })}>
              <Icon name="slow" />
              慢速
            </button>
          </>
        ) : (
          <>
            <button onClick={speaker.state === 'paused' ? speaker.resume : speaker.pause}>
              <Icon name={speaker.state === 'paused' ? 'play' : 'pause'} />
              {speaker.state === 'paused' ? '繼續' : '暫停'}
            </button>
            <button onClick={speaker.stop}>
              <Icon name="stop" />
              停止
            </button>
          </>
        )}
      </div>
      {speaker.error && <p role="alert">無法朗讀：{speaker.error}</p>}
    </>
  )
}
