import { ROUTES } from './routes'
import { typeset } from './copy'
import { readSheets, type Sheet, storeSheets } from './dispatch'

// 跨设备移交只携带编辑材料，接收岗位使用自己的业务记录。
export function deliver(sheet: Sheet) {
  const { key, form, ref, row, version, body } = sheet
  const receipt = { format: '稿笺/1', key, form, ref, row, version, body: typeset(body).body }
  const url = URL.createObjectURL(new Blob([JSON.stringify(receipt)], {type:'application/json'}))
  const a = document.createElement('a')
  a.href = url
  a.download = `${form}-${row}-${version}.json`
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
export async function collect(file: File, target: string) {
  const { format, key, form, ref, row, version, body } = JSON.parse(await file.text())
  const route = ROUTES.find(r=>r.form === form && r.target === target)
  if (!route || format !== '稿笺/1' || !Number.isSafeInteger(row) || row<1 || !Number.isSafeInteger(version) || version<1 || typeof key !== 'string' || !key || typeof ref !== 'string' || typeof body !== 'string') throw Error('材料格式或接收岗位不符')
  const clean = typeset(body)
  if (!clean.text.trim()) throw Error('缺少正文')
  const sheets = readSheets()
  if (sheets.some(s=>s.key === key)) return '该份材料已经接收'
  storeSheets([{...route, key, form, ref, row, version, body:clean.body}, ...sheets])
  return `已接收${form}第${version}稿`
}
