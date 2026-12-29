# 開發說明

給要修改或維護這個 App 的人看。使用方式見 [README](../README.zh-TW.md)。

使用 Vite、React、TypeScript，排程用 `ts-fsrs`，資料存在瀏覽器的 IndexedDB（Dexie）。沒有後端。

## 開始開發

需要 Node.js 22 以上。

```bash
npm install
npm run dev        # 開發，改了會自動更新
npm test           # 自動測試
npm run build      # 檢查型別並打包到 dist/
npm run preview    # 在本機看打包後的結果，離線功能要用這個測
```

## 程式結構

| 位置 | 內容 |
|---|---|
| `src/content/` | 內建句子 |
| `src/practice/` | 每日佇列、複習排程、練習畫面 |
| `src/capture/` | 「剛剛那句」、給 AI 的 prompt、回覆拆解 |
| `src/data/` | IndexedDB、備份還原、合併內建句子與個人修改 |
| `src/speech/` | 朗讀和錄音 |
| `src/device-check/` | 實機測試頁（設定 → 實機測試） |

## 練習規則

自評標準和使用方式見 [README](../README.zh-TW.md)，這裡只記程式的行為：

- 每天 5 句新的、最多 30 張複習，凌晨 4 點換日。複習達到上限那天不出新句子。
- 複習間隔由 FSRS 計算，最長 30 天。
- 新句子的順序：自己記下的優先，其餘由各情境輪流。
- 「說不出來」的句子隔 4 張再出現；如果沒有其他卡片了，就直接再出現。
- 每張卡每天只有第一次自評會影響排程。

要調整數字，改 `src/practice/schedule.ts` 最上面的常數。

## 修改內建句子

改 `src/content/sentences.ts`，再執行 `npm test` 和 `npm run build` 檢查格式。

- 這個檔案是公開的，**不要放個人資訊**。
- `id` 對應手機上的練習紀錄。發布後不要改，也不要重複使用；新句子接著往下編號。
- 在手機上改過的句子以手機為準，更新 App 不會覆蓋。

## 備份檔

- 還原會完整覆蓋資料庫，寫入中途失敗會整個取消。
- 備份檔含個人句子，不要放進 repo。`.gitignore` 已排除 `speak-up-backup-*`。
- 改了資料格式時，要一起更新 `src/data/backup.ts` 的檢查和版本。

## 部署

推到 `main` 後，GitHub Actions 會測試、打包並部署到 GitHub Pages。

第一次要先到 repo 的 Settings → Pages，把 Source 設成「GitHub Actions」。

部署後打開 App，首頁出現「有新版本」時按「更新」。

## iPhone 的限制

改程式前先知道這些，才不會改壞：

- 朗讀的語速設定幾乎沒效果，所以「慢速」是分段停頓。
- 播放過聲音後，要先停止播放並切換 `audioSession`，才能再錄音。
- 麥克風開著時播放音量會變小，所以錄完要先關麥克風。
- 開靜音模式時，朗讀不會有聲音。
- 分享選單不一定接受 `.json`，所以備份檔用 `.txt`。
- 網頁的語音辨識不穩定，所以沒有自動比對發音。

## 實機檢查清單

改了語音、離線或備份後，在 iPhone 的主畫面 App 上確認：

- [ ] 朗讀、慢速、暫停、停止都正常（iPhone 開靜音模式時不會有聲音）
- [ ] 連續錄音三次都能播放，之後朗讀音量正常
- [ ] 錄音中直接按「看答案」，會停止錄音並朗讀
- [ ] 打字時鍵盤不會擋住欄位和按鈕
- [ ] 飛航模式下重開 App，仍能練習和朗讀
- [ ] 備份能存到 iCloud 雲碟
- [ ] 移除 App、重新加入主畫面後，能從備份檔還原
