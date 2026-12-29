import { useState, type ReactNode } from 'react'
import { Sheet } from './Sheet'

type Props = {
  children: ReactNode
  className?: string
  disabled?: boolean
  title: string
  detail: string
  /** 確認按鈕的文字，直接寫會發生什麼事 */
  action: string
  onConfirm: () => Promise<unknown>
  /** 放在確認按鈕上方，例如先備份 */
  extra?: ReactNode
}

/** 按下後先從底部詢問，確認才執行 */
export function ConfirmButton({ children, className, disabled, title, detail, action, onConfirm, extra }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className={className} disabled={disabled} onClick={() => setOpen(true)}>
        {children}
      </button>
      {open && (
        <Sheet title={title} onClose={() => setOpen(false)}>
          {(close) => (
            <div className="stack">
              <p>{detail}</p>
              {extra}
              <button
                type="button"
                className="primary wide"
                onClick={async () => {
                  await close()
                  await onConfirm()
                }}
              >
                {action}
              </button>
            </div>
          )}
        </Sheet>
      )}
    </>
  )
}
