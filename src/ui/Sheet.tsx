import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { Icon } from './Icon'
import { animationEnd } from './motion'

type Close = () => Promise<void>
type Props = {
  title: string
  onClose: () => void
  /** 有值時占滿整個畫面，關閉移到左邊，右邊放這個按鈕 */
  action?: ReactNode
  children: (close: Close) => ReactNode
}

/** 從畫面底部滑出的面板。要顯示時才放進畫面，收起動畫播完會呼叫 onClose。 */
export function Sheet({ title, onClose, action, children }: Props) {
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    const element = dialog.current
    if (!element || element.open) return
    element.showModal()
    element.querySelector<HTMLElement>('[aria-current]')?.focus()
  }, [])

  const close = async () => {
    const element = dialog.current
    if (!element || element.classList.contains('closing')) return
    element.classList.add('closing')
    await animationEnd(180)
    // 先關閉再移除，焦點才會回到原本的按鈕
    element.close()
    onClose()
  }

  const closeButton = (
    <button type="button" className="round" aria-label={action ? '取消' : '關閉'} onClick={close}>
      <Icon name="close" />
    </button>
  )

  return (
    <dialog
      ref={dialog}
      className={action ? 'sheet full' : 'sheet'}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault()
        void close()
      }}
      // 內容填滿整個 dialog，點到 dialog 本身就是點到背景
      onClick={(e) => e.target === e.currentTarget && void close()}
    >
      <div className="sheet-body">
        <header className={action ? 'sheet-bar with-action' : 'sheet-bar'}>
          {action && closeButton}
          <h2 id={id}>{title}</h2>
          {action ?? closeButton}
        </header>
        {children(close)}
      </div>
    </dialog>
  )
}
