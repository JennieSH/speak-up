import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import { sentences, type Tag } from '../content/sentences'
import { clearAll, countEdited, createCard, deleteCard, moveTag, rateCard, restoreBuiltin, resetCard, saveCard } from './actions'
import { createBackup, parseBackup, restoreBackup, toAnkiCsv } from './backup'
import { db, getMeta, updateMeta } from './db'
import { mergeDeck } from './deck'

const { id: _, ...content } = sentences[0]!
const DAY = 86_400_000

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()))
})

async function seed() {
  await createCard({ ...content, answer: 'Mine "quoted"' })
  await saveCard('repair-001', { ...content, answer: 'Edited' })
  await rateCard('repair-001', 'good')
  await rateCard('repair-002', 'again')
  await db.captures.add({ meaning: '想借吹風機', said: '', context: '', createdAt: 1 })
}

test('備份成文字，清空後還原，資料完全相同', async () => {
  await seed()
  const before = await createBackup(123)
  const file = JSON.stringify(before)
  await Promise.all(db.tables.map((t) => t.clear()))
  await restoreBackup(parseBackup(file))
  expect(await createBackup(123)).toEqual(before)
  expect(before.cards).toHaveLength(2)
  expect((await getMeta()).lastBackupAt).toBe(123)
})

test('還原會完整覆蓋現有資料，之後還能繼續練', async () => {
  await rateCard('repair-001', 'good')
  const backup = await createBackup()
  await seed()
  await restoreBackup(backup)
  expect(await db.cards.count()).toBe(0)
  expect(await db.reviews.count()).toBe(1)
  await rateCard('repair-003', 'good')
  expect(await db.reviews.count()).toBe(2)
})

test('壞掉的檔案會被擋下，不動到現有資料', async () => {
  await seed()
  const good = await createBackup()
  const bad = [
    'hello',
    'null',
    '{}',
    JSON.stringify(good).slice(0, -20),
    JSON.stringify({ ...good, app: 'other-app' }),
    JSON.stringify({ ...good, reviews: undefined }),
    JSON.stringify({ ...good, progress: [{ ...good.progress[0], due: '明天' }] }),
    JSON.stringify({ ...good, cards: [{ ...good.cards[0], tag: 'nope' }] }),
  ]
  for (const source of bad) expect(() => parseBackup(source)).toThrow()
})

test('寫入中途失敗會保留原本的資料', async () => {
  await seed()
  const before = await createBackup(1)
  const duplicated = { ...before, captures: [before.captures[0]!, before.captures[0]!] }
  await expect(restoreBackup(duplicated)).rejects.toThrow()
  expect(await createBackup(1)).toEqual(before)
})

test('同一天重複自評只影響一次排程，但都留紀錄', async () => {
  const now = Date.now()
  await rateCard('repair-001', 'again', now)
  const first = await db.progress.get('repair-001')
  await rateCard('repair-001', 'good', now + 1000)
  expect(await db.progress.get('repair-001')).toEqual(first)
  expect(await db.reviews.count()).toBe(2)
  await rateCard('repair-001', 'good', now + DAY)
  expect((await db.progress.get('repair-001'))!.reps).toBe(2)
})

test('改回內建內容保留練習紀錄，刪除自己的句子則一起刪', async () => {
  await seed()
  await resetCard('repair-001')
  expect(await db.progress.get('repair-001')).toBeDefined()
  const mine = (await db.cards.toArray())[0]!
  await rateCard(mine.id, 'good')
  await deleteCard(mine.id)
  expect(await db.cards.count()).toBe(0)
  expect(await db.progress.get(mine.id)).toBeUndefined()
})

test('存成句子時，待整理的那筆一起移除', async () => {
  await seed()
  const capture = (await db.captures.toArray())[0]!
  await createCard(content, capture.id)
  expect(await db.captures.count()).toBe(0)
})

test('Anki CSV 會跳脫引號和 HTML', () => {
  const deck = mergeDeck([{ ...sentences[0]!, answer: 'Say "a < b"', alternatives: [], note: '' }], [])
  expect(toAnkiCsv(deck).split('\n').at(-1)).toContain('"<b>Say ""a &lt; b""</b>","speak-up::repair"')
})

test('題庫開關跟著備份還原，內容有誤會擋下', async () => {
  await updateMeta({ hiddenTags: ['housing'] })
  const backup = await createBackup()
  await updateMeta({ hiddenTags: [] })
  await restoreBackup(parseBackup(JSON.stringify(backup)))
  expect((await getMeta()).hiddenTags).toEqual(['housing'])

  for (const hiddenTags of [undefined, ['nope']]) {
    expect(() => parseBackup(JSON.stringify({ ...backup, hiddenTags }))).toThrow('hiddenTags')
  }
})

test('版本不同的備份檔會擋下，並說明是太舊還是要更新 App', async () => {
  const backup = await createBackup()
  expect(() => parseBackup(JSON.stringify({ ...backup, version: 1 }))).toThrow('舊版的備份檔')
  expect(() => parseBackup(JSON.stringify({ ...backup, version: 3 }))).toThrow('請先更新 App')
})

test('恢復內建句子會打開所有主題、移除修改，其他資料都不動', async () => {
  await seed()
  await updateMeta({ hiddenTags: ['housing'] })
  const before = await createBackup(1)
  expect(await countEdited()).toBe(1)
  await restoreBuiltin()
  expect(await countEdited()).toBe(0)
  const after = await createBackup(1)
  expect(after).toEqual({ ...before, hiddenTags: [], cards: before.cards.filter((c) => c.id !== 'repair-001') })
  expect(after.cards).toHaveLength(1)
})

test('清空後什麼都不剩，備份檔還能還原回來', async () => {
  await seed()
  const backup = await createBackup(1)
  await clearAll()
  expect(await Promise.all(db.tables.map((table) => table.count()))).toEqual(db.tables.map(() => 0))
  await restoreBackup(backup)
  expect(await createBackup(1)).toEqual(backup)
})

test('自訂分類可以備份還原，匯出 Anki 時名稱不會拆成多個標籤', async () => {
  await createCard({ ...content, tag: 'my:工作 面試' })
  const backup = await createBackup(1)
  await restoreBackup(parseBackup(JSON.stringify(backup)))
  expect(await createBackup(1)).toEqual(backup)
  expect(toAnkiCsv(mergeDeck([], backup.cards))).toContain('"speak-up::工作_面試"')
  const bad = { ...backup, cards: [{ ...backup.cards[0], tag: 'my:' }] }
  expect(() => parseBackup(JSON.stringify(bad))).toThrow('cards')
})

test('改名保留開關、進度和其他欄位，合併以目標為準，刪除移到「其他」', async () => {
  await createCard({ ...content, tag: 'my:面試' })
  await saveCard('repair-001', { ...content, tag: 'my:面試' })
  await rateCard('repair-001', 'good')
  await updateMeta({ hiddenTags: ['housing', 'my:面試'] })
  const before = await createBackup(1)

  await moveTag('my:面試', 'my:工作')
  const renamed = await createBackup(1)
  expect(renamed.cards).toEqual(before.cards.map((c) => ({ ...c, tag: 'my:工作' })))
  expect(renamed.hiddenTags).toEqual(['housing', 'my:工作'])
  expect(renamed.progress).toEqual(before.progress)

  await createCard({ ...content, tag: 'my:同事' })
  await moveTag('my:工作', 'my:同事')
  expect((await getMeta()).hiddenTags).toEqual(['housing'])
  expect((await db.cards.toArray()).every((c) => c.tag === 'my:同事')).toBe(true)

  await moveTag('my:同事', 'other')
  expect((await db.cards.toArray()).map((c) => c.tag)).toEqual(['other', 'other', 'other'])
})

test('存進關掉的自訂分類會自動打開，恢復內建句子不影響自訂分類的開關', async () => {
  await updateMeta({ hiddenTags: ['housing', 'my:面試', 'my:同事'] })
  await createCard({ ...content, tag: 'my:面試' })
  expect((await getMeta()).hiddenTags).toEqual(['housing', 'my:同事'])
  await restoreBuiltin()
  expect((await getMeta()).hiddenTags).toEqual(['my:同事'])
})

test('「其他」關掉後，有句子存進或移進來會自動打開，恢復內建句子不影響它的開關', async () => {
  const hiddenTags: Tag[] = ['housing', 'other']
  await updateMeta({ hiddenTags })
  await createCard({ ...content, tag: 'other' })
  expect((await getMeta()).hiddenTags).toEqual(['housing'])

  await createCard({ ...content, tag: 'my:面試' })
  await updateMeta({ hiddenTags })
  await moveTag('my:面試', 'other')
  expect((await getMeta()).hiddenTags).toEqual(['housing'])

  await updateMeta({ hiddenTags })
  await restoreBuiltin()
  expect((await getMeta()).hiddenTags).toEqual(['other'])
})
