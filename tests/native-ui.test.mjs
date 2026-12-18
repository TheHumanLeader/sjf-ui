import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { auditUI, inspectUI } from '../scripts/audit-ui.mjs'

test('UI audit distinguishes component use, native controls, simulated controls and examples', () => {
  const source = [
    '<template>',
    '  <SJFButton @click="save" /><!-- <button /> -->',
    '  <input type="checkbox" />',
    '  <span @click="save">Save</span>',
    '  <pre>&lt;select&gt;</pre>',
    '</template>',
    '<script setup>const example = "<button>Save</button>"</script>',
  ].join('\n')
  assert.deepEqual(inspectUI('demo.vue', source).map(hit => [hit.line, hit.tag]), [
    [3, 'input:checkbox'], [4, 'span:click'], [5, 'select'], [7, 'button'],
  ])
  assert.equal(inspectUI('view.ts', "h('button', attrs)").length, 1)
})

test('UI composition does not introduce unreviewed native controls', () => {
  const baseline = JSON.parse(readFileSync(new URL('./fixtures/native-ui.json', import.meta.url), 'utf8'))
  const issues = []
  const { hits } = auditUI()
  for (const [file, entries] of Object.entries(Object.groupBy(hits, hit => hit.file))) {
    for (const [tag, nodes] of Object.entries(Object.groupBy(entries, hit => hit.tag))) {
      const previous = baseline[file]?.[tag] ?? 0
      if (nodes.length > previous) {
        issues.push(file + ' ' + tag + ' ' + previous + ' → ' + nodes.length + ' at lines ' + nodes.map(n => n.line).join(', '))
      }
    }
  }
  assert.deepEqual(issues, [], '请复用 SJF 组件。必要的底层节点按 AGENTS.md 逐项审查。\n' + issues.join('\n'))
})
