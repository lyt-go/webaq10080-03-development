import type { EntryRow } from '@/data/types'

export const MODULE = 'reviewer_mgr'
export const ENTITY = '审读员调度'
export const NAME = '审读员调度'
export const OPERATION_TERM = "分配稿件"
export const FIELDS = ["审读员姓名", "专长领域", "分配稿件", "出版标识", "责任编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["审读员姓名", "专长领域", "分配稿件"]
export const STATUS_ORDER = ["待分配", "已分配", "已审毕", "已签收"]
export const ACTION_RULES: Record<string, string> = {"分配稿件": "已分配", "标记审毕": "已审毕", "签收记录": "已签收"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function validateCrossModule(values: Record<string, string>, allRows: Record<string, EntryRow[]>): string[] {
  const warnings: string[] = []
  const reviews = allRows['content_review'] ?? []
  const pid = values['出版标识']
  if (pid && reviews.length > 0) {
    const hasReview = reviews.some(r => r['出版标识'] === pid)
    if (!hasReview) warnings.push(`出版标识「${pid}」暂无内容审读记录，建议先建立审读`)
  }
  return warnings
}

export function aggregations(rows: EntryRow[]): Record<string, number> {
  return {
    totalAssignments: rows.length,
    assigned: rows.filter(r => r.status === '已分配').length,
    completed: rows.filter(r => r.status === '已审毕').length,
    signed: rows.filter(r => r.status === '已签收').length,
  }
}

export function detectAnomalies(rows: EntryRow[], allModules?: Record<string, EntryRow[]>): EntryRow[] {
  const anomalies: EntryRow[] = []
  for (const row of rows) {
    if (!row['审读员姓名']) anomalies.push(row)
    if (!row['分配稿件']) anomalies.push(row)
  }
  return anomalies
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function domainSnapshot(rows: EntryRow[]) {
  const reviewers = new Set(rows.map(r => r['审读员姓名'])).size
  return {
    module: MODULE,
    entity: ENTITY,
    artifact: `${ENTITY}状态记录`,
    count: rows.length,
    abnormal: rows.filter((r) => r.abnormal).length,
    byStatus: Object.fromEntries(
      STATUS_ORDER.map((s) => [s, rows.filter((r) => r.status === s).length]),
    ),
    activeReviewers: reviewers,
    completionRate: rows.length ? ((rows.filter(r => r.status === '已审毕' || r.status === '已签收').length / rows.length) * 100).toFixed(0) + '%' : '0%',
  }
}