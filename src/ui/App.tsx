import { useEffect, useState } from 'react'
import { CapturePage } from '../capture/CapturePage'
import { DeviceCheck } from '../device-check/DeviceCheck'
import { PracticePage } from '../practice/PracticePage'
import { SentencesPage } from './SentencesPage'
import { SettingsPage } from './SettingsPage'

const PAGES = { practice: '練習', capture: '記一句', sentences: '句子', settings: '設定' } as const
type Page = keyof typeof PAGES

export function App() {
  const [page, setPage] = useState<Page>('practice')
  const [practising, setPractising] = useState(false)
  const [hash, setHash] = useState(location.hash)

  useEffect(() => {
    const update = () => setHash(location.hash)
    addEventListener('hashchange', update)
    // 請瀏覽器不要自動清掉資料，不一定會通過
    void navigator.storage?.persist?.()
    return () => removeEventListener('hashchange', update)
  }, [])

  if (hash === '#device-check') return <DeviceCheck />

  const inSession = page === 'practice' && practising
  return (
    <>
      <main>
        {page === 'practice' && (
          <PracticePage
            practising={practising}
            onPractisingChange={setPractising}
            onBackup={() => setPage('settings')}
          />
        )}
        {page === 'capture' && <CapturePage />}
        {page === 'sentences' && <SentencesPage />}
        {page === 'settings' && <SettingsPage />}
      </main>
      {!inSession && (
        <nav>
          {(Object.keys(PAGES) as Page[]).map((key) => (
            <button
              key={key}
              aria-current={page === key ? 'page' : undefined}
              onClick={() => {
                setPage(key)
                setPractising(false)
                scrollTo(0, 0)
              }}
            >
              {PAGES[key]}
            </button>
          ))}
        </nav>
      )}
    </>
  )
}
