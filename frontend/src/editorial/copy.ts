// 与简报一致的基础排版。接收者只能看到文本、段落、换行及强调。
const typography = new Set(['P','BR','EM','STRONG'])
function copy(node: Node): Node {
  if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.textContent ?? '')
  const result = typography.has(node.nodeName) ? document.createElement(node.nodeName.toLowerCase()) : document.createDocumentFragment()
  for (const child of node.childNodes) result.append(copy(child))
  return result
}
export function typeset(source: string) {
  const page = document.createElement('template')
  page.innerHTML = source
  const result = document.createElement('article')
  result.append(copy(page.content))
  return { body: result.innerHTML, text: result.innerText || result.textContent || '' }
}
