import type { EntryRow } from '@/data/types'

export const MODULE = 'policy_notice'
export const ENTITY = '政策告知'
export const NAME = '政策告知'
export const OPERATION_TERM = "登记政策"
export const FIELDS = ["政策名称", "发布部门", "生效日期", "出版标识", "责任编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["政策名称", "发布部门", "生效日期"]
export const STATUS_ORDER = ["待登记", "已登记", "已传达", "已落实"]
export const ACTION_RULES: Record<string, string> = {"登记政策": "已登记", "传达各处": "已传达", "标记落实": "已落实"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function validateCrossModule(values: Record<string, string>, allRows: Record<string, EntryRow[]>): string[] {
  const warnings: string[] = []
  const topic = allRows['topic_check'] ?? []
  const name = String(values['政策名称'] ?? '')
  if (name && topic.length > 0) {
    if (name.includes('题材') || name.includes('重大')) {
      const highSensitive = topic.some(t => t['敏感等级'] === '高' || t['敏感等级'] === '极高')
      if (highSensitive) warnings.push('新政策涉及题材管理，存在高敏感等级题材待复核')
    }
  }
  return warnings
}

export function aggregations(rows: EntryRow[]): Record<string, number> {
  return {
    totalPolicies: rows.length,
    registeredPolicies: rows.filter(r => r.status === '已登记').length,
    communicatedPolicies: rows.filter(r => r.status === '已传达').length,
    implementedPolicies: rows.filter(r => r.status === '已落实').length,
  }
}

export function detectAnomalies(rows: EntryRow[], allModules?: Record<string, EntryRow[]>): EntryRow[] {
  const anomalies: EntryRow[] = []
  for (const row of rows) {
    if (!row['政策名称']) anomalies.push(row)
    if (!row['发布部门']) anomalies.push(row)
    if (row.status === '待登记' && row.pending) anomalies.push(row)
  }
  return anomalies
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function domainSnapshot(rows: EntryRow[]) {
  const depts = new Set(rows.map(r => r['发布部门'])).size
  return {
    module: MODULE,
    entity: ENTITY,
    artifact: `${ENTITY}状态记录`,
    count: rows.length,
    abnormal: rows.filter((r) => r.abnormal).length,
    byStatus: Object.fromEntries(
      STATUS_ORDER.map((s) => [s, rows.filter((r) => r.status === s).length]),
    ),
    uniqueDepts: depts,
    implementationRate: rows.length ? ((rows.filter(r => r.status === '已落实').length / rows.length) * 100).toFixed(0) + '%' : '0%',
  }
}