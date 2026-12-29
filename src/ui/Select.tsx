import { useId, useState } from 'react'
import { Icon } from './Icon'
import { Sheet } from './Sheet'

type Props<T extends string> = {
  label: string
  /** 上方已經有標題時，不重複顯示 */
  hideLabel?: boolean
  /** 放在分組清單裡：名稱在左，目前的值在右 */
  cell?: boolean
  value: T
  options: readonly (readonly [value: T, name: string])[]
  onChange: (value: T) => void
  /** 可以自己新增選項時，把名稱轉成值 */
  create?: (name: string) => T
}

/** 用底部面板取代系統原生的選單 */
export function Select<T extends string>({ label, hideLabel, cell, value, options, onChange, create }: Props<T>) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [newName, setNewName] = useState('')

  const add = (close: () => Promise<void>) => {
    const name = newName.trim().replace(/\s+/g, ' ')
    if (!name || !create) return
    // 同名的直接選現有的
    onChange(options.find(([, existing]) => existing === name)?.[0] ?? create(name))
    setNewName('')
    void close()
  }

  return (
    <div className={cell ? undefined : 'field'}>
      <span id={`${id}-label`} hidden={hideLabel || cell}>
        {label}
      </span>
      <button
        type="button"
        id={`${id}-value`}
        className={cell ? 'cell' : 'select'}
        aria-haspopup="dialog"
        aria-labelledby={`${id}-label ${id}-value`}
        onClick={() => setOpen(true)}
      >
        {cell && <span aria-hidden="true">{label}</span>}
        <span className={cell ? 'value' : undefined}>{options.find(([key]) => key === value)?.[1]}</span>
        <Icon name={cell ? 'next' : 'down'} />
      </button>
      {open && (
        <Sheet title={label} onClose={() => setOpen(false)}>
          {(close) => (
            <>
            {create && (
              <div className="add-option">
                <input
                  aria-label={`新增${label}`}
                  placeholder={`新增${label}`}
                  maxLength={20}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    // 注音選字時的 Enter 不算送出；外層可能是表單，要擋掉預設的送出
                    if (e.key !== 'Enter' || e.nativeEvent.isComposing || e.keyCode === 229) return
                    e.preventDefault()
                    add(close)
                  }}
                />
                <button type="button" disabled={!newName.trim()} onClick={() => add(close)}>
                  加入
                </button>
              </div>
            )}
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
            </>
          )}
        </Sheet>
      )}
    </div>
  )
}
