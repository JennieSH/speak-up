import { useId, useState } from 'react'
import { Icon } from './Icon'
import { Sheet } from './Sheet'

type Props<T extends string> = {
  label: string
  /** 上方已經有標題時，不重複顯示 */
  hideLabel?: boolean
  value: T
  options: readonly (readonly [value: T, name: string])[]
  onChange: (value: T) => void
}

/** 用底部面板取代系統原生的選單 */
export function Select<T extends string>({ label, hideLabel, value, options, onChange }: Props<T>) {
  const id = useId()
  const [open, setOpen] = useState(false)

  return (
    <div className="field">
      <span id={`${id}-label`} hidden={hideLabel}>
        {label}
      </span>
      <button
        type="button"
        id={`${id}-value`}
        className="select"
        aria-haspopup="dialog"
        aria-labelledby={`${id}-label ${id}-value`}
        onClick={() => setOpen(true)}
      >
        <span>{options.find(([key]) => key === value)?.[1]}</span>
        <Icon name="down" />
      </button>
      {open && (
        <Sheet title={label} onClose={() => setOpen(false)}>
          {(close) => (
            <ul className="options">
              {options.map(([key, name]) => (
                <li key={key}>
                  <button
                    type="button"
                    aria-current={key === value || undefined}
                    onClick={() => {
                      onChange(key)
                      void close()
                    }}
                  >
                    <span>{name}</span>
                    {key === value && <Icon name="check" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Sheet>
      )}
    </div>
  )
}
