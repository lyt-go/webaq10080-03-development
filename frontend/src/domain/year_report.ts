import type { EntryRow } from '@/data/types'

export const MODULE = 'year_report'
export const ENTITY = '年度统计'
export const NAME = '年度统计'
export const OPERATION_TERM = "生成报告"
export const FIELDS = ["统计年度", "出版总量", "通过率", "出版标识", "责任编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["统计年度", "出版总量", "通过率"]
export const STATUS_ORDER = ["待生成", "已生成", "已审核", "已上报"]
export const ACTION_RULES: Record<string, string> = {"生成报告": "已生成", "审核数据": "已审核", "上报部门": "已上报"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function validateCrossModule(values: Record<string, string>, allRows: Record<string, EntryRow[]>): string[] {
  const warnings: string[] = []
  const pubs = allRows['pub_register'] ?? []
  const year = values['统计年度']
  if (year && pubs.length > 0) {
    const pubCount = pubs.filter(p => String(p['登记日期'] ?? '').includes(year)).length
    const reported = Number(values['出版总量'] ?? 0)
    if (pubCount > 0 && Math.abs(pubCount - reported) > pubCount * 0.5) {
      warnings.push(`${year}年度出版物登记量为${pubCount}，与报告出版总量${reported}偏差较大`)
    }
  }
  return warnings
}

export function aggregations(rows: EntryRow[]): Record<string, number> {
  const rates = rows.filter(r => !r.abnormal).map(r => Number(r['通过率'] ?? 0)).filter(n => !isNaN(n))
  return {
    totalReports: rows.length,
    generatedReports: rows.filter(r => r.status === '已生成').length,
    reviewedReports: rows.filter(r => r.status === '已审核').length,
    reportedReports: rows.filter(r => r.status === '已上报').length,
    avgPassRate: rates.length ? +(rates.reduce((s, n) => s + n, 0) / rates.length).toFixed(1) : 0,
  }
}

export function detectAnomalies(rows: EntryRow[], allModules?: Record<string, EntryRow[]>): EntryRow[] {
  const anomalies: EntryRow[] = []
  const pubs = allModules?.['pub_register'] ?? []
  const pubYears = new Set(pubs.map(p => String(p['登记日期'] ?? '').substring(0, 4)))
  for (const row of rows) {
    const year = String(row['统计年度'] ?? '')
    if (pubs.length > 0 && year && !pubYears.has(year)) anomalies.push(row)
    const rate = Number(row['通过率'] ?? -1)
    if (rate < 0 || rate > 100) anomalies.push(row)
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
    totalPublications: rows.reduce((s, r) => s + Number(r['出版总量'] ?? 0), 0),
    years: [...new Set(rows.map(r => r['统计年度']))].filter(Boolean),
  }
}