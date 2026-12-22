import { useEffect, useRef, useState } from 'react'

/** 給實機測試頁看的紀錄，用來判斷是沒錄到、錄到無聲，還是播放有問題 */
export type Take = { recordedSeconds: number; fileSeconds?: number; peak?: number; kb: number; micMuted: boolean }

type AudioSessionNavigator = Navigator & { audioSession?: { type: string } }

/** iPhone 播放過聲音後會停在播放模式，下一次錄音可能沒有聲音，所以錄音前後要切換 */
function setAudioSession(type: 'play-and-record' | 'auto') {
  const session = (navigator as AudioSessionNavigator).audioSession
  if (session) session.type = type
}

/** 停掉頁面上所有播放，並放開錄音檔，讓麥克風可以重新啟用 */
function releasePlayback() {
  if ('speechSynthesis' in window) speechSynthesis.cancel()
  document.querySelectorAll('audio').forEach((audio) => {
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
  })
}

/** 剛開啟的麥克風可能還是靜音，最多等一秒 */
const waitForUnmute = (track: MediaStreamTrack) =>
  new Promise<void>((resolve) => {
    if (!track.muted) return resolve()
    const timer = setTimeout(resolve, 1000)
    track.addEventListener('unmute', () => (clearTimeout(timer), resolve()), { once: true })
  })

async function analyse(blob: Blob): Promise<Pick<Take, 'fileSeconds' | 'peak'>> {
  try {
    const audio = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await blob.arrayBuffer())
    const peak = audio.getChannelData(0).reduce((max, v) => Math.max(max, Math.abs(v)), 0)
    return { fileSeconds: audio.duration, peak }
  } catch {
    return {}
  }
}

const SILENT_PEAK = 0.001

/** 錄音只留在記憶體，離開這張卡就丟掉 */
export function useRecorder() {
  const recorder = useRef<MediaRecorder | null>(null)
  // 每次開始或取消就換編號，忽略太晚才拿到的麥克風
  const request = useRef(0)
  const [state, setState] = useState<'idle' | 'starting' | 'recording'>('idle')
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [takes, setTakes] = useState<Take[]>([])

  useEffect(() => {
    return () => {
      request.current++
      recorder.current?.stream.getTracks().forEach((t) => t.stop())
      setAudioSession('auto')
    }
  }, [])
  useEffect(() => () => URL.revokeObjectURL(url), [url])

  const start = async () => {
    const current = ++request.current
    const isCurrent = () => current === request.current
    let stream: MediaStream | undefined
    const closeMic = () => {
      stream?.getTracks().forEach((t) => t.stop())
      // 已經開始下一次錄音時，不要把它的模式切掉
      if (isCurrent()) setAudioSession('auto')
    }

    releasePlayback()
    setUrl('')
    setState('starting')
    setError('')
    try {
      setAudioSession('play-and-record')
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const track = stream.getAudioTracks()[0]!
      if (isCurrent()) await waitForUnmute(track)
      if (!isCurrent()) return closeMic()

      const chunks: Blob[] = []
      const next = new MediaRecorder(stream)
      const startedAt = performance.now()
      let micMuted = track.muted
      track.addEventListener('mute', () => (micMuted = true))
      next.ondataavailable = (e) => chunks.push(e.data)
      next.addEventListener('stop', () => {
        const recordedSeconds = (performance.now() - startedAt) / 1000
        // iPhone 在麥克風開著時會壓低播放音量，所以先關掉再播放
        closeMic()
        if (!isCurrent()) return
        const blob = new Blob(chunks, { type: next.mimeType })
        setUrl(URL.createObjectURL(blob))
        setState('idle')
        void analyse(blob).then((result) => {
          if (!isCurrent()) return
          setTakes((previous) => [...previous, { recordedSeconds, ...result, kb: blob.size / 1024, micMuted }])
          if (blob.size === 0 || (result.peak !== undefined && result.peak < SILENT_PEAK)) {
            setError('這次沒有錄到聲音，請再錄一次。')
          }
        })
      })
      next.start()
      recorder.current = next
      setState('recording')
    } catch (e) {
      closeMic()
      if (!isCurrent()) return
      const denied = e instanceof DOMException && e.name === 'NotAllowedError'
      setError(denied ? '沒有麥克風權限。不錄音也可以繼續練。' : `無法錄音：${e instanceof Error ? e.message : e}`)
      setState('idle')
    }
  }

  /** 錄音中就存下來；還在等麥克風權限就取消 */
  const stop = () =>
    new Promise<void>((resolve) => {
      const current = recorder.current
      if (!current || current.state === 'inactive') {
        if (state === 'starting') {
          request.current++
          setAudioSession('auto')
          setState('idle')
        }
        return resolve()
      }
      current.addEventListener('stop', () => resolve(), { once: true })
      current.stop()
    })

  return { state, url, error, takes, start, stop }
}
