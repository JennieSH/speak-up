import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState } from 'react'
import { createBackup, parseBackup, restoreBackup, toAnkiCsv, type Backup } from '../data/backup'
import { getMeta, updateMeta } from '../data/db'
import { pickVoice, saveVoice, useSpeaker, useVoices } from '../speech/useSpeech'
import { shareFile } from './share'
import { SpeechControls } from './SpeechControls'
import { useDeck } from './useDeck'
import { usePersistentStorage } from './usePersistentStorage'

const formatTime = (time?: number) =>
  time ? new Date(time).toLocaleString('zh-TW', { dateStyle: 'medium', timeStyle: 'short' }) : '從來沒有'
const pad = (n: number) => String(n).padStart(2, '0')
const fileDate = (d = new Date()) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`

export function SettingsPage() {
  const deck = useDeck()
  const meta = useLiveQuery(getMeta)
  // 先準備好內容，按下按鈕時才能立刻開分享選單
  const current = useLiveQuery(() => createBackup())
  const [incoming, setIncoming] = useState<Backup>()
  const [message, setMessage] = useState('')
  const storage = usePersistentStorage()

  const attempt = async (action: () => Promise<string>) => {
    try {
      setMessage(await action())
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
      if (!(await shareFile(file))) return '已取消，沒有備份。'
      await updateMeta({ lastBackupAt: exportedAt })
      return '已送出。請到「檔案」確認有存到。'
    })

  const exportCsv = () =>
    attempt(async () => {
      const file = new File([toAnkiCsv(deck ?? [])], `speak-up-anki-${fileDate()}.csv`, { type: 'text/csv' })
      return (await shareFile(file)) ? '已匯出。' : '已取消。'
    })

  return (
    <>
      <h1>設定</h1>
      <section>
        <h2>備份</h2>
        <p>
          資料只存在這支手機。<strong>從主畫面移除 App 或換手機，資料就會消失</strong>，只能靠備份還原。
        </p>
        <p className="muted">上次備份：{formatTime(meta?.lastBackupAt)}</p>
        <button className="primary wide" disabled={!current} onClick={backup}>
          備份
        </button>
        <label>
          從備份檔還原
          <input
            type="file"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              setIncoming(undefined)
              if (file)
                void attempt(async () => {
                  setIncoming(parseBackup(await file.text()))
                  return ''
                })
            }}
          />
        </label>
        {incoming && current && (
          <div className="notice">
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
                    return '已還原。'
                  })
                }
              >
                用備份檔取代
              </button>
              <button onClick={() => setIncoming(undefined)}>取消</button>
            </div>
          </div>
        )}
        <p role="status">{message}</p>
        <p className="muted">持久儲存：{storage.persisted ? '已允許，系統不會自動清掉資料' : '未允許，手機空間不足時資料可能被清掉'}</p>
        {storage.persisted === false && <button onClick={storage.request}>申請持久儲存</button>}
      </section>

      <VoiceSettings />

      <section>
        <h2>其他</h2>
        <button disabled={!deck} onClick={exportCsv}>
          匯出 Anki CSV
        </button>
      </section>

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
    <section>
      <h2>朗讀語音</h2>
      <select
        aria-label="朗讀語音"
        value={voice?.voiceURI ?? ''}
        onChange={(e) => {
          saveVoice(e.target.value)
          setSelected(e.target.value)
        }}
      >
        {voices.length === 0 && <option value="">系統預設</option>}
        {voices.map((v) => (
          <option key={v.voiceURI} value={v.voiceURI}>
            {v.name}（{v.lang}）
          </option>
        ))}
      </select>
      <SpeechControls speaker={speaker} text="Sorry, I missed that last part. Could you say it again?" />
    </section>
  )
}
