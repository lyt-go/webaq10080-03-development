import type { EntryRow } from '@/data/types'

export const MODULE = 'pub_register'
export const ENTITY = '出版物登记'
export const NAME = '出版物登记'
export const OPERATION_TERM = "登记出版物"
export const FIELDS = ["书名", "作者", "预计印数", "出版标识", "责任编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["书名", "作者", "预计印数"]
export const STATUS_ORDER = ["待登记", "已登记", "已送审", "已退回"]
export const ACTION_RULES: Record<string, string> = {"登记出版物": "已登记", "送交审查": "已送审", "退回重登": "待登记"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function validateCrossModule(values: Record<string, string>, allRows: Record<string, EntryRow[]>): string[] {
  const warnings: string[] = []
  const authorInfo = allRows['author_info'] ?? []
  const author = values['作者']
  if (author && authorInfo.length > 0) {
    const hasAuthor = authorInfo.some(a => String(a['作者姓名'] ?? '').includes(author))
    if (!hasAuthor) warnings.push(`作者「${author}」未在作者信息模块中登记`)
  }
  return warnings
}

export function aggregations(rows: EntryRow[]): Record<string, number> {
  const totalPrints = rows.filter(r => !r.abnormal).reduce((s, r) => s + Number(r['预计印数'] ?? 0), 0)
  return {
    totalPublications: rows.length,
    registeredPubs: rows.filter(r => r.status === '已登记').length,
    submittedPubs: rows.filter(r => r.status === '已送审').length,
    returnedPubs: rows.filter(r => r.status === '已退回').length,
    totalPrintEstimate: totalPrints,
  }
}

export function detectAnomalies(rows: EntryRow[], allModules?: Record<string, EntryRow[]>): EntryRow[] {
  const anomalies: EntryRow[] = []
  const authors = allModules?.['author_info'] ?? []
  const authorNames = new Set(authors.map(a => a['作者姓名']))
  for (const row of rows) {
    const print = Number(row['预计印数'] ?? -1)
    if (print <= 0) anomalies.push(row)
    if (row['作者'] && authors.length > 0 && !authorNames.has(String(row['作者']))) anomalies.push(row)
  }
  return anomalies
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function domainSnapshot(rows: EntryRow[]) {
  const totalPrints = rows.reduce((s, r) => s + Number(r['预计印数'] ?? 0), 0)
  return {
    module: MODULE,
    entity: ENTITY,
    artifact: `${ENTITY}状态记录`,
    count: rows.length,
    abnormal: rows.filter((r) => r.abnormal).length,
    byStatus: Object.fromEntries(
      STATUS_ORDER.map((s) => [s, rows.filter((r) => r.status === s).length]),
    ),
    totalPrints,
    avgPrints: rows.length ? +(totalPrints / rows.length).toFixed(0) : 0,
    editors: [...new Set(rows.map(r => r['责任编辑']))].filter(Boolean),
  }
}