import Dexie, { type EntityTable } from 'dexie'

type Entry = { id: number; createdAt: string }

// 測試頁專用的資料庫，和正式資料分開
export const checkDb = new Dexie('speak-up-device-check') as Dexie & {
  entries: EntityTable<Entry, 'id'>
}
checkDb.version(1).stores({ entries: '++id' })
