import type { EntryRow } from '@/data/types'

export const MODULE = 'periodical_log'
export const ENTITY = '期刊管理'
export const NAME = '期刊管理'
export const OPERATION_TERM = "登记期刊"
export const FIELDS = ["刊名", "刊期", "发行范围", "出版标识", "责任编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["刊名", "刊期", "发行范围"]
export const STATUS_ORDER = ["待登记", "已登记", "已发行", "已暂停"]
export const ACTION_RULES: Record<string, string> = {"登记期刊": "已登记", "发行当期": "已登记", "暂停发行": "已暂停"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function validateCrossModule(values: Record<string, string>, allRows: Record<string, EntryRow[]>): string[] {
  const warnings: string[] = []
  const pubs = allRows['pub_register'] ?? []
  const pid = values['出版标识']
  if (pid && pubs.length > 0) {
    const exists = pubs.some(p => p['出版标识'] === pid)
    if (!exists) warnings.push(`出版标识「${pid}」未登记，期刊缺少对应出版物记录`)
  }
  return warnings
}

export function aggregations(rows: EntryRow[]): Record<string, number> {
  return {
    totalPeriodicals: rows.length,
    registeredPeriodicals: rows.filter(r => r.status === '已登记').length,
    issuedPeriodicals: rows.filter(r => r.status === '已发行').length,
    suspendedPeriodicals: rows.filter(r => r.status === '已暂停').length,
  }
}

export function detectAnomalies(rows: EntryRow[], allModules?: Record<string, EntryRow[]>): EntryRow[] {
  const anomalies: EntryRow[] = []
  for (const row of rows) {
    if (!row['刊名']) anomalies.push(row)
    if (!row['刊期']) anomalies.push(row)
  }
  return anomalies
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function domainSnapshot(rows: EntryRow[]) {
  const names = new Set(rows.map(r => r['刊名'])).size
  return {
    module: MODULE,
    entity: ENTITY,
    artifact: `${ENTITY}状态记录`,
    count: rows.length,
    abnormal: rows.filter((r) => r.abnormal).length,
    byStatus: Object.fromEntries(
      STATUS_ORDER.map((s) => [s, rows.filter((r) => r.status === s).length]),
    ),
    uniqueJournals: names,
    activeRate: rows.length ? ((rows.filter(r => r.status !== '已暂停').length / rows.length) * 100).toFixed(0) + '%' : '0%',
  }
}