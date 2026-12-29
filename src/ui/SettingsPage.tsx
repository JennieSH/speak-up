import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState } from 'react'
import { clearAll, countEdited, restoreBuiltin } from '../data/actions'
import { createBackup, parseBackup, restoreBackup, toAnkiCsv, type Backup } from '../data/backup'
import { getMeta, updateMeta } from '../data/db'
import { sentences } from '../content/sentences'
import { TOPICS } from '../data/deck'
import { forgetVoice, pickVoice, saveVoice, useSpeaker, useVoices } from '../speech/useSpeech'
import { ConfirmButton } from './ConfirmButton'
import { FilePicker } from './FilePicker'
import { Icon } from './Icon'
import { Select } from './Select'
import { shareFile } from './share'
import { Sheet } from './Sheet'
import { SpeechControls } from './SpeechControls'
import { showToast } from './Toast'
import { TopicSwitches } from './TopicSwitches'
import { useDeck } from './useDeck'
import { isInstalled, usePersistentStorage } from './usePersistentStorage'

const formatTime = (time?: number) =>
  time ? new Date(time).toLocaleString('zh-TW', { dateStyle: 'medium', timeStyle: 'short' }) : '從來沒有'
const pad = (n: number) => String(n).padStart(2, '0')
const fileDate = (d = new Date()) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`

export function SettingsPage({ onCleared }: { onCleared: () => void }) {
  const deck = useDeck()
  const meta = useLiveQuery(getMeta)
  // 先準備好內容，按下按鈕時才能立刻開分享選單
  const current = useLiveQuery(() => createBackup())
  const [incoming, setIncoming] = useState<Backup>()
  const [message, setMessage] = useState('')
  const storage = usePersistentStorage()
  const edited = useLiveQuery(countEdited) ?? 0
  const [pickingTopics, setPickingTopics] = useState(false)
  const hiddenTags = meta?.hiddenTags ?? []

  /** 回傳的文字會留在備份區塊，只用在需要使用者照著做的事；其他結果用 showToast */
  const attempt = async (action: () => Promise<string | void>) => {
    setMessage('')
    try {
      setMessage((await action()) ?? '')
    } catch (e) {
      setMessage(`失敗：${e instanceof Error ? e.message : e}`)
    }
  }

  const backup = () =>
    attempt(async () => {
      const exportedAt = Date.now()
      const text = JSON.stringify({ ...current, exportedAt })
      // 分享選單不一定接受 .json，所以用 .txt
      const file = new File([text], `speak-up-backup-${fileDate()}.txt`, { type: 'text/plain' })
      if (!(await shareFile(file))) return showToast('已取消，沒有備份')
      await updateMeta({ lastBackupAt: exportedAt })
      return '已送出。請到「檔案」確認有存到。'
    })

  const exportCsv = async () => {
    try {
      const file = new File([toAnkiCsv(deck ?? [])], `speak-up-anki-${fileDate()}.csv`, { type: 'text/csv' })
      showToast((await shareFile(file)) ? '已匯出' : '已取消匯出')
    } catch (e) {
      showToast(`匯出失敗：${e instanceof Error ? e.message : e}`)
    }
  }

  return (
    <>
      <h1>設定</h1>
      <h2>備份與匯出</h2>
      <p className="lead">
        資料只存在這支手機，<strong>從主畫面移除 App 或換手機就會消失</strong>。
      </p>
      <div className="group">
        <section className="block">
          <h3>備份</h3>
          <p className="muted">上次備份：{formatTime(meta?.lastBackupAt)}</p>
          <div className="split">
            <button className="primary" disabled={!current} onClick={backup}>
              立即備份
            </button>
            <FilePicker
              onPick={(file) => {
                setIncoming(undefined)
                void attempt(async () => {
                  setIncoming(parseBackup(await file.text()))
                })
              }}
            >
              從備份檔還原
            </FilePicker>
          </div>
          <p role="status">{message}</p>
          {incoming && current && (
            <div className="restore">
            <p>還原會完全取代目前的資料，無法復原。</p>
            <table>
              <thead>
                <tr>
                  <th />
                  <th>目前</th>
                  <th>備份檔</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th>備份日期</th>
                  <td>{formatTime(meta?.lastBackupAt)}</td>
                  <td>{formatTime(incoming.exportedAt)}</td>
                </tr>
                <tr>
                  <th>自己的和改過的句子</th>
                  <td>{current.cards.length}</td>
                  <td>{incoming.cards.length}</td>
                </tr>
                <tr>
                  <th>練過的句子</th>
                  <td>{current.progress.length}</td>
                  <td>{incoming.progress.length}</td>
                </tr>
                <tr>
                  <th>待整理</th>
                  <td>{current.captures.length}</td>
                  <td>{incoming.captures.length}</td>
                </tr>
              </tbody>
            </table>
            <div className="row">
              <button
                className="primary"
                onClick={() =>
                  attempt(async () => {
                    await restoreBackup(incoming)
                    setIncoming(undefined)
                    showToast('已還原')
                  })
                }
              >
                用備份檔取代
              </button>
              <button onClick={() => setIncoming(undefined)}>取消</button>
            </div>
            </div>
          )}
        </section>
        {isInstalled() && (
          <section className="block with-button">
            <div>
              <h3>持久儲存</h3>
              <p className="muted">
                {storage.persisted ? '已允許，系統不會自動清掉資料。' : '未允許，手機空間不足時可能清掉資料。'}
              </p>
            </div>
            {!storage.persisted && <button onClick={storage.request}>申請</button>}
          </section>
        )}
        <section className="block with-button">
          <div>
            <h3>匯出 Anki CSV</h3>
            <p className="muted">給 Anki 用，不能用來還原。</p>
          </div>
          <button disabled={!deck} onClick={exportCsv}>
            匯出
          </button>
        </section>
      </div>

      <h2>題庫</h2>
      <div className="group">
        <button className="cell" aria-haspopup="dialog" onClick={() => setPickingTopics(true)}>
          <span>內建主題</span>
          <span className="value">{TOPICS.length - hiddenTags.length} 個開啟</span>
          <Icon name="next" />
        </button>
      </div>
      {pickingTopics && (
        <Sheet title="內建主題" onClose={() => setPickingTopics(false)}>
          {() => (
            <div className="stack">
              <TopicSwitches hidden={hiddenTags} onChange={(tags) => updateMeta({ hiddenTags: tags })} />
              <p className="muted">
                關掉的主題不會出現在練習、句子和 Anki 匯出，練習進度會保留。自己新增的句子不受影響。
              </p>
            </div>
          )}
        </Sheet>
      )}

      <VoiceSettings />

      <h2>重設</h2>
      <div className="group">
        <ConfirmButton
          className="cell"
          title="恢復內建句子？"
          detail={`所有主題都會打開，內建的 ${sentences.length} 句全部回來。${edited ? `你改過的 ${edited} 句會改回原文，無法復原。` : ''}練習進度和自己新增的句子都會保留。`}
          action={`恢復 ${sentences.length} 句`}
          onConfirm={async () => {
            try {
              await restoreBuiltin()
              showToast(`已恢復內建 ${sentences.length} 句`)
            } catch (e) {
              showToast(`恢復失敗：${e instanceof Error ? e.message : e}`)
            }
          }}
        >
          <span>恢復內建句子</span>
          <span className="value">{edited ? `改過 ${edited} 句` : ''}</span>
          <Icon name="next" />
        </ConfirmButton>
        <ConfirmButton
          className="cell danger"
          title="清空全部資料？"
          detail="自己新增和改過的句子、練習紀錄、待整理的內容和設定都會刪除，無法復原。"
          action="全部清空"
          extra={
            <>
              <p className="muted">上次備份：{formatTime(meta?.lastBackupAt)}</p>
              <button type="button" className="wide" disabled={!current} onClick={backup}>
                先備份
              </button>
              {message && <p role="status">{message}</p>}
            </>
          }
          onConfirm={async () => {
            try {
              await clearAll()
              forgetVoice()
              showToast('已清空')
              onCleared()
            } catch (e) {
              showToast(`清空失敗：${e instanceof Error ? e.message : e}`)
            }
          }}
        >
          <span>清空全部資料</span>
          <Icon name="next" />
        </ConfirmButton>
      </div>

      <Version />
    </>
  )
}

const TAPS_TO_OPEN = 5
const TAP_GAP_MS = 1000

/** 連點 5 次打開實機測試頁。主畫面 App 沒有網址列，所以需要一個一般使用者不會碰到的入口。 */
function Version() {
  const taps = useRef({ count: 0, last: 0 })
  const tap = () => {
    const now = Date.now()
    const count = now - taps.current.last < TAP_GAP_MS ? taps.current.count + 1 : 1
    taps.current = { count, last: now }
    if (count === TAPS_TO_OPEN) location.hash = '#device-check'
  }
  return (
    <p className="muted version" onClick={tap}>
      版本 {__APP_VERSION__}
    </p>
  )
}

function VoiceSettings() {
  const voices = useVoices()
  const [selected, setSelected] = useState<string>()
  const voice = pickVoice(voices, selected)
  const speaker = useSpeaker(voice)

  return (
    <>
      <h2>朗讀</h2>
      <div className="group">
      <Select
        label="朗讀語音"
        cell
        value={voice?.voiceURI ?? ''}
        options={voices.length ? voices.map((v) => [v.voiceURI, `${v.name}（${v.lang}）`] as const) : [['', '系統預設']]}
        onChange={(uri) => {
          saveVoice(uri)
          setSelected(uri)
        }}
      />
      <div className="cell">
        <span>試聽</span>
        <SpeechControls speaker={speaker} text="Sorry, I missed that last part. Could you say it again?" />
      </div>
      </div>
    </>
  )
}
