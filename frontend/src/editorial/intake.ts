import { runAction } from '../api/local-service'
import { listRows, saveRows } from '../data/local-store'
import { readSheets, recordUse } from './dispatch'
import { typeset } from './copy'
import { ROUTES } from './routes'
export function accept(module: string, key: string, row: number) {
  const sheet = readSheets().find(s => s.key === key)
  if (!sheet || sheet.applied) throw Error('材料不存在或已经采用')
  const route = ROUTES.find(r => r.form === sheet.form && r.target === module)
  if (!route) throw Error('材料与办理岗位不匹配')
  const note = typeset(sheet.body).text.trim()
  if (!note) throw Error('没有可采用的正文')
  const result = runAction(module, row, route.action)
  if (!result.ok) throw Error(result.message)
  const rows = listRows(module).map(r => r.id === row ? { ...r, '备注': `${route.form} 第${sheet.version}稿 ${note}` } : r)
  saveRows(module, rows)
  recordUse(key, row)
  return result.message
}
