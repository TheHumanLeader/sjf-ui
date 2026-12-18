import assert from 'node:assert/strict'
import test from 'node:test'
import { build } from 'vite'
import { SJFQuery } from '../src/core/query/index.ts'

const [bundle] = await build({
  configFile: false, logLevel: 'error',
  build: { write: false, lib: { entry: 'src/components/Table/query.ts', formats: ['es'] } },
})
const entry = bundle.output.find(chunk => chunk.type === 'chunk' && chunk.isEntry)
const { queryDraft, prepareQuery, combineConditions } = await import('data:text/javascript;base64,' + Buffer.from(entry.code).toString('base64'))
const columns = ['city', 'age', 'name'].map(field => ({ field, title: field }))

test('a drawer draft keeps header filters separate and previews the exact combined request', () => {
  const headers = [{ field: 'city', operator: 'in', value: '杭州，上海' }]
  const draft = queryDraft('age between 14 and 16 or name include "明"', headers, columns)
  assert.equal(draft.group.items[1].join, 'or')
  draft.headers[0].value = '上海, "A,B"'
  assert.equal(headers[0].value, '杭州，上海')
  const result = prepareQuery(draft, columns)
  const sent = combineConditions(result.condition, result.filters, columns)
  assert.match(result.preview, /\n    and city in /)
  assert.deepEqual(SJFQuery.parse(result.preview), sent.node)
  assert.equal(sent.text, 'SJF-Query { ((age between 14 and 16 or name include "明") and city in ("上海", "A,B")) }')
  assert.deepEqual(prepareQuery(queryDraft(result.condition, result.filters, columns), columns), result)
  draft.headers.splice(0)
  assert.equal(prepareQuery(draft, columns).filters.length, 0)
  assert.equal(result.filters.length, 1)
})

test('reopening complex groups preserves the types and escaping of existing values', () => {
  for (const text of [
    '(name = "16" or name = "null") and (city not in (null, false, "x,y") or age between 15 and 20)',
    'name = "" or city include "  " or name = "x\\"y" or name = "a\\nb"',
    'name between "01" and "03" or city = null or age = 0 or name = true',
  ]) {
    const result = prepareQuery(queryDraft(text, [], columns), columns)
    assert.deepEqual(SJFQuery.parse(result.preview), SJFQuery.parse(text))
    assert.deepEqual(SJFQuery.parse(result.condition), SJFQuery.parse(text))
  }
})

test('headers alone, clearing all, and invalid drafts', () => {
  const draft = queryDraft('', [{ field: 'age', operator: 'between', value: '16', upper: '18' }], columns)
  assert.equal(prepareQuery(draft, columns).condition, '')
  assert.match(prepareQuery(draft, columns).preview, /age between 16 and 18/)
  draft.headers[0].upper = ''
  assert.throws(() => prepareQuery(draft, columns), /上限/)
  draft.headers.length = 0
  assert.deepEqual(prepareQuery(draft, columns), { condition: '', filters: [], preview: '' })
  for (const item of [
    { join: 'and', items: [] }, { field: 'city', operator: '=', value: '' },
    { field: 'city', operator: 'in', value: '北京,' }, { field: 'unknown', operator: '=', value: '1' },
  ]) {
    draft.group.items = [item]
    assert.throws(() => prepareQuery(draft, columns), SyntaxError)
  }
})

test('each row controls its own relation and only explicit groups reopen as groups', () => {
  const draft = queryDraft('age = 16 or name = "小明" and city = "上海"', [], columns)
  assert.deepEqual(draft.group.items.map(item => item.field), ['age', 'name', 'city'])
  assert.deepEqual(draft.group.items.map(item => item.join), ['and', 'or', 'and'])
  const result = prepareQuery(draft, columns)
  assert.equal(SJFQuery.stringify(SJFQuery.parse(result.preview)),
    'SJF-Query { (age = 16 or (name = "小明" and city = "上海")) }')
  assert.deepEqual(queryDraft(result.condition, [], columns), draft)
  draft.group.items[2].join = 'or'
  assert.equal(prepareQuery(draft, columns).condition, 'SJF-Query { age = 16 or name = "小明" or city = "上海" }')
  draft.group.items.shift()
  assert.equal(prepareQuery(draft, columns).condition, 'SJF-Query { name = "小明" or city = "上海" }')
})

test('a subgroup has its own connector independent of its child rows', () => {
  const draft = queryDraft('age = 16 or (city = "北京" and name = "小明")', [], columns)
  const group = draft.group.items[1]
  assert.equal(group.join, 'or')
  group.join = 'and'
  group.items[1].join = 'or'
  const result = prepareQuery(draft, columns)
  assert.equal(result.condition, 'SJF-Query { age = 16 and (city = "北京" or name = "小明") }')
  assert.deepEqual(queryDraft(result.condition, [], columns), draft)
})

test('header relations survive re-opening and deleting the first row ignores its successor’s connector', () => {
  const draft = queryDraft('age = 16', [
    { field: 'city', operator: '=', value: '北京', join: 'or' },
    { field: 'name', operator: '=', value: '小明' },
  ], columns)
  const result = prepareQuery(draft, columns)
  const sent = combineConditions(result.condition, result.filters, columns)
  assert.equal(sent.text, 'SJF-Query { (age = 16 or (city = "北京" and name = "小明")) }')
  assert.deepEqual(SJFQuery.parse(result.preview), sent.node)
  assert.deepEqual(queryDraft(result.condition, result.filters, columns), draft)
  draft.group.items = []
  assert.equal(prepareQuery(draft, columns).filters[0].join, undefined)
})
