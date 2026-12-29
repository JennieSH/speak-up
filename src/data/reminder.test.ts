import { expect, test } from 'vitest'
import { shouldRemindBackup } from './reminder'

const DAY = 86_400_000
const NOW = 1000 * DAY
const ago = (days: number) => NOW - days * DAY

test('超過 30 天沒備份才提醒，沒備份過從第一筆資料算起', () => {
  expect(shouldRemindBackup({ lastBackupAt: ago(30) }, ago(90), NOW)).toBe(false)
  expect(shouldRemindBackup({ lastBackupAt: ago(31) }, ago(90), NOW)).toBe(true)
  expect(shouldRemindBackup({}, ago(30), NOW)).toBe(false)
  expect(shouldRemindBackup({}, ago(31), NOW)).toBe(true)
  expect(shouldRemindBackup({}, Infinity, NOW)).toBe(false)
})

test('關閉後 14 天內不出現，之後還沒備份再出現，備份過就重新計算', () => {
  expect(shouldRemindBackup({ lastBackupAt: ago(60), backupReminderClosedAt: ago(14) }, ago(90), NOW)).toBe(false)
  expect(shouldRemindBackup({ lastBackupAt: ago(60), backupReminderClosedAt: ago(15) }, ago(90), NOW)).toBe(true)
  expect(shouldRemindBackup({ lastBackupAt: ago(10), backupReminderClosedAt: ago(15) }, ago(90), NOW)).toBe(false)
})
