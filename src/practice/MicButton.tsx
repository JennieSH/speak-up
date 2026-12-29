import { useEffect, useState } from 'react'
import type { useRecorder } from '../speech/useRecorder'
import { Icon } from '../ui/Icon'

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

function Timer() {
  const [startedAt] = useState(Date.now)
  const [now, setNow] = useState(startedAt)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(timer)
  }, [])
  return clock(Math.floor((now - startedAt) / 1000))
}

export function MicButton({ recorder }: { recorder: ReturnType<typeof useRecorder> }) {
  const recording = recorder.state === 'recording'
  const label = recorder.url ? '重新錄音' : '錄音'
  return (
    <div className="mic">
      <button
        className={recording ? 'recording-now' : undefined}
        aria-label={recording ? '停止錄音' : label}
        disabled={recorder.state === 'starting'}
        onClick={() => (recording ? recorder.stop() : recorder.start())}
      >
        <Icon name={recording ? 'stop' : 'mic'} />
      </button>
      <span aria-hidden="true">{recording ? <Timer /> : label}</span>
    </div>
  )
}
