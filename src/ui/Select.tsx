import { useId, useRef } from 'react'
import { Icon } from './Icon'

type Props<T extends string> = {
  label: string
  /** 上方已經有標題時，不重複顯示 */
  hideLabel?: boolean
  value: T
  options: readonly (readonly [value: T, name: string])[]
  onChange: (value: T) => void
}

/** 從畫面底部滑出的選單，取代系統原生的樣式 */
export function Select<T extends string>({ label, hideLabel, value, options, onChange }: Props<T>) {
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)

  const open = () => {
    dialog.current?.showModal()
    dialog.current?.querySelector<HTMLElement>('[aria-current]')?.focus()
  }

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
        onClick={open}
      >
        <span>{options.find(([key]) => key === value)?.[1]}</span>
        <Icon name="down" />
      </button>
      <dialog
        ref={dialog}
        className="sheet"
        aria-labelledby={`${id}-title`}
        // 內容填滿整個 dialog，點到 dialog 本身就是點到背景
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        <div className="sheet-body">
          <header className="bar">
            <h2 id={`${id}-title`}>{label}</h2>
            <button type="button" className="quiet" onClick={() => dialog.current?.close()}>
              關閉
            </button>
          </header>
          <ul className="options">
            {options.map(([key, name]) => (
              <li key={key}>
                <button
                  type="button"
                  aria-current={key === value || undefined}
                  onClick={() => {
                    onChange(key)
                    dialog.current?.close()
                  }}
                >
                  <span>{name}</span>
                  {key === value && <Icon name="check" />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </div>
  )
}
