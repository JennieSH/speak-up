import { isCustomTag, type Tag } from '../content/sentences'
import { TOPICS } from '../data/deck'
import { Icon } from './Icon'

type Props = {
  hidden: Tag[]
  onChange: (hidden: Tag[]) => void
  topics?: readonly { tag: Tag; name: string; count: number }[]
  /** 有值時，自訂分類點名稱可以編輯，點右邊才是開關。「其他」不能編輯 */
  onEdit?: (tag: Tag) => void
}

/** 每個分類一個開關 */
export function TopicSwitches({ hidden, onChange, topics = TOPICS, onEdit }: Props) {
  return (
    <div className="group">
      {topics.map(({ tag, name, count }) => {
        const on = !hidden.includes(tag)
        const editable = onEdit && isCustomTag(tag)
        return (
          <div key={tag} className="topic">
            {editable && (
              <button type="button" className="cell edit" aria-label={`編輯「${name}」`} onClick={() => onEdit(tag)}>
                <span>{name}</span>
                <Icon name="capture" />
              </button>
            )}
            <button
              type="button"
              role="switch"
              aria-checked={on}
              aria-label={name}
              className="cell"
              onClick={() => onChange(on ? [...hidden, tag] : hidden.filter((t) => t !== tag))}
            >
              {!editable && <span>{name}</span>}
              <span className="value">{count} 句</span>
              <span className="switch" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
