import type { EntryRow } from '@/data/types'

export const MODULE = 'copyright_check'
export const ENTITY = '版权核实'
export const NAME = '版权核实'
export const OPERATION_TERM = "核实版权"
export const FIELDS = ["版权类型", "权利人", "授权期限", "出版标识", "责任编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["版权类型", "权利人", "授权期限"]
export const STATUS_ORDER = ["待核实", "已核实", "已过期", "已续签"]
export const ACTION_RULES: Record<string, string> = {"核实版权": "已核实", "标记过期": "已过期", "登记续签": "已续签"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function validateCrossModule(values: Record<string, string>, allRows: Record<string, EntryRow[]>): string[] {
  const warnings: string[] = []
  const isbn = allRows['isbn_assign'] ?? []
  const pid = values['出版标识']
  if (pid && isbn.length > 0) {
    const hasIsbn = isbn.some(i => i['出版标识'] === pid && i.status === '已分配')
    if (hasIsbn && values['版权类型'] !== '完整授权') {
      warnings.push(`出版物「${pid}」已分配书号但版权类型不是完整授权`)
    }
  }
  return warnings
}

export function aggregations(rows: EntryRow[]): Record<string, number> {
  return {
    totalCopyrights: rows.length,
    verifiedCopyrights: rows.filter(r => r.status === '已核实').length,
    expiredCopyrights: rows.filter(r => r.status === '已过期').length,
    renewedCopyrights: rows.filter(r => r.status === '已续签').length,
  }
}

export function detectAnomalies(rows: EntryRow[], allModules?: Record<string, EntryRow[]>): EntryRow[] {
  const anomalies: EntryRow[] = []
  const isbn = allModules?.['isbn_assign'] ?? []
  const activeIsbnIds = new Set(isbn.filter(i => i.status === '已分配').map(i => i['出版标识']))
  for (const row of rows) {
    if (!row['版权类型']) anomalies.push(row)
    if (row.status === '已过期') {
      const pid = String(row['出版标识'] ?? '')
      if (pid && activeIsbnIds.has(pid)) anomalies.push(row)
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
    expiredCount: rows.filter(r => r.status === '已过期').length,
    typeDistribution: Object.fromEntries(
      Object.entries(rows.reduce<Record<string, number>>((acc, r) => {
        const t = String(r['版权类型'] ?? '未知')
        acc[t] = (acc[t] || 0) + 1
        return acc
      }, {}))
    ),
  }
}