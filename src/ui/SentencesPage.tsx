import { useState } from 'react'
import { TAGS, type Tag } from '../content/sentences'
import { createCard, deleteCard, resetCard, saveCard } from '../data/actions'
import type { DeckCard } from '../data/deck'
import { CardForm } from './CardForm'
import { useDeck } from './useDeck'

export function SentencesPage() {
  const deck = useDeck()
  const [tag, setTag] = useState<Tag | ''>('')
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<DeckCard | 'new'>()

  if (editing) {
    const card = editing === 'new' ? undefined : editing
    const close = () => setEditing(undefined)
    return (
      <>
        <h1>{card ? '編輯句子' : '新增句子'}</h1>
        <CardForm
          initial={card}
          submitLabel="儲存"
          onSubmit={async (content) => {
            await (card ? saveCard(card.id, content) : createCard(content))
            close()
          }}
          onCancel={close}
        />
        {card?.source === 'mine' && (
          <button
            className="quiet"
            onClick={async () => {
              if (!confirm('刪除這句和它的練習進度？刪除後無法復原。')) return
              await deleteCard(card.id)
              close()
            }}
          >
            刪除這句
          </button>
        )}
        {card?.source === 'edited' && (
          <button
            className="quiet"
            onClick={async () => {
              if (!confirm('放棄你的修改，改回內建內容？練習進度會保留。')) return
              await resetCard(card.id)
              close()
            }}
          >
            改回內建內容
          </button>
        )}
      </>
    )
  }

  const query = search.trim().toLowerCase()
  const shown = deck?.filter(
    (c) => (!tag || c.tag === tag) && (!query || `${c.situation} ${c.answer}`.toLowerCase().includes(query)),
  )

  return (
    <>
      <header className="bar">
        <h1>句子</h1>
        <button onClick={() => setEditing('new')}>新增</button>
      </header>
      <label>
        搜尋
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
      </label>
      <label>
        分類
        <select value={tag} onChange={(e) => setTag(e.target.value as Tag | '')}>
          <option value="">全部</option>
          {Object.entries(TAGS).map(([key, name]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <p className="muted">{shown?.length ?? 0} 句，點一下可以編輯</p>
      <ul className="list">
        {shown?.map((c) => (
          <li key={c.id}>
            <button className="list-item" onClick={() => setEditing(c)}>
              <span>{c.situation}</span>
              <span lang="en" className="muted">
                {c.answer}
              </span>
              {c.source !== 'builtin' && <span className="badge">{c.source === 'mine' ? '我的' : '改過'}</span>}
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
