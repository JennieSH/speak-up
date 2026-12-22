import { useEffect, useRef, useState } from 'react'

/** 錄音只留在記憶體，離開這張卡就丟掉 */
export function useRecorder() {
  const recorder = useRef<MediaRecorder | null>(null)
  // 每次開始或取消就換編號，忽略太晚才拿到的麥克風
  const request = useRef(0)
  const [state, setState] = useState<'idle' | 'starting' | 'recording'>('idle')
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    return () => {
      request.current++
      recorder.current?.stream.getTracks().forEach((t) => t.stop())
    }
  }, [])
  useEffect(() => () => URL.revokeObjectURL(url), [url])

  const start = async () => {
    const current = ++request.current
    setState('starting')
    setError('')
    let stream: MediaStream | undefined
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (current !== request.current) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      const chunks: Blob[] = []
      const next = new MediaRecorder(stream)
      next.ondataavailable = (e) => chunks.push(e.data)
      next.start()
      next.addEventListener('stop', () => {
        // iPhone 在麥克風開著時會壓低播放音量，所以先關掉再播放
        next.stream.getTracks().forEach((t) => t.stop())
        if (current !== request.current) return
        setUrl(URL.createObjectURL(new Blob(chunks, { type: next.mimeType })))
        setState('idle')
      })
      recorder.current = next
      setState('recording')
    } catch (e) {
      stream?.getTracks().forEach((t) => t.stop())
      if (current !== request.current) return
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
        request.current++
        setState('idle')
        return resolve()
      }
      current.addEventListener('stop', () => resolve(), { once: true })
      current.stop()
    })

  return { state, url, error, start, stop }
}
