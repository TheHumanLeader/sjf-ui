import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { parse } from '@vue/compiler-sfc'

const root = new URL('../', import.meta.url)
const controls = /^(button|input|textarea|select|dialog|form|progress|meter|details|hr|datalist)$/
const roles = /^(button|switch|checkbox|radio|slider|combobox|listbox|dialog|menu|tablist|progressbar)$/

// Templates are parsed separately so comments and closing tags do not inflate the counts.
export function inspectUI(file, source) {
  const hits = []
  function add(line, tag, kind) {
    hits.push({ file, line, tag, kind })
  }
  function visit(node) {
    if (node.type === 2) {
      for (const match of node.loc.source.matchAll(/&lt;([a-z]+)\b/g)) {
        const line = node.loc.start.line + node.loc.source.slice(0, match.index).split('\n').length - 1
        if (controls.test(match[1])) add(line, match[1], 'literal')
      }
    }
    if (node.type === 1 && node.tagType === 0) {
      const attr = name => node.props.find(p => p.type === 6 && p.name === name)?.value?.content
      const click = node.props.some(p => p.type === 7 && p.name === 'on' && p.arg?.content === 'click')
      const line = node.loc.start.line
      if (controls.test(node.tag)) {
        const tag = node.tag === 'input' ? 'input:' + (attr('type') ?? 'text') : node.tag
        add(line, tag, 'template')
      } else if (roles.test(attr('role')) || (click && node.tag !== 'a')) {
        add(line, node.tag + ':' + (attr('role') ?? 'click'), 'review')
      }
    }
    for (const child of node.children ?? []) visit(child)
  }
  if (file.endsWith('.vue')) {
    const { descriptor, errors } = parse(source, { filename: file })
    if (errors.length) throw errors[0]
    const template = descriptor.template
    if (template) {
      visit(template.ast)
      const { start, end } = template.loc
      source = source.slice(0, start.offset) + template.content.replace(/[^\n]/g, ' ') + source.slice(end.offset)
    }
  }
  // Also inspect literal examples, Markdown fences and render functions outside the template.
  let fence = false
  for (const [i, line] of source.split('\n').entries()) {
    if (file.endsWith('.md')) {
      if (/^\s*```/.test(line)) fence = !fence
      if (!fence) continue
    }
    for (const match of line.matchAll(/(?:<|&lt;|\b(?:h|createVNode|createElement)\(\s*['"])([a-z]+)\b/g)) {
      if (controls.test(match[1])) add(i + 1, match[1], 'literal')
    }
  }
  return hits
}

export function auditUI() {
  const files = ['README.md', 'COMPONENTS.md']
  for (const dir of ['src', 'docs', 'tests/fixtures']) {
    for (const name of readdirSync(new URL(dir + '/', root), { recursive: true })) {
      if (/\.(vue|html|[cm]?[jt]sx?|md)$/.test(name)) files.push(dir + '/' + name.replaceAll('\\', '/'))
    }
  }
  const hits = files.sort().flatMap(file => inspectUI(file, readFileSync(new URL(file, root), 'utf8')))
  return { files, hits }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { files, hits } = auditUI()
  for (const { file, line, tag, kind } of hits) console.log(file + ':' + line, tag, kind)
  console.log('扫描文件', files.length, '候选位置', hits.length)
}
