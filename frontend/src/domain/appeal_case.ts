import type { EntryRow } from '@/data/types'

export const MODULE = 'appeal_case'
export const ENTITY = '申诉处理'
export const NAME = '申诉处理'
export const OPERATION_TERM = "受理申诉"
export const FIELDS = ["申诉编号", "申诉事项", "处理结论", "出版标识", "责任编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["申诉编号", "申诉事项", "处理结论"]
export const STATUS_ORDER = ["待受理", "已受理", "已审议", "已答复"]
export const ACTION_RULES: Record<string, string> = {"受理申诉": "已受理", "审议结论": "已审议", "答复申诉": "已答复"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function validateCrossModule(values: Record<string, string>, allRows: Record<string, EntryRow[]>): string[] {
  const warnings: string[] = []
  const reviews = allRows['content_review'] ?? []
  const pid = values['出版标识']
  if (pid && reviews.length > 0) {
    const rejected = reviews.some(r => r['出版标识'] === pid && r.status === '已驳回')
    if (!rejected) warnings.push(`「${pid}」未被驳回，申诉可能缺乏依据`)
  }
  return warnings
}

export function aggregations(rows: EntryRow[]): Record<string, number> {
  return {
    totalAppeals: rows.length,
    acceptedAppeals: rows.filter(r => r.status === '已受理').length,
    deliberatedAppeals: rows.filter(r => r.status === '已审议').length,
    respondedAppeals: rows.filter(r => r.status === '已答复').length,
  }
}

export function detectAnomalies(rows: EntryRow[], allModules?: Record<string, EntryRow[]>): EntryRow[] {
  const anomalies: EntryRow[] = []
  const reviews = allModules?.['content_review'] ?? []
  const rejectedIds = new Set(reviews.filter(r => r.status === '已驳回').map(r => r['出版标识']))
  for (const row of rows) {
    if (!row['申诉编号']) anomalies.push(row)
    if (!row['申诉事项']) anomalies.push(row)
    const pid = String(row['出版标识'] ?? '')
    if (reviews.length > 0 && pid && !rejectedIds.has(pid)) anomalies.push(row)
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
    responseRate: rows.length ? ((rows.filter(r => r.status === '已答复').length / rows.length) * 100).toFixed(0) + '%' : '0%',
  }
}