import { useId, useState } from 'react'
import { isCustomTag, tagFromName, tagName, type Tag } from '../content/sentences'
import { moveTag } from '../data/actions'
import { updateMeta } from '../data/db'
import { TOPICS } from '../data/deck'
import { ConfirmButton } from './ConfirmButton'
import { Icon } from './Icon'
import { Sheet } from './Sheet'
import { showToast } from './Toast'
import { TopicSwitches } from './TopicSwitches'
import { useCustomTopics } from './useDeck'

/** 設定頁的題庫：開關所有分類，改名或刪除自訂分類 */
export function TopicSettings({ hidden }: { hidden: Tag[] }) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Tag>()
  const custom = useCustomTopics()
  const on = [...TOPICS, ...custom].filter((t) => !hidden.includes(t.tag)).length
  const save = (hiddenTags: Tag[]) => updateMeta({ hiddenTags })

  return (
    <>
      <h2>題庫</h2>
      <div className="group">
        <button className="cell" aria-haspopup="dialog" onClick={() => setOpen(true)}>
          <span>分類</span>
          <span className="value">{on} 個開啟</span>
          <Icon name="next" />
        </button>
      </div>
      {open && (
        <Sheet title="分類" onClose={() => setOpen(false)}>
          {() => (
            <div className="stack">
              <div>
                <h3>內建</h3>
                <TopicSwitches hidden={hidden} onChange={save} />
              </div>
              <div>
                <h3>自訂</h3>
                {custom.length ? (
                  <TopicSwitches hidden={hidden} onChange={save} topics={custom} onEdit={setEditing} />
                ) : (
                  <p className="muted">還沒有。編輯句子時，可以在「更多欄位」的「分類」加入。</p>
                )}
              </div>
              <p className="muted">
                關掉的分類不會出現在練習、句子和 Anki 匯出，練習進度會保留。自己新增的句子放在內建分類時不受影響。
              </p>
            </div>
          )}
        </Sheet>
      )}
      {editing && (
        <EditTopic
          tag={editing}
          count={custom.find((t) => t.tag === editing)?.count ?? 0}
          existing={custom.map((t) => t.tag)}
          onClose={() => setEditing(undefined)}
        />
      )}
    </>
  )
}

type EditProps = { tag: Tag; count: number; existing: Tag[]; onClose: () => void }

function EditTopic({ tag, count, existing, onClose }: EditProps) {
  const id = useId()
  const [name, setName] = useState(tagName(tag))
  const [error, setError] = useState('')
  const next = tagFromName(name)
  const merging = Boolean(name.trim()) && next !== tag && (!isCustomTag(next) || existing.includes(next))

  const move = async (to: Tag, done: string, close: () => Promise<void>) => {
    try {
      await moveTag(tag, to)
      showToast(done)
      await close()
    } catch (e) {
      setError(`沒有存成功：${e instanceof Error ? e.message : e}`)
    }
  }

  return (
    <Sheet
      title="編輯分類"
      onClose={onClose}
      action={
        <button form={id} className="primary">
          儲存
        </button>
      }
    >
      {(close) => (
        <div className="stack">
          <form
            id={id}
            onSubmit={(e) => {
              e.preventDefault()
              if (!name.trim()) return setError('請輸入名稱。')
              void move(next, merging ? '已合併' : '已儲存', close)
            }}
          >
            {error && <p role="alert">{error}</p>}
            <label>
              名稱
              <input maxLength={20} value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            {merging && <p className="muted">已經有「{tagName(next)}」，儲存後這 {count} 句會併過去。</p>}
          </form>
          <ConfirmButton
            title={`刪除「${tagName(tag)}」？`}
            detail={`裡面的 ${count} 句會移到「其他」，句子和練習進度都會保留。`}
            action="刪除分類"
            onConfirm={() => move('other', '已刪除分類', close)}
          >
            刪除分類
          </ConfirmButton>
        </div>
      )}
    </Sheet>
  )
}
