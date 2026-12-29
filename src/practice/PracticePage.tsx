import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import type { Tag } from '../content/sentences'
import { addExtraNew } from '../data/actions'
import { db, getMeta, updateMeta } from '../data/db'
import { tagOptionsIn } from '../data/deck'
import { shouldRemindBackup } from '../data/reminder'
import { Icon } from '../ui/Icon'
import { animationEnd } from '../ui/motion'
import { Select } from '../ui/Select'
import { useDeck } from '../ui/useDeck'
import { PracticeCard } from './PracticeCard'
import { buildQueue, daysPracticedThisWeek, summarizeToday } from './schedule'
import { Setup } from './Setup'

const DAYS_GOAL = 5

type Props = {
  practising: boolean
  onPractisingChange: (practising: boolean) => void
  onOpenSettings: () => void
  onAddSentence: () => void
}

export function PracticePage({ practising, onPractisingChange, onOpenSettings, onAddSentence }: Props) {
  const [tag, setTag] = useState<Tag>()
  const [leaving, setLeaving] = useState(false)
  const [now, setNow] = useState(Date.now)
  const deck = useDeck()
  const data = useLiveQuery(async () => ({
    progress: await db.progress.toArray(),
    reviews: await db.reviews.toArray(),
    cards: await db.cards.toArray(),
    captures: await db.captures.count(),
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

  const queue = deck && data && buildQueue({ ...data, deck, now, tag, extraNew: data.meta.extraNew })

  // 練完最後一張就結束練習，導覽列才會回來
  const finished = practising && queue && !queue.next
  useEffect(() => {
    if (finished) onPractisingChange(false)
  }, [finished, onPractisingChange])

  const leave = async () => {
    setLeaving(true)
    await animationEnd(180)
    setLeaving(false)
    onPractisingChange(false)
  }

  if (!deck || !data || !queue) return null

  const { progress, reviews, cards, captures, meta } = data

  // 已經有資料的人不用再選，維持全部開啟
  if (!meta.hiddenTags && !reviews.length && !cards.length && !captures) {
    return <Setup onAddSentence={onAddSentence} onOpenSettings={onOpenSettings} />
  }

  if (practising && queue.next) {
    return (
      <div className={leaving ? 'session leaving' : 'session'}>
        <header className="session-bar">
          <button className="round" aria-label="結束練習" onClick={leave}>
            <Icon name="close" />
          </button>
          <progress aria-label="今天的進度" value={queue.done} max={queue.done + queue.remaining} />
          <span>還有 {queue.remaining} 張</span>
        </header>
        <PracticeCard
          key={`${queue.next.id}-${reviews.length}`}
          card={queue.next}
          progress={progress.find((p) => p.id === queue.next?.id)}
        />
      </div>
    )
  }

  const firstActivity = Math.min(...reviews.slice(0, 1).map((r) => r.at), ...cards.map((c) => c.createdAt))
  const needsBackup = shouldRemindBackup(meta, firstActivity, now)
  const done = queue.remaining === 0
  const days = daysPracticedThisWeek(reviews, now)
  const summary = summarizeToday({ deck, progress, reviews, now })

  if (!deck.length) {
    return (
      <div className="home">
        <h1>開口說</h1>
        <div className="today">
          <p className="done-title">{cards.length ? '分類都關掉了' : '還沒有句子'}</p>
          <p className="muted">新增句子，或到設定打開分類，就能開始練習。</p>
        </div>
        <div className="home-actions">
          <button className="primary wide" onClick={onAddSentence}>
            新增句子
          </button>
          <button className="wide" onClick={onOpenSettings}>
            到設定打開分類
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="home">
      <h1>開口說</h1>
      {needRefresh && (
        <p className="notice">
          有新版本。<button onClick={() => updateServiceWorker(true)}>更新</button>
        </p>
      )}
      {needsBackup && (
        <p className="notice">
          <span>超過 30 天沒備份了。</span>
          <button onClick={onOpenSettings}>去備份</button>
          <button
            className="dismiss"
            aria-label="關閉備份提醒"
            onClick={() => updateMeta({ backupReminderClosedAt: Date.now() })}
          >
            <Icon name="close" />
          </button>
        </p>
      )}

      <div className="today">
        <p className={done ? 'done-title' : undefined}>{done ? '今天練完了' : '今天還有'}</p>
        {!done && (
          <p className="count">
            {queue.remaining} <span>張</span>
          </p>
        )}
        <div className="week" aria-hidden="true">
          {Array.from({ length: DAYS_GOAL }, (_, i) => (
            <span key={i} className={i < days ? 'done' : undefined} />
          ))}
        </div>
        <p className="muted">
          本週練了 {days} 天，{days < DAYS_GOAL ? `目標 ${DAYS_GOAL} 天` : '達標了'}
        </p>
      </div>

      {done && summary.practised > 0 && (
        <div className="group">
          <p className="cell">
            <span>今天練了</span>
            <strong>{summary.practised} 張</strong>
          </p>
          <p className="cell">
            <span>第一次就說出來</span>
            <strong>{summary.firstTry} 張</strong>
          </p>
          <p className="cell">
            <span>明天要複習</span>
            <strong>{summary.dueTomorrow} 張</strong>
          </p>
        </div>
      )}

      <div className="home-actions">
        <Select
          label="練習範圍"
          value={tag ?? ''}
          options={[['', '全部情境'], ...tagOptionsIn(deck)]}
          onChange={(value) => setTag(value || undefined)}
        />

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
      </div>
    </div>
  )
}
