import { useEffect, useState } from 'react'
import { CapturePage } from '../capture/CapturePage'
import { DeviceCheck } from '../device-check/DeviceCheck'
import { PracticePage } from '../practice/PracticePage'
import { Icon } from './Icon'
import { SentencesPage } from './SentencesPage'
import { SettingsPage } from './SettingsPage'
import { Toaster } from './Toast'
import { useAutoPersistence } from './usePersistentStorage'

const PAGES = { practice: '練習', capture: '記一句', sentences: '句子', settings: '設定' } as const
type Page = keyof typeof PAGES

export function App() {
  const [page, setPage] = useState<Page>('practice')
  const [practising, setPractising] = useState(false)
  /** 從首頁過來新增句子時，直接打開表單 */
  const [adding, setAdding] = useState(false)
  const [hash, setHash] = useState(location.hash)
  useAutoPersistence()

  useEffect(() => {
    const update = () => setHash(location.hash)
    addEventListener('hashchange', update)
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
            onOpenSettings={() => setPage('settings')}
            onAddSentence={() => {
              setAdding(true)
              setPage('sentences')
            }}
          />
        )}
        {page === 'capture' && <CapturePage />}
        {page === 'sentences' && <SentencesPage startAdding={adding} />}
        {page === 'settings' && (
          <SettingsPage
            onCleared={() => {
              setPage('practice')
              scrollTo(0, 0)
            }}
          />
        )}
      </main>
      <Toaster />
      {!inSession && (
        <nav>
          {(Object.keys(PAGES) as Page[]).map((key) => (
            <button
              key={key}
              aria-current={page === key ? 'page' : undefined}
              onClick={() => {
                setPage(key)
                setPractising(false)
                setAdding(false)
                scrollTo(0, 0)
              }}
            >
              <Icon name={key} />
              {PAGES[key]}
            </button>
          ))}
        </nav>
      )}
    </>
  )
}
