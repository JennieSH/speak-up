import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { TAGS, type Tag } from '../content/sentences'
import { addExtraNew } from '../data/actions'
import { db, getMeta } from '../data/db'
import { useDeck } from '../ui/useDeck'
import { PracticeCard } from './PracticeCard'
import { buildQueue, daysPracticedThisWeek } from './schedule'

const WEEK = 7 * 86_400_000

type Props = { onPractisingChange: (practising: boolean) => void; practising: boolean; onBackup: () => void }

export function PracticePage({ practising, onPractisingChange, onBackup }: Props) {
  const [tag, setTag] = useState<Tag>()
  const [now, setNow] = useState(Date.now)
  const deck = useDeck()
  const data = useLiveQuery(async () => ({
    progress: await db.progress.toArray(),
    reviews: await db.reviews.toArray(),
    cards: await db.cards.toArray(),
    meta: await getMeta(),
  }))
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  // 主畫面 App 常常放在背景過夜，回來時要重新判斷今天是哪一天
  useEffect(() => {
    const refresh = () => document.visibilityState === 'visible' && setNow(Date.now())
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [])

  if (!deck || !data) return null

  const { progress, reviews, cards, meta } = data
  const queue = buildQueue({ deck, progress, reviews, now, tag, extraNew: meta.extraNew })

  if (practising && queue.next) {
    return (
      <>
        <header className="bar">
          <button className="quiet" onClick={() => onPractisingChange(false)}>
            結束
          </button>
          <span>還有 {queue.remaining} 張</span>
        </header>
        <PracticeCard key={`${queue.next.id}-${reviews.length}`} card={queue.next} />
      </>
    )
  }

  const firstActivity = Math.min(...reviews.slice(0, 1).map((r) => r.at), ...cards.map((c) => c.createdAt))
  const needsBackup = Number.isFinite(firstActivity) && now - (meta.lastBackupAt ?? firstActivity) > WEEK
  const done = queue.remaining === 0

  return (
    <>
      <h1>speak-up</h1>
      {needRefresh && (
        <p className="notice">
          有新版本。<button onClick={() => updateServiceWorker(true)}>更新</button>
        </p>
      )}
      {needsBackup && (
        <p className="notice">
          超過 7 天沒備份了。<button onClick={onBackup}>去備份</button>
        </p>
      )}

      <div className="today">
        <p>{done ? '今天練完了' : '今天還有'}</p>
        {!done && (
          <p className="count">
            {queue.remaining} <span>張</span>
          </p>
        )}
        <p className="muted">本週練了 {daysPracticedThisWeek(reviews, now)} 天，目標 5 天</p>
      </div>

      <label>
        練習範圍
        <select value={tag ?? ''} onChange={(e) => setTag((e.target.value || undefined) as Tag | undefined)}>
          <option value="">全部情境</option>
          {Object.entries(TAGS).map(([key, name]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
      </label>

      {!done && (
        <button
          className="primary wide"
          onClick={() => {
            setNow(Date.now())
            onPractisingChange(true)
          }}
        >
          開始練習
        </button>
      )}
      {done && queue.unseen > 0 && (
        <button className="wide" onClick={() => addExtraNew()}>
          再練 {Math.min(5, queue.unseen)} 句新的
        </button>
      )}
    </>
  )
}
