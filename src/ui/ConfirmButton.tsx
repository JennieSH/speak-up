import { useState } from 'react'
import { Sheet } from './Sheet'

type Props = {
  children: string
  title: string
  detail: string
  /** 確認按鈕的文字，直接寫會發生什麼事 */
  action: string
  onConfirm: () => Promise<unknown>
}

/** 按下後先從底部詢問，確認才執行 */
export function ConfirmButton({ children, title, detail, action, onConfirm }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        {children}
      </button>
      {open && (
        <Sheet title={title} onClose={() => setOpen(false)}>
          {(close) => (
            <div className="stack">
              <p>{detail}</p>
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
