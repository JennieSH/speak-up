import type { Tag } from '../content/sentences'
import { TOPICS } from '../data/deck'
import { Icon } from './Icon'

type Props = {
  hidden: Tag[]
  onChange: (hidden: Tag[]) => void
  topics?: readonly { tag: Tag; name: string; count: number }[]
  /** 有值時，每列右邊多一個編輯按鈕 */
  onEdit?: (tag: Tag) => void
}

/** 每個分類一個開關 */
export function TopicSwitches({ hidden, onChange, topics = TOPICS, onEdit }: Props) {
  return (
    <div className="group">
      {topics.map(({ tag, name, count }) => {
        const on = !hidden.includes(tag)
        return (
          <div key={tag} className="topic">
            <button
              type="button"
              role="switch"
              aria-checked={on}
              className="cell"
              onClick={() => onChange(on ? [...hidden, tag] : hidden.filter((t) => t !== tag))}
            >
              <span>{name}</span>
              <span className="value">{count} 句</span>
              <span className="switch" />
            </button>
            {onEdit && (
              <button type="button" className="edit" aria-label={`編輯「${name}」`} onClick={() => onEdit(tag)}>
                <Icon name="capture" />
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}
