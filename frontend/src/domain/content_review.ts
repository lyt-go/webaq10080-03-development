import type { EntryRow } from '@/data/types'

export const MODULE = 'content_review'
export const ENTITY = '内容审读'
export const NAME = '内容审读'
export const OPERATION_TERM = "开始审读"
export const FIELDS = ["审读范围", "突出问题", "审读结论", "出版标识", "责任编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["审读范围", "突出问题", "审读结论"]
export const STATUS_ORDER = ["待审读", "审读中", "已通过", "已驳回"]
export const ACTION_RULES: Record<string, string> = {"开始审读": "审读中", "标记通过": "已通过", "驳回修改": "待审读"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function validateCrossModule(values: Record<string, string>, allRows: Record<string, EntryRow[]>): string[] {
  const warnings: string[] = []
  const pubs = allRows['pub_register'] ?? []
  const pid = values['出版标识']
  if (pid && pubs.length > 0) {
    const registered = pubs.some(p => p['出版标识'] === pid && p.status !== '待登记')
    if (!registered) warnings.push(`出版标识「${pid}」尚未完成出版物登记，不能送审`)
  }
  return warnings
}

export function aggregations(rows: EntryRow[]): Record<string, number> {
  return {
    totalReviews: rows.length,
    inProgress: rows.filter(r => r.status === '审读中').length,
    approved: rows.filter(r => r.status === '已通过').length,
    rejected: rows.filter(r => r.status === '已驳回').length,
  }
}

export function detectAnomalies(rows: EntryRow[], allModules?: Record<string, EntryRow[]>): EntryRow[] {
  const anomalies: EntryRow[] = []
  const pubs = allModules?.['pub_register'] ?? []
  const pubIds = new Set(pubs.map(p => p['出版标识']))
  for (const row of rows) {
    if (!row['审读结论']) anomalies.push(row)
    const pid = String(row['出版标识'] ?? '')
    if (pubs.length > 0 && pid && !pubIds.has(pid)) anomalies.push(row)
  }
  return anomalies
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function domainSnapshot(rows: EntryRow[]) {
  const conclusions: Record<string, number> = {}
  for (const r of rows) {
    const c = String(r['审读结论'] ?? '未标注')
    conclusions[c] = (conclusions[c] || 0) + 1
  }
  return {
    module: MODULE,
    entity: ENTITY,
    artifact: `${ENTITY}状态记录`,
    count: rows.length,
    abnormal: rows.filter((r) => r.abnormal).length,
    byStatus: Object.fromEntries(
      STATUS_ORDER.map((s) => [s, rows.filter((r) => r.status === s).length]),
    ),
    byConclusion: conclusions,
    approvalRate: rows.length ? `${((rows.filter(r => r.status === '已通过').length / rows.length) * 100).toFixed(0)}%` : '0%',
  }
}