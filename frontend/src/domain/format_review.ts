import type { EntryRow } from '@/data/types'

export const MODULE = 'format_review'
export const ENTITY = '格式检查'
export const NAME = '格式检查'
export const OPERATION_TERM = "登记检查"
export const FIELDS = ["检查项目", "检查结论", "检查日期", "出版标识", "责任编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["检查项目", "检查结论", "检查日期"]
export const STATUS_ORDER = ["待检查", "已检查", "已通过", "已退回"]
export const ACTION_RULES: Record<string, string> = {"登记检查": "已检查", "签发通过": "已通过", "退回重排": "待检查"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function validateCrossModule(values: Record<string, string>, allRows: Record<string, EntryRow[]>): string[] {
  const warnings: string[] = []
  const pubs = allRows['pub_register'] ?? []
  const pid = values['出版标识']
  if (pid && pubs.length > 0) {
    const reg = pubs.find(p => p['出版标识'] === pid)
    if (!reg) warnings.push(`出版标识「${pid}」未登记，无法执行格式检查`)
    if (reg && reg.status === '已退回') warnings.push(`出版物「${pid}」已被退回，请重新登记后再检查`)
  }
  return warnings
}

export function aggregations(rows: EntryRow[]): Record<string, number> {
  return {
    totalChecks: rows.length,
    checked: rows.filter(r => r.status === '已检查').length,
    approved: rows.filter(r => r.status === '已通过').length,
    returned: rows.filter(r => r.status === '已退回').length,
  }
}

export function detectAnomalies(rows: EntryRow[], allModules?: Record<string, EntryRow[]>): EntryRow[] {
  const anomalies: EntryRow[] = []
  for (const row of rows) {
    if (!row['检查项目']) anomalies.push(row)
    if (!row['检查结论']) anomalies.push(row)
  }
  return anomalies
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function domainSnapshot(rows: EntryRow[]) {
  const items = [...new Set(rows.map(r => r['检查项目']))].filter(Boolean)
  return {
    module: MODULE,
    entity: ENTITY,
    artifact: `${ENTITY}状态记录`,
    count: rows.length,
    abnormal: rows.filter((r) => r.abnormal).length,
    byStatus: Object.fromEntries(
      STATUS_ORDER.map((s) => [s, rows.filter((r) => r.status === s).length]),
    ),
    checkItems: items.length,
    passRate: rows.length ? `${((rows.filter(r => r.status === '已通过').length / rows.length) * 100).toFixed(0)}%` : '0%',
  }
}