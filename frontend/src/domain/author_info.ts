import type { EntryRow } from '@/data/types'

export const MODULE = 'author_info'
export const ENTITY = '作者信息'
export const NAME = '作者信息'
export const OPERATION_TERM = "录入信息"
export const FIELDS = ["作者姓名", "身份证号", "任职单位", "出版标识", "责任编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["作者姓名", "身份证号", "任职单位"]
export const STATUS_ORDER = ["待录入", "已录入", "已核实", "已归档"]
export const ACTION_RULES: Record<string, string> = {"录入信息": "已录入", "核实身份": "已核实", "归档信息": "已归档"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function validateCrossModule(values: Record<string, string>, allRows: Record<string, EntryRow[]>): string[] {
  const warnings: string[] = []
  const pubs = allRows['pub_register'] ?? []
  const name = values['作者姓名']
  if (name && pubs.length > 0) {
    const matched = pubs.some(p => String(p['作者'] ?? '').includes(name))
    if (!matched) warnings.push(`作者「${name}」未出现在任何出版物登记中`)
  }
  return warnings
}

export function aggregations(rows: EntryRow[]): Record<string, number> {
  return {
    totalAuthors: rows.length,
    recordedAuthors: rows.filter(r => r.status === '已录入').length,
    verifiedAuthors: rows.filter(r => r.status === '已核实').length,
    archivedAuthors: rows.filter(r => r.status === '已归档').length,
  }
}

export function detectAnomalies(rows: EntryRow[], allModules?: Record<string, EntryRow[]>): EntryRow[] {
  const anomalies: EntryRow[] = []
  for (const row of rows) {
    if (!row['作者姓名']) anomalies.push(row)
    const idCard = String(row['身份证号'] ?? '')
    if (idCard && idCard.length !== 18) anomalies.push(row)
  }
  return anomalies
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function domainSnapshot(rows: EntryRow[]) {
  const units = new Set(rows.map(r => r['任职单位'])).size
  return {
    module: MODULE,
    entity: ENTITY,
    artifact: `${ENTITY}状态记录`,
    count: rows.length,
    abnormal: rows.filter((r) => r.abnormal).length,
    byStatus: Object.fromEntries(
      STATUS_ORDER.map((s) => [s, rows.filter((r) => r.status === s).length]),
    ),
    uniqueUnits: units,
    verifyRate: rows.length ? `${((rows.filter(r => r.status === '已核实' || r.status === '已归档').length / rows.length) * 100).toFixed(0)}%` : '0%',
  }
}