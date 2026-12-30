import { useId, useState, type ReactNode } from 'react'
import { tagFromName, type Tag } from '../content/sentences'
import type { CardContent } from '../data/actions'
import { tagOptions } from '../data/deck'
import { Icon } from './Icon'
import { Select } from './Select'
import { Sheet } from './Sheet'
import { useOwnTopics } from './useDeck'

type Props = {
  initial?: CardContent
  title: string
  submitLabel: string
  /** 顯示在表單最上面，例如哪些欄位沒有讀到 */
  notice?: string
  onSubmit: (content: CardContent) => Promise<unknown>
  onClose: () => void
  /** 放在表單下方，例如刪除 */
  children?: (close: () => Promise<void>) => ReactNode
}

const lines = (s: string, separator: RegExp) => s.split(separator).map((x) => x.trim()).filter(Boolean)

export function CardForm({ initial, title, submitLabel, notice, onSubmit, onClose, children }: Props) {
  const id = useId()
  const own = useOwnTopics().map((t) => t.tag)
  const [tag, setTag] = useState<Tag>(initial?.tag ?? 'other')
  const [situation, setSituation] = useState(initial?.situation ?? '')
  const [answer, setAnswer] = useState(initial?.answer ?? '')
  const [alternatives, setAlternatives] = useState(initial?.alternatives.join('\n') ?? '')
  const [hints, setHints] = useState(initial?.hints.join(', ') ?? '')
  const [note, setNote] = useState(initial?.note ?? '')
  // 已經有內容就展開，避免看不到需要檢查的欄位
  const [hasMore] = useState(Boolean(notice || initial?.answer || alternatives || hints || note))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: React.FormEvent, close: () => Promise<void>) => {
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
      await close()
    } catch (e) {
      setError(`沒有存成功：${e instanceof Error ? e.message : e}`)
      setSaving(false)
    }
  }

  return (
    <Sheet
      title={title}
      onClose={onClose}
      action={
        <button form={id} className="primary" disabled={saving}>
          {submitLabel}
        </button>
      }
    >
      {(close) => (
        <div className="stack">
          <form id={id} onSubmit={(e) => submit(e, close)}>
            {error && <p role="alert">{error}</p>}
            {notice && <p className="notice">{notice}</p>}
            <label>
              中文情境
              <textarea rows={2} value={situation} onChange={(e) => setSituation(e.target.value)} />
            </label>
            <label>
              最自然的英文
              <textarea lang="en" rows={2} value={answer} onChange={(e) => setAnswer(e.target.value)} />
            </label>
            <details className="more" open={hasMore}>
              <summary>
                更多欄位（選填）
                <Icon name="down" />
              </summary>
              <div className="stack">
              <Select
                label="分類"
                value={tag}
                // 剛輸入、還沒存的分類排最前面
                options={tagOptions(own.includes(tag) ? own : [tag, ...own])}
                onChange={setTag}
                create={tagFromName}
              />
              <label>
                其他說法（一行一種）
                <textarea lang="en" rows={2} value={alternatives} onChange={(e) => setAlternatives(e.target.value)} />
              </label>
              <label>
                關鍵字提示（用逗號分開）
                <input lang="en" value={hints} onChange={(e) => setHints(e.target.value)} />
              </label>
              <label>
                語氣或常見錯誤
                <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
              </label>
              </div>
            </details>
          </form>
          {children?.(close)}
        </div>
      )}
    </Sheet>
  )
}
