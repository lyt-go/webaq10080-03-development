import type { EntryRow } from '@/data/types'

export const MODULE = 'print_sample'
export const ENTITY = '样书送检'
export const NAME = '样书送检'
export const OPERATION_TERM = "登记送检"
export const FIELDS = ["样书编号", "送检日期", "检测结论", "出版标识", "责任编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["样书编号", "送检日期", "检测结论"]
export const STATUS_ORDER = ["待送检", "已送检", "已通过", "已退回"]
export const ACTION_RULES: Record<string, string> = {"登记送检": "已送检", "签发准印": "已通过", "退回重印": "待送检"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function validateCrossModule(values: Record<string, string>, allRows: Record<string, EntryRow[]>): string[] {
  const warnings: string[] = []
  const pubs = allRows['pub_register'] ?? []
  const pid = values['出版标识']
  if (pid && pubs.length > 0) {
    const reg = pubs.find(p => p['出版标识'] === pid)
    if (!reg) warnings.push(`出版标识「${pid}」未登记`)
    if (reg && reg.status === '待登记') warnings.push(`出版物「${pid}」尚未完成登记，无法送检样书`)
  }
  return warnings
}

export function aggregations(rows: EntryRow[]): Record<string, number> {
  return {
    totalSamples: rows.length,
    submittedSamples: rows.filter(r => r.status === '已送检').length,
    approvedSamples: rows.filter(r => r.status === '已通过').length,
    returnedSamples: rows.filter(r => r.status === '已退回').length,
  }
}

export function detectAnomalies(rows: EntryRow[], allModules?: Record<string, EntryRow[]>): EntryRow[] {
  const anomalies: EntryRow[] = []
  const pubs = allModules?.['pub_register'] ?? []
  const pubIds = new Set(pubs.map(p => p['出版标识']))
  for (const row of rows) {
    if (!row['样书编号']) anomalies.push(row)
    const pid = String(row['出版标识'] ?? '')
    if (pubs.length > 0 && pid && !pubIds.has(pid)) anomalies.push(row)
  }
  return anomalies
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function domainSnapshot(rows: EntryRow[]) {
  return {
    module: MODULE,
    entity: ENTITY,
    artifact: `${ENTITY}状态记录`,
    count: rows.length,
    abnormal: rows.filter((r) => r.abnormal).length,
    byStatus: Object.fromEntries(
      STATUS_ORDER.map((s) => [s, rows.filter((r) => r.status === s).length]),
    ),
    passRate: rows.length ? ((rows.filter(r => r.status === '已通过').length / rows.length) * 100).toFixed(0) + '%' : '0%',
  }
}