import type { EntryRow } from '@/data/types'

export const MODULE = 'abroad_export'
export const ENTITY = '涉外出口'
export const NAME = '涉外出口'
export const OPERATION_TERM = "提交审批"
export const FIELDS = ["出口国家", "出口数量", "审批状态", "出版标识", "责任编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["出口国家", "出口数量", "审批状态"]
export const STATUS_ORDER = ["待审批", "已审批", "已出口", "已退回"]
export const ACTION_RULES: Record<string, string> = {"提交审批": "已审批", "登记出口": "已审批", "退回申请": "待审批"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function validateCrossModule(values: Record<string, string>, allRows: Record<string, EntryRow[]>): string[] {
  const warnings: string[] = []
  const content = allRows['content_review'] ?? []
  const pid = values['出版标识']
  if (pid && content.length > 0) {
    const approved = content.some(c => c['出版标识'] === pid && c.status === '已通过')
    if (!approved) warnings.push(`出版物「${pid}」未通过内容审读，不能申报出口`)
  }
  const policy = allRows['policy_notice'] ?? []
  if (policy.length > 0) {
    const hasExportPolicy = policy.some(p => String(p['政策名称'] ?? '').includes('出口') || String(p['政策名称'] ?? '').includes('涉外'))
    if (!hasExportPolicy) warnings.push('暂无出口相关政策告知，建议确认出口合规性')
  }
  return warnings
}

export function aggregations(rows: EntryRow[]): Record<string, number> {
  return {
    totalExports: rows.length,
    approvedExports: rows.filter(r => r.status === '已审批').length,
    exportedCount: rows.filter(r => r.status === '已出口').length,
    returnedCount: rows.filter(r => r.status === '已退回').length,
    totalExportQty: rows.reduce((s, r) => s + Number(r['出口数量'] ?? 0), 0),
  }
}

export function detectAnomalies(rows: EntryRow[], allModules?: Record<string, EntryRow[]>): EntryRow[] {
  const anomalies: EntryRow[] = []
  for (const row of rows) {
    const qty = Number(row['出口数量'] ?? -1)
    if (qty <= 0) anomalies.push(row)
    if (!row['出口国家']) anomalies.push(row)
  }
  return anomalies
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function domainSnapshot(rows: EntryRow[]) {
  const countries = new Set(rows.map(r => r['出口国家'])).size
  return {
    module: MODULE,
    entity: ENTITY,
    artifact: `${ENTITY}状态记录`,
    count: rows.length,
    abnormal: rows.filter((r) => r.abnormal).length,
    byStatus: Object.fromEntries(
      STATUS_ORDER.map((s) => [s, rows.filter((r) => r.status === s).length]),
    ),
    exportCountries: countries,
    totalExported: rows.reduce((s, r) => s + Number(r['出口数量'] ?? 0), 0),
  }
}