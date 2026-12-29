import { useRef, type ReactNode } from 'react'

type Props = { children: ReactNode; className?: string; onPick: (file: File) => void }

/** 用一般按鈕取代瀏覽器原生的選檔元件，原生的文字會跟著系統語言變 */
export function FilePicker({ children, className, onPick }: Props) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <button type="button" className={className} onClick={() => input.current?.click()}>
        {children}
      </button>
      <input
        ref={input}
        type="file"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) onPick(file)
        }}
      />
    </>
  )
}
