import type { Tag } from '../content/sentences'
import { TOPICS } from '../data/deck'

type Props = { hidden: Tag[]; onChange: (hidden: Tag[]) => void }

/** 每個內建主題一個開關 */
export function TopicSwitches({ hidden, onChange }: Props) {
  return (
    <div className="group">
      {TOPICS.map(({ tag, name, count }) => {
        const on = !hidden.includes(tag)
        return (
          <button
            key={tag}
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
        )
      })}
    </div>
  )
}
