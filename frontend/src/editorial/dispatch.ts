import { typeset } from './copy'
import type { Route } from './routes'
import { listRows } from '../data/local-store'
export type Sheet = Route & { key: string; row: number; ref: string; version: number; body: string; applied?: number }
const shelf = 'pub-filing-review-webaq10080:material:v1'
export function storeSheets(sheets: Sheet[]) { localStorage.setItem(shelf, JSON.stringify(sheets)) }
export function readSheets(): Sheet[] {
  const sheets: Sheet[] = JSON.parse(localStorage.getItem(shelf) || '[]')
  return sheets.map(sheet => ({ ...sheet, body: typeset(sheet.body).body }))
}
export function send(route: Route, row: number, source: string) {
  const record = listRows(route.source).find(r => r.id === row)
  if (!record) throw Error('请选择原始记录')
  const draft = typeset(source)
  if (!draft.text.trim()) throw Error('请填写材料正文')
  const sheets = readSheets()
  const version = sheets.filter(s => s.form === route.form && s.row === row).length + 1
  const ref = String(record['出版标识'] || `${route.source}-${row}`)
  const sheet = { ...route, key: crypto.randomUUID(), ref, row, version, body: draft.body }
  storeSheets([sheet, ...sheets])
  return sheet
}
export function recordUse(key: string, applied: number) {
  localStorage.setItem(shelf, JSON.stringify(readSheets().map(s => s.key === key ? {...s, applied} : s)))
}
