import { useEffect, useState } from 'react'
import { useRecorder, type Take } from '../speech/useRecorder'
import { pickVoice, useSpeaker, useVoices } from '../speech/useSpeech'
import { SpeechControls } from '../ui/SpeechControls'
import { usePersistentStorage } from '../ui/usePersistentStorage'
import { checkDb } from './checkDb'

const SAMPLE = 'Sorry, I missed that last part. Could you say it again?'

const CHECKS = [
  '從主畫面開啟，下方顯示「主畫面 App」',
  '朗讀：慢速明顯比正常慢',
  '朗讀：可以暫停、繼續、停止',
  '錄音：錄完播放，連續三次都聽得到',
  '錄音後再朗讀，音量正常',
  '儲存：完全關閉 App 再開，筆數還在',
  '備份：能存到「檔案」的 iCloud 雲碟',
  '還原：清空後能從備份檔讀回筆數',
  '離線：開飛航模式並重開 App，仍能開啟和朗讀',
  '重裝：移除圖示、重新加入後，能從備份檔還原',
]

const errorText = (e: unknown) => (e instanceof Error ? `${e.name}: ${e.message}` : String(e))

const isStandalone = () =>
  matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true

const describeTake = (t: Take, i: number) =>
  `第 ${i + 1} 次：錄了 ${t.recordedSeconds.toFixed(1)} 秒，檔案 ${t.fileSeconds?.toFixed(1) ?? '無法讀取'} 秒，` +
  `音量 ${t.peak?.toFixed(3) ?? '無法讀取'}，${Math.round(t.kb)} KB${t.micMuted ? '，麥克風被靜音' : ''}`

function Speech({ voices }: { voices: SpeechSynthesisVoice[] }) {
  const speaker = useSpeaker(pickVoice(voices))
  return (
    <section>
      <h2>朗讀</h2>
      <p lang="en">{SAMPLE}</p>
      <p>
        語音：{pickVoice(voices)?.name ?? '系統預設'}（共 {voices.length} 個，可在設定更換）
      </p>
      <SpeechControls speaker={speaker} text={SAMPLE} />
    </section>
  )
}

function Recorder({ recorder }: { recorder: ReturnType<typeof useRecorder> }) {
  const recording = recorder.state === 'recording'
  return (
    <section>
      <h2>錄音</h2>
      <button
        disabled={recorder.state === 'starting'}
        onClick={() => (recording ? recorder.stop() : recorder.start())}
      >
        {recording ? '停止' : '開始錄音'}
      </button>
      {recorder.error && <p role="alert">{recorder.error}</p>}
      {recorder.url && !recording && <audio controls src={recorder.url} />}
      {recorder.takes.map((take, i) => (
        <p className="muted" key={i}>
          {describeTake(take, i)}
        </p>
      ))}
    </section>
  )
}

function Storage() {
  const [count, setCount] = useState<number>()
  const { persisted, request } = usePersistentStorage()
  const [status, setStatus] = useState('')

  const run = async (action?: () => Promise<unknown>, done = '') => {
    try {
      await action?.()
      setCount(await checkDb.entries.count())
      setStatus(done)
    } catch (e) {
      setStatus(e instanceof DOMException && e.name === 'AbortError' ? '已取消' : `失敗：${errorText(e)}`)
    }
  }

  useEffect(() => {
    void run()
  }, [])

  const backup = () =>
    run(async () => {
      const entries = await checkDb.entries.toArray()
      // 分享選單不一定接受 .json，所以用 .txt
      const file = new File([JSON.stringify({ kind: 'speak-up-device-check', entries })], 'speak-up-backup-test.txt', {
        type: 'text/plain',
      })
      if (!navigator.canShare?.({ files: [file] })) throw new Error('這個瀏覽器不能分享檔案')
      await navigator.share({ files: [file] })
    }, '已送出分享')

  const restore = (file: File) =>
    run(async () => {
      const data = JSON.parse(await file.text())
      if (data?.kind !== 'speak-up-device-check' || !Array.isArray(data.entries)) {
        throw new Error('不是測試頁的備份檔')
      }
      await checkDb.transaction('rw', checkDb.entries, async () => {
        await checkDb.entries.clear()
        await checkDb.entries.bulkAdd(data.entries)
      })
    }, '已還原')

  return (
    <section>
      <h2>儲存與備份</h2>
      <ol>
        <li>按「新增一筆」三次，筆數變成 3。</li>
        <li>按「備份」，把檔案存起來。</li>
        <li>按「清空」，筆數變成 0。</li>
        <li>從下方選剛才的檔案，筆數回到 3 就成功。</li>
      </ol>
      <p>
        目前 <strong>{count ?? '…'}</strong> 筆，持久儲存：{persisted ? '已允許' : '未允許'}
      </p>
      <div className="row">
        <button onClick={() => run(() => checkDb.entries.add({ createdAt: new Date().toISOString() }), '已新增')}>
          新增一筆
        </button>
        <button onClick={() => run(() => checkDb.entries.clear(), '已清空')}>清空</button>
        <button onClick={() => run(request, '已申請')}>申請持久儲存</button>
        <button onClick={backup}>備份</button>
      </div>
      <label>
        從備份檔還原
        <input
          type="file"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void restore(file)
          }}
        />
      </label>
      <p role="status">{status}</p>
    </section>
  )
}

export function DeviceCheck() {
  const voices = useVoices()
  const recorder = useRecorder()
  const storage = usePersistentStorage()
  const [passed, setPassed] = useState<string[]>([])
  const [offlineReady, setOfflineReady] = useState(false)
  const [copyStatus, setCopyStatus] = useState('')

  useEffect(() => {
    void navigator.serviceWorker?.ready.then(() => setOfflineReady(true))
  }, [])

  const environment = [
    `開啟方式：${isStandalone() ? '主畫面 App' : '瀏覽器'}`,
    `離線檔案：${offlineReady ? '已準備好' : '尚未準備好'}`,
    `系統：${navigator.userAgent}`,
  ]

  const copy = async () => {
    const lines = [
      ...environment,
      `語音：${voices.map((v) => `${v.name} ${v.lang}`).join(', ') || '無'}`,
      `錄音：${recorder.takes.map(describeTake).join('；') || '沒有錄'}`,
      `持久儲存：${storage.persisted ? '已允許' : '未允許'}`,
      ...CHECKS.map((c) => `${passed.includes(c) ? '[x]' : '[ ]'} ${c}`),
    ]
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopyStatus('已複製')
    } catch (e) {
      setCopyStatus(`失敗：${errorText(e)}`)
    }
  }

  return (
    <main>
      <h1>speak-up 實機測試</h1>
      <p>
        <a href="#">回到 App</a>。這裡的資料和正式資料分開，可以放心清空。
      </p>
      <section>
        <h2>環境</h2>
        {environment.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </section>
      <Speech voices={voices} />
      <Recorder recorder={recorder} />
      <Storage />
      <section>
        <h2>檢查清單</h2>
        <p>重開 App 後勾選會清空，建議最後再一次勾完。</p>
        {CHECKS.map((c) => (
          <label className="check" key={c}>
            <input
              type="checkbox"
              checked={passed.includes(c)}
              onChange={(e) => setPassed((p) => (e.target.checked ? [...p, c] : p.filter((x) => x !== c)))}
            />
            {c}
          </label>
        ))}
        <button onClick={copy}>複製結果</button>
        <p role="status">{copyStatus}</p>
      </section>
    </main>
  )
}
