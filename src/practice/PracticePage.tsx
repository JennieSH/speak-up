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
import { Wave } from '../ui/Wave'
import { PracticeCard } from './PracticeCard'
import { buildQueue, practiceWeek, summarizeToday } from './schedule'
import { Setup } from './Setup'

const DAYS_GOAL = 5
const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日']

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

  // 主畫面 APP 常常放在背景過夜，回來時要重新判斷今天是哪一天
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
  const week = practiceWeek(reviews, now)
  const days = week.days.filter(Boolean).length
  const summary = summarizeToday({ deck, progress, reviews, now })
  // 選了範圍時，練完那一類不代表今天都練完了
  const others = done && tag ? buildQueue({ ...data, deck, now, extraNew: meta.extraNew }).remaining : 0
  const parts = [
    ['複習', queue.parts.review],
    ['新句子', queue.parts.fresh],
    ['重練', queue.parts.retry],
  ].flatMap(([name, count]) => (count ? `${name} ${count} 張` : []))
  const start = () => {
    setNow(Date.now())
    onPractisingChange(true)
  }

  const title = (
    <h1 className="with-wave">
      開口說
      <Wave />
    </h1>
  )

  if (!deck.length) {
    return (
      <div className="home">
        {title}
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
      {title}
      {needRefresh && (
        <p className="notice">
          有新版本。<button onClick={() => updateServiceWorker(true)}>更新</button>
        </p>
      )}
      {/* 一次只提醒一件事，小螢幕才放得下開始按鈕 */}
      {needsBackup && !needRefresh && (
        <p className="notice">
          <span>30 天沒備份了</span>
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
        {!done ? (
          <>
            <p>今天還有</p>
            <p className="count">
              {queue.remaining} <span>張</span>
            </p>
            <p className="muted">{parts.join('，')}</p>
          </>
        ) : others > 0 ? (
          <>
            <p className="done-title">這個範圍練完了</p>
            <p className="muted">全部情境還有 {others} 張</p>
          </>
        ) : (
          <>
            <p className="done-title">今天練完了</p>
            {summary.practised > 0 && (
              <p className="muted">
                練了 {summary.practised} 張{summary.firstTry > 0 && `，${summary.firstTry} 張第一次就說出來`}
              </p>
            )}
            {summary.dueTomorrow > 0 && <p className="muted">明天要複習 {summary.dueTomorrow} 張</p>}
          </>
        )}
      </div>

      <div className="group week">
        <div className="weekdays" aria-hidden="true">
          {WEEKDAYS.map((name, i) => (
            <span key={name} className={i === week.today ? 'now' : undefined}>
              {name}
              <i className={week.days[i] ? 'done' : undefined} />
            </span>
          ))}
        </div>
        <p className="muted">
          本週練了 {days} 天，{days < DAYS_GOAL ? `目標 ${DAYS_GOAL} 天` : '達標了'}
        </p>
      </div>

      <div className="home-actions">
        <div className="group">
          <Select
            cell
            label="練習範圍"
            value={tag ?? ''}
            options={[['', '全部情境'], ...tagOptionsIn(deck)]}
            onChange={(value) => setTag(value || undefined)}
          />
        </div>

        {!done && (
          <button className="primary wide" onClick={start}>
            開始練習
          </button>
        )}
        {others > 0 && (
          <button
            className="primary wide"
            onClick={() => {
              setTag(undefined)
              start()
            }}
          >
            練全部情境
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
