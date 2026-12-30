import { useState } from 'react'
import { tagName, type Tag } from '../content/sentences'
import { createCard, deleteCard, resetCard, saveCard } from '../data/actions'
import { sortDeck, tagOptionsIn, type DeckCard, type SortOrder } from '../data/deck'
import { CardForm } from './CardForm'
import { ConfirmButton } from './ConfirmButton'
import { Icon } from './Icon'
import { Select } from './Select'
import { showToast } from './Toast'
import { useDeck } from './useDeck'

export function SentencesPage({ startAdding }: { startAdding: boolean }) {
  const deck = useDeck()
  const [picked, setTag] = useState<Tag | ''>('')
  const [search, setSearch] = useState('')
  const [order, setOrder] = useState<SortOrder>('newest')
  const [editing, setEditing] = useState<DeckCard | 'new' | undefined>(startAdding ? 'new' : undefined)

  const options = tagOptionsIn(deck)
  // 自訂分類的最後一句改到別類後，分類就消失，回到全部
  const tag = options.some(([key]) => key === picked) ? picked : ''
  const card = editing === 'new' ? undefined : editing
  const query = search.trim().toLowerCase()
  const shown = deck && sortDeck(deck, order).filter(
    (c) => (!tag || c.tag === tag) && (!query || `${c.situation} ${c.answer}`.toLowerCase().includes(query)),
  )

  /** 清單內容換了就回到第一句，不會停在中間 */
  const fromTop = <T,>(set: (value: T) => void) => (value: T) => {
    set(value)
    scrollTo(0, 0)
  }
  const changeSearch = fromTop(setSearch)

  return (
    <>
      <h1>句子</h1>
      <div className="filters">
        <input
          type="search"
          aria-label="搜尋"
          placeholder="搜尋中英文"
          value={search}
          onChange={(e) => changeSearch(e.target.value)}
        />
        <Select label="分類" hideLabel value={tag} options={[['', '全部分類'], ...options]} onChange={fromTop(setTag)} />
        <button className="primary" aria-label="新增句子" onClick={() => setEditing('new')}>
          <Icon name="add" />
        </button>
      </div>
      <div className="list-head">
      <p className="muted">
        {shown?.length
          ? `共 ${shown.length} 句`
          : deck?.length
            ? '沒有符合的句子'
            : deck && '目前沒有句子，可以按「＋」新增，或到設定打開分類'}
      </p>
      {!!shown?.length && (
        <button
          aria-label={`排序：${order === 'newest' ? '新到舊' : '舊到新'}，按一下切換`}
          onClick={() => {
            const next = order === 'newest' ? 'oldest' : 'newest'
            fromTop(setOrder)(next)
            // 只有圖示，切換後用文字說明目前的順序
            showToast(next === 'newest' ? '新到舊' : '舊到新')
          }}
        >
          <Icon name={order} />
        </button>
      )}
      </div>
      <ul className="group list" hidden={!shown?.length}>
        {shown?.map((c) => (
          <li key={c.id}>
            <button className="cell list-item" onClick={() => setEditing(c)}>
              <span>
              <span className="two-lines">{c.situation}</span>
              <span lang="en" className="muted one-line">
                {c.answer}
              </span>
              {/* 已經選了分類，就不重複標示 */}
              {!tag && <span className="badge">{tagName(c.tag)}</span>}
              {c.source === 'edited' && <span className="badge">已修改</span>}
              </span>
              <Icon name="next" />
            </button>
          </li>
        ))}
      </ul>
      {editing && (
        <CardForm
          initial={card}
          title={card ? '編輯句子' : '新增句子'}
          submitLabel="儲存"
          onSubmit={async (content) => {
            await (card ? saveCard(card.id, content) : createCard(content))
            showToast('已儲存')
          }}
          onClose={() => setEditing(undefined)}
        >
          {(close) => (
            <>
              {card?.source === 'mine' && (
                <ConfirmButton
                  title="刪除這句？"
                  detail="練習進度會一起刪除，無法復原。"
                  action="刪除"
                  onConfirm={async () => {
                    await deleteCard(card.id)
                    showToast('已刪除')
                    await close()
                  }}
                >
                  刪除這句
                </ConfirmButton>
              )}
              {card?.source === 'edited' && (
                <ConfirmButton
                  title="改回內建內容？"
                  detail="你的修改會消失，練習進度會保留。"
                  action="改回內建內容"
                  onConfirm={async () => {
                    await resetCard(card.id)
                    showToast('已改回內建內容')
                    await close()
                  }}
                >
                  改回內建內容
                </ConfirmButton>
              )}
            </>
          )}
        </CardForm>
      )}
    </>
  )
}
