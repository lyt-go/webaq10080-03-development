import type { EntryRow } from '@/data/types'

export const MODULE = 'isbn_assign'
export const ENTITY = '书号分配'
export const NAME = '书号分配'
export const OPERATION_TERM = "分配书号"
export const FIELDS = ["申请书号", "分配结果", "分配日期", "出版标识", "责任编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["申请书号", "分配结果", "分配日期"]
export const STATUS_ORDER = ["待分配", "已分配", "已停用", "已注销"]
export const ACTION_RULES: Record<string, string> = {"分配书号": "已分配", "标记停用": "已停用", "注销书号": "已注销"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function validateCrossModule(values: Record<string, string>, allRows: Record<string, EntryRow[]>): string[] {
  const warnings: string[] = []
  const reviews = allRows['content_review'] ?? []
  const pid = values['出版标识']
  if (pid && reviews.length > 0) {
    const approved = reviews.some(r => r['出版标识'] === pid && r.status === '已通过')
    if (!approved) warnings.push(`出版标识「${pid}」未通过内容审读，不能分配书号`)
  }
  const copyright = allRows['copyright_check'] ?? []
  if (pid && copyright.length > 0) {
    const expired = copyright.some(c => c['出版标识'] === pid && c.status === '已过期')
    if (expired) warnings.push(`「${pid}」版权已过期，不能为新出版物分配书号`)
  }
  return warnings
}

export function aggregations(rows: EntryRow[]): Record<string, number> {
  return {
    totalIsbn: rows.length,
    assignedIsbn: rows.filter(r => r.status === '已分配').length,
    stoppedIsbn: rows.filter(r => r.status === '已停用').length,
    cancelledIsbn: rows.filter(r => r.status === '已注销').length,
  }
}

export function detectAnomalies(rows: EntryRow[], allModules?: Record<string, EntryRow[]>): EntryRow[] {
  const anomalies: EntryRow[] = []
  const reviews = allModules?.['content_review'] ?? []
  const approvedIds = new Set(reviews.filter(r => r.status === '已通过').map(r => r['出版标识']))
  for (const row of rows) {
    if (!row['申请书号']) anomalies.push(row)
    if (row.status === '已分配' && reviews.length > 0) {
      const pid = String(row['出版标识'] ?? '')
      if (pid && !approvedIds.has(pid)) anomalies.push(row)
    }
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
    activeIsbn: rows.filter(r => r.status === '已分配').length,
    deprecatedRatio: rows.length ? `${((rows.filter(r => r.status === '已停用' || r.status === '已注销').length / rows.length) * 100).toFixed(0)}%` : '0%',
  }
}