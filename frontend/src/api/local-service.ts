import { MODULE_BY_KEY } from '@/data/modules'
import { allRows, listRows, resetRows, saveRows } from '@/data/local-store'
import type { ActionResult, EntryRow, ModuleMeta, OverviewResult, PageResult } from '@/data/types'
import { domainFor } from '@/domain'

// 会写进数据的「往回走」动作：命中就把这条记录标成异常态，看板上能一眼看出来。
const NEGATIVE_ACTIONS = ['撤回', '撤销', '作废', '拒绝', '驳回', '停用', '忽略', '下线', '回滚']

export function moduleMeta(key: string): ModuleMeta {
  const meta = MODULE_BY_KEY.get(key)
  if (!meta) {
    throw new Error(`没有登记名为 ${key} 的业务模块`)
  }
  return meta
}

export function filterRows(rows: EntryRow[], filters: Record<string, string>): EntryRow[] {
  const pairs = Object.entries(filters).filter(([, value]) => value.trim() !== '')
  if (pairs.length === 0) {
    return rows
  }
  return rows.filter((row) =>
    pairs.every(([field, value]) => String(row[field] ?? '').includes(value.trim())),
  )
}

export function listEntries(key: string, filters: Record<string, string> = {}): PageResult {
  const matched = filterRows(listRows(key), filters)
  return { items: matched, total: matched.length, page: 1, size: matched.length }
}

export function createEntry(key: string, values: Record<string, string>): ActionResult {
  const meta = moduleMeta(key)
  const domain = domainFor(key)
  const missing = domain.validate(values)
  if (missing.length) {
    return { ok: false, message: `缺少必填字段：${missing.join('、')}` }
  }
  // 跨模块校验
  if (domain.validateCrossModule) {
    const all = allRows()
    const warnings = domain.validateCrossModule(values, all)
    if (warnings.length) {
      return { ok: false, message: `跨模块校验失败：${warnings.join('；')}` }
    }
  }
  const rows = listRows(key)
  const id = Math.max(0, ...rows.map((row) => Number(row.id) || 0)) + 1
  const entry: EntryRow = {
    id,
    ...Object.fromEntries(meta.fields.map((field) => [field, values[field]?.trim() ?? ''])),
    status: meta.statuses[0],
    pending: true,
    abnormal: false,
  }
  // 跨模块联动钩子
  runCrossModuleHooks(key, 'onCreate', entry, allRows())
  saveRows(key, [...rows, entry])
  return { ok: true, message: `${meta.entity}已登记` }
}

export function runAction(key: string, id: number, action: string): ActionResult {
  const meta = moduleMeta(key)
  const target = domainFor(key).actionTarget(action)
  if (!target) {
    return { ok: false, message: `${meta.entity}没有登记「${action}」这个动作` }
  }
  const rows = listRows(key)
  const index = rows.findIndex((row) => Number(row.id) === id)
  if (index < 0) {
    return { ok: false, message: `没有找到编号为 ${id} 的${meta.entity}` }
  }
  const hold = meta.hold
  if (hold && action === hold.action) {
    const link = rows[index][hold.match_field]
    if (!link || listRows(hold.source).some(row => row[hold.match_field] === link && row.status === hold.source_status)) {
      return { ok: false, message: hold.message }
    }
  }
  const lastStatus = meta.statuses[meta.statuses.length - 1]
  const updated: EntryRow = {
    ...rows[index],
    status: target,
    pending: target !== lastStatus && target !== '已确认',
    abnormal: NEGATIVE_ACTIONS.some((verb) => action.startsWith(verb)),
  }
  const next = [...rows]
  next[index] = updated
  // 跨模块联动钩子
  runCrossModuleHooks(key, 'onStatusChange', updated, allRows())
  saveRows(key, next)
  return { ok: true, message: `${meta.entity}已${action}，当前状态「${target}」` }
}

export function resetModule(key: string): PageResult {
  resetRows(key)
  return listEntries(key)
}

function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? '' : String(value)
  if (/^[=+@-]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

export function exportEntries(
  key: string,
  filters: Record<string, string> = {},
): { filename: string; content: string } {
  const meta = moduleMeta(key)
  const header = ['id', ...meta.fields, 'status']
  const lines = [header.map(csvCell).join(',')]
  for (const row of filterRows(listRows(key), filters)) {
    lines.push([row.id, ...meta.fields.map((field) => row[field] ?? ''), row.status].map(csvCell).join(','))
  }
  return { filename: `${meta.key}.csv`, content: `\uFEFF${lines.join('\n')}` }
}

export function downloadEntries(key: string, filters: Record<string, string> = {}): void {
  const { filename, content } = exportEntries(key, filters)
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}

export function loadOverview(): OverviewResult {
  const rows = allRows()
  const modules = [...MODULE_BY_KEY.values()].map((meta) => {
    const entries = rows[meta.key] ?? []
    return {
      name: meta.name,
      created: entries.length,
      pending: entries.filter((row) => row.pending).length,
      abnormal: entries.filter((row) => row.abnormal).length,
    }
  })
  const cards = [
    { label: '业务模块', value: modules.length },
    { label: '登记总量', value: modules.reduce((sum, item) => sum + item.created, 0) },
    { label: '待处理', value: modules.reduce((sum, item) => sum + item.pending, 0) },
    { label: '异常量', value: modules.reduce((sum, item) => sum + item.abnormal, 0) },
  ]
  return { cards, modules }
}

// ========== 跨模块联动钩子 ==========

type HookEvent = 'onCreate' | 'onStatusChange'

function runCrossModuleHooks(key: string, event: HookEvent, entry: EntryRow, all: Record<string, EntryRow[]>): void {
  const hooks = CROSS_MODULE_HOOKS[key]
  if (!hooks || !hooks[event]) return
  for (const hook of hooks[event]!) hook(entry, all)
}

type HookFn = (entry: EntryRow, all: Record<string, EntryRow[]>) => void

const CROSS_MODULE_HOOKS: Record<string, Record<string, HookFn[]>> = {
  pub_register: {
    onStatusChange: [
      (entry, all) => {
        // 出版物被退回时，标记关联的内容审读和格式检查为异常
        if (entry.status === '已退回') {
          const pid = entry['出版标识']
          const reviews = all['content_review'] ?? []
          let changed = false
          for (const r of reviews) {
            if (r['出版标识'] === pid && r.status !== '已驳回') {
              r.abnormal = true; changed = true
            }
          }
          if (changed) saveRows('content_review', reviews)
          const formats = all['format_review'] ?? []
          let fmtChanged = false
          for (const f of formats) {
            if (f['出版标识'] === pid && f.status !== '已退回') {
              f.abnormal = true; fmtChanged = true
            }
          }
          if (fmtChanged) saveRows('format_review', formats)
        }
      },
    ],
  },
  content_review: {
    onStatusChange: [
      (entry, all) => {
        // 审读通过时联动书号分配
        if (entry.status === '已通过') {
          const isbn = all['isbn_assign'] ?? []
          for (const i of isbn) {
            if (i['出版标识'] === entry['出版标识'] && i.status === '待分配') {
              i.pending = false
            }
          }
          saveRows('isbn_assign', isbn)
        }
        // 审读驳回时触发申诉提醒
        if (entry.status === '已驳回') {
          const appeals = all['appeal_case'] ?? []
          const pid = entry['出版标识']
          for (const a of appeals) {
            if (a['出版标识'] === pid && a.status === '待受理') {
              a.abnormal = true
            }
          }
          saveRows('appeal_case', appeals)
        }
      },
    ],
  },
  isbn_assign: {
    onCreate: [
      (entry, all) => {
        // 分配书号前检查内容审读和版权状态
        const reviews = all['content_review'] ?? []
        const pid = entry['出版标识']
        const approved = reviews.some(r => r['出版标识'] === pid && r.status === '已通过')
        if (!approved && reviews.length > 0) {
          const copyright = all['copyright_check'] ?? []
          for (const c of copyright) {
            if (c['出版标识'] === pid && c.status === '已过期') {
              c.abnormal = true
            }
          }
          saveRows('copyright_check', copyright)
        }
      },
    ],
    onStatusChange: [
      (entry, all) => {
        // 书号停用时标记关联版本记录
        if (entry.status === '已停用') {
          const editions = all['edition_log'] ?? []
          const pid = entry['出版标识']
          for (const e of editions) {
            if (e['出版标识'] === pid && e.status === '已发布') {
              e.abnormal = true
            }
          }
          saveRows('edition_log', editions)
        }
      },
    ],
  },
  copyright_check: {
    onStatusChange: [
      (entry, all) => {
        // 版权过期时标记相关出版物为异常
        if (entry.status === '已过期') {
          const pubs = all['pub_register'] ?? []
          let changed = false
          for (const p of pubs) {
            if (p['出版标识'] === entry['出版标识']) {
              p.abnormal = true; changed = true
            }
          }
          if (changed) saveRows('pub_register', pubs)
        }
      },
    ],
  },
  topic_check: {
    onStatusChange: [
      (entry, all) => {
        // 高敏感题材被驳回时联动政策告知
        if (entry.status === '已驳回' && (entry['敏感等级'] === '高' || entry['敏感等级'] === '极高')) {
          const policies = all['policy_notice'] ?? []
          for (const p of policies) {
            if (p.status === '待登记' || p.status === '已登记') {
              p.abnormal = true
            }
          }
          saveRows('policy_notice', policies)
        }
      },
    ],
  },
  print_sample: {
    onStatusChange: [
      (entry, all) => {
        // 样书被退回时标记格式检查
        if (entry.status === '已退回') {
          const formats = all['format_review'] ?? []
          for (const f of formats) {
            if (f['出版标识'] === entry['出版标识']) {
              f.abnormal = true
            }
          }
          saveRows('format_review', formats)
        }
      },
    ],
  },
  foreign_rights: {
    onStatusChange: [
      (entry, all) => {
        // 引进版权审批通过后同步版权核实
        if (entry.status === '已审批') {
          const copyright = all['copyright_check'] ?? []
          for (const c of copyright) {
            if (c['出版标识'] === entry['出版标识'] && c.status === '待核实') {
              c.pending = false
            }
          }
          saveRows('copyright_check', copyright)
        }
      },
    ],
  },
  edition_log: {
    onStatusChange: [
      (entry, all) => {
        // 版本被召回时标记旧版为异常
        if (entry.status === '已召回') {
          const eds = all['edition_log'] ?? []
          const pid = entry['出版标识']
          for (const e of eds) {
            if (e['出版标识'] === pid && e.status === '已发布' && e.id !== entry.id) {
              e.abnormal = true
            }
          }
          saveRows('edition_log', eds)
        }
      },
    ],
  },
}

// 暴露跨模块聚合分析
export function getCrossModuleAnalytics(): Record<string, any> {
  const all = allRows()
  const results: Record<string, any> = {}
  for (const meta of MODULE_BY_KEY.values()) {
    const key = meta.key
    try {
      const d = domainFor(key) as any
      if (typeof d.aggregations !== 'function') continue
      const rows = all[key] ?? []
      results[key] = {
        aggregations: d.aggregations(rows),
        anomalies: d.detectAnomalies ? d.detectAnomalies(rows, all).length : 0,
      }
    } catch { /* skip unregistered domain */ }
  }
  // 总览聚合
  results['_overview'] = {
    totalModules: Object.keys(results).length - 1,
    totalAnomalies: Object.values(results).filter(v => v && v.anomalies !== undefined).reduce((s, v) => s + (v as any).anomalies, 0),
    mostAnomalousModule: (() => {
      let maxKey = '', maxVal = 0
      for (const [k, v] of Object.entries(results)) {
        if (k === '_overview') continue
        if ((v as any).anomalies > maxVal) { maxVal = (v as any).anomalies; maxKey = k }
      }
      return { key: maxKey, anomalyCount: maxVal }
    })(),
  }
  return results
}