import type { EntryRow } from '@/data/types'

export const MODULE = 'proof_archive'
export const ENTITY = '档案封存'
export const NAME = '档案封存'
export const OPERATION_TERM = "执行封存"
export const FIELDS = ["档案编号", "封存日期", "保管期限", "出版标识", "责任编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["档案编号", "封存日期", "保管期限"]
export const STATUS_ORDER = ["待封存", "已封存", "已到期", "已销毁"]
export const ACTION_RULES: Record<string, string> = {"执行封存": "已封存", "标记到期": "已到期", "申报销毁": "已销毁"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function validateCrossModule(values: Record<string, string>, allRows: Record<string, EntryRow[]>): string[] {
  const warnings: string[] = []
  const corrections = allRows['correction_log'] ?? []
  const pid = values['出版标识']
  if (pid && corrections.length > 0) {
    const unarchived = corrections.some(c => c['出版标识'] === pid && c.status !== '已归档')
    if (unarchived) warnings.push(`出版物「${pid}」有未归档的勘误，建议先完成勘误归档再封存`)
  }
  return warnings
}

export function aggregations(rows: EntryRow[]): Record<string, number> {
  return {
    totalArchives: rows.length,
    sealedArchives: rows.filter(r => r.status === '已封存').length,
    expiredArchives: rows.filter(r => r.status === '已到期').length,
    destroyedArchives: rows.filter(r => r.status === '已销毁').length,
  }
}

export function detectAnomalies(rows: EntryRow[], allModules?: Record<string, EntryRow[]>): EntryRow[] {
  const anomalies: EntryRow[] = []
  for (const row of rows) {
    if (!row['档案编号']) anomalies.push(row)
    const period = String(row['保管期限'] ?? '')
    if (!period || isNaN(Number(period))) anomalies.push(row)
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
    expiredRate: rows.length ? ((rows.filter(r => r.status === '已到期' || r.status === '已销毁').length / rows.length) * 100).toFixed(0) + '%' : '0%',
  }
}