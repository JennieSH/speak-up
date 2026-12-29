import { useEffect, useState } from 'react'

const GRANTED = 'speak-up:persistence-granted'

/** 請瀏覽器不要在空間不足時清掉資料。瀏覽器可能拒絕。 */
async function requestPersistence() {
  const granted = (await navigator.storage?.persist?.()) ?? false
  if (granted) dispatchEvent(new Event(GRANTED))
}

/** 剛安裝時一開啟就申請會被拒絕，所以之後每次點擊再試，直到允許為止 */
export function useAutoPersistence() {
  useEffect(() => {
    const request = () => void requestPersistence().catch(() => {})
    const stop = () => removeEventListener('click', request)
    addEventListener('click', request)
    addEventListener(GRANTED, stop)
    request()
    return () => {
      stop()
      removeEventListener(GRANTED, stop)
    }
  }, [])
}

/** 從主畫面開啟。一般瀏覽器分頁申請持久儲存常被拒絕，所以只在這時顯示。 */
export const isInstalled = () =>
  matchMedia('(display-mode: standalone)').matches || ('standalone' in navigator && navigator.standalone === true)

export function usePersistentStorage() {
  const [persisted, setPersisted] = useState<boolean>()
  useEffect(() => {
    const onGranted = () => setPersisted(true)
    addEventListener(GRANTED, onGranted)
    void navigator.storage?.persisted?.().then(setPersisted)
    return () => removeEventListener(GRANTED, onGranted)
  }, [])
  return { persisted, request: requestPersistence }
}
