import type { EntryRow } from '@/data/types'

export const MODULE = 'topic_check'
export const ENTITY = '题材复核'
export const NAME = '题材复核'
export const OPERATION_TERM = "登记复核"
export const FIELDS = ["题材分类", "敏感等级", "复核结论", "出版标识", "责任编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["题材分类", "敏感等级", "复核结论"]
export const STATUS_ORDER = ["待复核", "已复核", "已通过", "已驳回"]
export const ACTION_RULES: Record<string, string> = {"登记复核": "已复核", "签发通过": "已通过", "驳回重报": "待复核"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function validateCrossModule(values: Record<string, string>, allRows: Record<string, EntryRow[]>): string[] {
  const warnings: string[] = []
  const pubs = allRows['pub_register'] ?? []
  const pid = values['出版标识']
  if (pid && pubs.length > 0) {
    const reg = pubs.find(p => p['出版标识'] === pid)
    if (!reg) warnings.push(`出版标识「${pid}」未在出版物登记中找到`)
    if (reg && reg.status === '待登记') warnings.push(`「${pid}」尚未完成出版物登记，建议先登记再复核`)
  }
  const level = values['敏感等级']
  if (level === '高' || level === '极高') {
    warnings.push(`题材敏感等级为「${level}」，建议同步启动内容审读与政策告知`)
  }
  return warnings
}

export function aggregations(rows: EntryRow[]): Record<string, number> {
  const levels: Record<string, number> = {}
  for (const r of rows) {
    const lv = String(r['敏感等级'] ?? '')
    levels[lv] = (levels[lv] || 0) + 1
  }
  return {
    totalChecks: rows.length,
    reviewedChecks: rows.filter(r => r.status === '已复核').length,
    approvedChecks: rows.filter(r => r.status === '已通过').length,
    rejectedChecks: rows.filter(r => r.status === '已驳回').length,
    highSensitiveCount: (levels['高'] || 0) + (levels['极高'] || 0),
  }
}

export function detectAnomalies(rows: EntryRow[], allModules?: Record<string, EntryRow[]>): EntryRow[] {
  const anomalies: EntryRow[] = []
  for (const row of rows) {
    if (!row['题材分类']) anomalies.push(row)
    const level = String(row['敏感等级'] ?? '')
    if ((level === '高' || level === '极高') && row.status === '待复核') anomalies.push(row)
  }
  return anomalies
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function domainSnapshot(rows: EntryRow[]) {
  const types: Record<string, number> = {}
  for (const r of rows) {
    const t = String(r['题材分类'] ?? '未分类')
    types[t] = (types[t] || 0) + 1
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
    byType: types,
    highRiskPending: rows.filter(r => (r['敏感等级'] === '高' || r['敏感等级'] === '极高') && r.pending).length,
  }
}