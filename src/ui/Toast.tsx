import { useEffect, useState } from 'react'

const EVENT = 'speak-up:toast'
const VISIBLE_MS = 2200

export const showToast = (message: string): void => {
  dispatchEvent(new CustomEvent(EVENT, { detail: message }))
}

/** 畫面下方短暫出現的訊息，整個 APP 只放一個 */
export function Toaster() {
  const [toast, setToast] = useState<{ id: number; message: string }>()

  useEffect(() => {
    let timer = 0
    const show = (e: Event) => {
      clearTimeout(timer)
      setToast({ id: Date.now(), message: (e as CustomEvent<string>).detail })
      timer = window.setTimeout(() => setToast(undefined), VISIBLE_MS)
    }
    addEventListener(EVENT, show)
    return () => {
      clearTimeout(timer)
      removeEventListener(EVENT, show)
    }
  }, [])

  return (
    <div className="toaster" role="status">
      {toast && <p key={toast.id}>{toast.message}</p>}
    </div>
  )
}
