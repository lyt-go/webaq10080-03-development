import type { EntryRow } from '@/data/types'

export const MODULE = 'foreign_rights'
export const ENTITY = '引进版权'
export const NAME = '引进版权'
export const OPERATION_TERM = "登记版权"
export const FIELDS = ["外方名称", "原版名称", "合同期限", "出版标识", "责任编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["外方名称", "原版名称", "合同期限"]
export const STATUS_ORDER = ["待登记", "已登记", "已审批", "已归档"]
export const ACTION_RULES: Record<string, string> = {"登记版权": "已登记", "提交审批": "已审批", "归档合同": "已归档"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function validateCrossModule(values: Record<string, string>, allRows: Record<string, EntryRow[]>): string[] {
  const warnings: string[] = []
  const copyright = allRows['copyright_check'] ?? []
  const pid = values['出版标识']
  if (pid && copyright.length > 0) {
    const hasVerify = copyright.some(c => c['出版标识'] === pid && c.status !== '待核实')
    if (!hasVerify) warnings.push(`引进版权「${pid}」尚未完成版权核实，不能提交审批`)
  }
  return warnings
}

export function aggregations(rows: EntryRow[]): Record<string, number> {
  return {
    totalForeignRights: rows.length,
    registeredRights: rows.filter(r => r.status === '已登记').length,
    approvedRights: rows.filter(r => r.status === '已审批').length,
    archivedRights: rows.filter(r => r.status === '已归档').length,
  }
}

export function detectAnomalies(rows: EntryRow[], allModules?: Record<string, EntryRow[]>): EntryRow[] {
  const anomalies: EntryRow[] = []
  for (const row of rows) {
    if (!row['外方名称']) anomalies.push(row)
    if (!row['合同期限']) anomalies.push(row)
  }
  return anomalies
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function domainSnapshot(rows: EntryRow[]) {
  const countries = new Set(rows.map(r => r['外方名称'])).size
  return {
    module: MODULE,
    entity: ENTITY,
    artifact: `${ENTITY}状态记录`,
    count: rows.length,
    abnormal: rows.filter((r) => r.abnormal).length,
    byStatus: Object.fromEntries(
      STATUS_ORDER.map((s) => [s, rows.filter((r) => r.status === s).length]),
    ),
    foreignParties: countries,
    approvalRate: rows.length ? ((rows.filter(r => r.status === '已审批' || r.status === '已归档').length / rows.length) * 100).toFixed(0) + '%' : '0%',
  }
}