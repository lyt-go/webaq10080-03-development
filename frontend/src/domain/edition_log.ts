import type { EntryRow } from '@/data/types'

export const MODULE = 'edition_log'
export const ENTITY = '版本记录'
export const NAME = '版本记录'
export const OPERATION_TERM = "发布版本"
export const FIELDS = ["版本号", "修订说明", "出版日期", "出版标识", "责任编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["版本号", "修订说明", "出版日期"]
export const STATUS_ORDER = ["待发布", "已发布", "已停印", "已召回"]
export const ACTION_RULES: Record<string, string> = {"发布版本": "已发布", "停印旧版": "已停印", "召回版本": "已召回"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function validateCrossModule(values: Record<string, string>, allRows: Record<string, EntryRow[]>): string[] {
  const warnings: string[] = []
  const corrections = allRows['correction_log'] ?? []
  const pid = values['出版标识']
  if (pid && corrections.length > 0) {
    const hasCorrection = corrections.some(c => c['出版标识'] === pid && c.status === '已发布')
    if (hasCorrection) warnings.push(`出版物「${pid}」存在已发布勘误，建议新版本包含勘误更正`)
  }
  return warnings
}

export function aggregations(rows: EntryRow[]): Record<string, number> {
  return {
    totalEditions: rows.length,
    publishedEditions: rows.filter(r => r.status === '已发布').length,
    stoppedEditions: rows.filter(r => r.status === '已停印').length,
    recalledEditions: rows.filter(r => r.status === '已召回').length,
  }
}

export function detectAnomalies(rows: EntryRow[], allModules?: Record<string, EntryRow[]>): EntryRow[] {
  const anomalies: EntryRow[] = []
  for (const row of rows) {
    if (!row['版本号']) anomalies.push(row)
    if (row.status === '已召回' && !row['修订说明']) anomalies.push(row)
  }
  return anomalies
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function domainSnapshot(rows: EntryRow[]) {
  const pubIds = new Set(rows.map(r => r['出版标识'])).size
  return {
    module: MODULE,
    entity: ENTITY,
    artifact: `${ENTITY}状态记录`,
    count: rows.length,
    abnormal: rows.filter((r) => r.abnormal).length,
    byStatus: Object.fromEntries(
      STATUS_ORDER.map((s) => [s, rows.filter((r) => r.status === s).length]),
    ),
    uniquePublications: pubIds,
    activeVersions: rows.filter(r => r.status === '已发布').length,
  }
}