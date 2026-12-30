import { useState } from 'react'
import type { Tag } from '../content/sentences'
import { updateMeta } from '../data/db'
import { TOPICS } from '../data/deck'
import { TopicSwitches } from '../ui/TopicSwitches'
import { Wave } from '../ui/Wave'

type Props = { onAddSentence: () => void; onOpenSettings: () => void }

/** 第一次使用時選擇要練的主題 */
export function Setup({ onAddSentence, onOpenSettings }: Props) {
  const [hidden, setHidden] = useState<Tag[]>([])
  const count = TOPICS.filter((t) => !hidden.includes(t.tag)).reduce((sum, t) => sum + t.count, 0)

  return (
    <div className="home setup">
      <h1 className="with-logo">
        <span className="logo">
          <Wave />
        </span>
        你想練哪些情境？
      </h1>
      <p className="muted">之後可以到「設定」的「題庫」隨時調整，也能加入自己的句子。</p>
      <TopicSwitches hidden={hidden} onChange={setHidden} />
      <div className="home-actions">
        <button className="primary wide" disabled={count === 0} onClick={() => updateMeta({ hiddenTags: hidden })}>
          {count === 0 ? '至少選一個主題' : `用這 ${count} 句開始`}
        </button>
        <button
          className="wide"
          onClick={async () => {
            await updateMeta({ hiddenTags: TOPICS.map((t) => t.tag) })
            onAddSentence()
          }}
        >
          只練我自己的句子
        </button>
        <button className="link" onClick={onOpenSettings}>
          我有備份檔，要還原
        </button>
      </div>
    </div>
  )
}
