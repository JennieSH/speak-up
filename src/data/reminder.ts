import type { Meta } from './db'

const DAY = 86_400_000
/** 超過這麼久沒備份就提醒 */
const REMIND_AFTER = 30 * DAY
/** 關閉提醒後，隔這麼久還沒備份再出現 */
const SNOOZE = 14 * DAY

/** 沒備份過就從第一筆資料算起。還沒有資料時傳入 Infinity，不會提醒。 */
export function shouldRemindBackup(meta: Meta, firstActivity: number, now: number): boolean {
  if (!Number.isFinite(firstActivity)) return false
  if (now - (meta.lastBackupAt ?? firstActivity) <= REMIND_AFTER) return false
  return now - (meta.backupReminderClosedAt ?? -Infinity) > SNOOZE
}
