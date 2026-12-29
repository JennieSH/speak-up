import { useState } from 'react'
import { TAG_OPTIONS, type Tag } from '../content/sentences'
import type { CardContent } from '../data/actions'
import { Select } from './Select'

type Props = {
  initial?: CardContent
  submitLabel: string
  onSubmit: (content: CardContent) => Promise<unknown>
  onCancel: () => void
}

const lines = (s: string, separator: RegExp) => s.split(separator).map((x) => x.trim()).filter(Boolean)

export function CardForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const [tag, setTag] = useState<Tag>(initial?.tag ?? 'other')
  const [situation, setSituation] = useState(initial?.situation ?? '')
  const [answer, setAnswer] = useState(initial?.answer ?? '')
  const [alternatives, setAlternatives] = useState(initial?.alternatives.join('\n') ?? '')
  const [hints, setHints] = useState(initial?.hints.join(', ') ?? '')
  const [note, setNote] = useState(initial?.note ?? '')
  // 已經有內容就展開，避免看不到需要檢查的欄位
  const [hasMore] = useState(Boolean(initial?.answer || alternatives || hints || note))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!situation.trim() || !answer.trim()) return setError('情境和最自然的英文都要填。')
    setSaving(true)
    try {
      await onSubmit({
        tag,
        situation: situation.trim(),
        answer: answer.trim(),
        alternatives: lines(alternatives, /\n/),
        hints: lines(hints, /[,，、]/),
        note: note.trim(),
      })
    } catch (e) {
      setError(`沒有存成功：${e instanceof Error ? e.message : e}`)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <label>
        中文情境
        <textarea rows={3} value={situation} onChange={(e) => setSituation(e.target.value)} />
      </label>
      <label>
        最自然的英文
        <textarea lang="en" rows={3} value={answer} onChange={(e) => setAnswer(e.target.value)} />
      </label>
      <details className="more" open={hasMore}>
        <summary>更多欄位（選填）</summary>
        <Select label="分類" value={tag} options={TAG_OPTIONS} onChange={setTag} />
        <label>
          其他說法（一行一種）
          <textarea lang="en" rows={3} value={alternatives} onChange={(e) => setAlternatives(e.target.value)} />
        </label>
        <label>
          關鍵字提示（用逗號分開）
          <input lang="en" value={hints} onChange={(e) => setHints(e.target.value)} />
        </label>
        <label>
          語氣或常見錯誤
          <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
      </details>
      {error && <p role="alert">{error}</p>}
      <div className="row">
        <button className="primary" disabled={saving}>
          {submitLabel}
        </button>
        <button type="button" onClick={onCancel}>
          取消
        </button>
      </div>
    </form>
  )
}
