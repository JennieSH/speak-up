import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { createCard, type CardContent } from '../data/actions'
import { db, type Capture } from '../data/db'
import { tagOptions } from '../data/deck'
import { CardForm } from '../ui/CardForm'
import { ConfirmButton } from '../ui/ConfirmButton'
import { Icon } from '../ui/Icon'
import { showToast } from '../ui/Toast'
import { useCustomTopics } from '../ui/useDeck'
import { buildPrompt, parseReply } from './prompt'

export function CapturePage() {
  const [meaning, setMeaning] = useState('')
  const [said, setSaid] = useState('')
  const [context, setContext] = useState('')
  const [error, setError] = useState('')
  const captures = useLiveQuery(() => db.captures.reverse().toArray())

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!meaning.trim()) return setError('先寫下你想表達什麼。')
    try {
      await db.captures.add({ meaning: meaning.trim(), said: said.trim(), context: context.trim(), createdAt: Date.now() })
      setMeaning('')
      setSaid('')
      setContext('')
      setError('')
      showToast('已記下來')
    } catch (e) {
      setError(`沒有存成功：${e instanceof Error ? e.message : e}`)
    }
  }

  return (
    <>
      <h1>剛剛那句怎麼講</h1>
      <form onSubmit={save}>
        <label>
          想表達什麼（可中英夾雜）
          <textarea rows={2} value={meaning} onChange={(e) => setMeaning(e.target.value)} />
        </label>
        <label>
          當時怎麼說（選填）
          <textarea rows={2} value={said} onChange={(e) => setSaid(e.target.value)} />
        </label>
        <label>
          情境（選填）
          <input value={context} onChange={(e) => setContext(e.target.value)} />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary wide">先記下來</button>
      </form>

      <h2 className="section-title">待整理（{captures?.length ?? 0}）</h2>
      {captures?.length === 0 && <p className="muted">記下的句子會出現在這裡，有空再問 AI、存成卡片。</p>}
      {!!captures?.length && (
        <div className="group">
          {captures.map((c) => (
            <CaptureItem key={c.id} capture={c} />
          ))}
        </div>
      )}
    </>
  )
}

function CaptureItem({ capture }: { capture: Capture }) {
  const [reply, setReply] = useState('')
  const [draft, setDraft] = useState<CardContent>()
  const [message, setMessage] = useState('')
  const options = tagOptions(useCustomTopics().map((c) => c.tag))
  const prompt = buildPrompt(capture, options)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt)
      setMessage('已複製，貼到 AI 後把整段回覆貼回下方。')
    } catch {
      setMessage('無法自動複製，請展開下方的 prompt 手動複製。')
    }
  }

  const parse = () => {
    const { content, missing } = parseReply(reply, options)
    setDraft(content)
    setMessage(missing.length ? `這些欄位沒有讀到，請手動補：${missing.join('、')}` : '')
  }

  const fillByHand = () => {
    setDraft({ tag: 'other', situation: capture.context, answer: '', alternatives: [], hints: [], note: '' })
    setMessage('')
  }

  return (
    <details className="item">
      <summary>
        {capture.meaning}
        <Icon name="down" />
      </summary>
      <div className="stack">
      {capture.said && <p className="muted">當時說：{capture.said}</p>}
      {capture.context && <p className="muted">情境：{capture.context}</p>}
      {message && <p role="status">{message}</p>}
      <button onClick={copy}>複製 prompt</button>
      <details>
        <summary>
          看 prompt
          <Icon name="down" />
        </summary>
        <pre>{prompt}</pre>
      </details>
      <label>
        AI 的回覆
        <textarea rows={4} value={reply} onChange={(e) => setReply(e.target.value)} />
      </label>
      <div className="row">
        <button className="primary" disabled={!reply.trim()} onClick={parse}>
          拆成卡片
        </button>
        <button onClick={fillByHand}>自己填</button>
        <ConfirmButton
          title="刪除這筆？"
          detail="刪除後無法復原。"
          action="刪除"
          onConfirm={async () => {
            await db.captures.delete(capture.id)
            showToast('已刪除')
          }}
        >
          刪除
        </ConfirmButton>
      </div>
      </div>
      {draft && (
        <CardForm
          initial={draft}
          title="整理成卡片"
          submitLabel="存成卡片"
          notice={message}
          onSubmit={async (content) => {
            await createCard(content, capture.id)
            showToast('已存成卡片')
          }}
          onClose={() => {
            setDraft(undefined)
            setMessage('')
          }}
        />
      )}
    </details>
  )
}
