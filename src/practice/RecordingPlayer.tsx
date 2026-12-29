import { useRef, useState } from 'react'
import { Icon } from '../ui/Icon'

type Props = { src: string; seconds?: number; onPlay: () => void }

/** 播放自己的錄音。audio 要留在畫面上，重新錄音前 useRecorder 會去停掉它。 */
export function RecordingPlayer({ src, seconds, onPlay }: Props) {
  const audio = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [error, setError] = useState('')

  const toggle = () => {
    if (playing) return audio.current?.pause()
    onPlay()
    setError('')
    audio.current?.play().catch((e) => setError(`無法播放：${e instanceof Error ? e.message : e}`))
  }

  return (
    <div className="recording">
      <button className="round" aria-label={playing ? '暫停我的錄音' : '播放我的錄音'} onClick={toggle}>
        <Icon name={playing ? 'pause' : 'play'} />
      </button>
      <span>我的錄音</span>
      <progress aria-hidden="true" value={Math.min(time, seconds ?? 0)} max={seconds || 1} />
      <audio
        ref={audio}
        src={src}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => (setPlaying(false), setTime(0))}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
      />
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
