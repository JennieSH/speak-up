import { useState } from 'react'
import { TAGS } from '../content/sentences'
import { rateCard } from '../data/actions'
import type { Progress, Rating } from '../data/db'
import type { DeckCard } from '../data/deck'
import { pickVoice, useSpeaker, useVoices } from '../speech/useSpeech'
import { useRecorder } from '../speech/useRecorder'
import { Icon } from '../ui/Icon'
import { animationEnd } from '../ui/motion'
import { SpeechControls } from '../ui/SpeechControls'
import { daysUntilReview } from './schedule'

const RATINGS = [
  ['again', '說不出來', 'again'],
  ['hard', '有點卡', 'hard'],
  ['good', '說得出來', 'check'],
] as const

export function PracticeCard({ card, progress }: { card: DeckCard; progress?: Progress }) {
  const [hinted, setHinted] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const speaker = useSpeaker(pickVoice(useVoices()))
  const recorder = useRecorder()
  const recording = recorder.state === 'recording'

  const reveal = async () => {
    // 沒在錄音就直接朗讀，不多等一步，避免 iPhone 認為不是由點擊觸發
    if (recording) await recorder.stop()
    else void recorder.stop()
    setRevealed(true)
    speaker.speak(card.answer)
  }

  const rate = async (rating: Rating) => {
    setSaving(true)
    speaker.stop()
    await animationEnd(200)
    try {
      await rateCard(card.id, rating)
    } catch (e) {
      setError(`沒有存成功：${e instanceof Error ? e.message : e}`)
      setSaving(false)
    }
  }

  const comesBack = (rating: Rating) => {
    if (rating === 'again') return '等一下再來'
    const days = daysUntilReview(card.id, progress, rating, Date.now())
    return days === 1 ? '明天' : `${days} 天後`
  }

  return (
    <article className="practice">
      <div className={saving ? 'flashcard leaving' : 'flashcard'}>
        <p className="muted">{TAGS[card.tag]}</p>
        <p className="situation">{card.situation}</p>

        {hinted && !revealed && (
          <p lang="en" className="hints">
            {card.hints.join(' · ')}
          </p>
        )}

        {revealed && (
          <div className="answer">
            <p lang="en" className="answer-text">
              {card.answer}
            </p>
            <SpeechControls speaker={speaker} text={card.answer} />
            {card.alternatives.length > 0 && (
              <>
                <h2>也可以說</h2>
                <ul lang="en">
                  {card.alternatives.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </>
            )}
            {card.note && (
              <>
                <h2>注意</h2>
                <p>{card.note}</p>
              </>
            )}
          </div>
        )}

        {recorder.url && !recording && (
          <>
            <h2>我的錄音</h2>
            <audio controls src={recorder.url} onPlay={speaker.stop} />
          </>
        )}
        {recorder.error && <p role="alert">{recorder.error}</p>}
        {error && <p role="alert">{error}</p>}
      </div>

      <div className="actions">
        {revealed ? (
          <>
            {hinted && <p className="muted">看過提示，最高算「有點卡」。</p>}
            <div className="ratings">
              {RATINGS.map(([rating, name, icon]) => (
                <button
                  key={rating}
                  className={rating}
                  disabled={saving || (hinted && rating === 'good')}
                  onClick={() => rate(rating)}
                >
                  <Icon name={icon} />
                  <span>{name}</span>
                  <small>{comesBack(rating)}</small>
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="row">
              {card.hints.length > 0 && (
                <button disabled={hinted} onClick={() => setHinted(true)}>
                  提示
                </button>
              )}
              <button
                disabled={recorder.state === 'starting'}
                onClick={() => (recording ? recorder.stop() : recorder.start())}
              >
                {recording ? '停止錄音' : recorder.url ? '重新錄音' : '錄音'}
              </button>
            </div>
            <button className="primary wide" onClick={reveal}>
              看答案
            </button>
          </>
        )}
      </div>
    </article>
  )
}
