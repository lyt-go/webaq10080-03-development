import type { EntryRow } from '@/data/types'

export const MODULE = 'correction_log'
export const ENTITY = '勘误备案'
export const NAME = '勘误备案'
export const OPERATION_TERM = "提交备案"
export const FIELDS = ["勘误编号", "更正内容", "备案日期", "出版标识", "责任编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["勘误编号", "更正内容", "备案日期"]
export const STATUS_ORDER = ["待备案", "已备案", "已发布", "已归档"]
export const ACTION_RULES: Record<string, string> = {"提交备案": "已备案", "发布更正": "已发布", "归档勘误": "已归档"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function validateCrossModule(values: Record<string, string>, allRows: Record<string, EntryRow[]>): string[] {
  const warnings: string[] = []
  const pubs = allRows['pub_register'] ?? []
  const pid = values['出版标识']
  if (pid && pubs.length > 0) {
    const exists = pubs.some(p => p['出版标识'] === pid)
    if (!exists) warnings.push(`出版标识「${pid}」未登记，勘误缺少关联出版物`)
  }
  return warnings
}

export function aggregations(rows: EntryRow[]): Record<string, number> {
  return {
    totalCorrections: rows.length,
    filedCorrections: rows.filter(r => r.status === '已备案').length,
    publishedCorrections: rows.filter(r => r.status === '已发布').length,
    archivedCorrections: rows.filter(r => r.status === '已归档').length,
  }
}

export function detectAnomalies(rows: EntryRow[], allModules?: Record<string, EntryRow[]>): EntryRow[] {
  const anomalies: EntryRow[] = []
  for (const row of rows) {
    if (!row['勘误编号']) anomalies.push(row)
    if (!row['更正内容']) anomalies.push(row)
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
    publishRate: rows.length ? ((rows.filter(r => r.status === '已发布').length / rows.length) * 100).toFixed(0) + '%' : '0%',
  }
}