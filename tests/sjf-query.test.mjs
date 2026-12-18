import test from 'node:test'
import assert from 'node:assert/strict'
import { SJFQuery, parseSjfQuery, stringifySjfQuery, matchesSjfQuery, readField } from '../src/core/query/index.ts'
import { GridBlocks } from '../src/components/Table/blocks.ts'
import { SJFTableData } from '../src/components/Table/data.ts'

const columns = [
  { field: 'student.name', supports: [SJFQuery.Include, SJFQuery.EQ, SJFQuery.PrefixMatch] },
  { field: 'age' },
  { field: 'privateField', filterable: false },
]

test('SJF-Query parses the grouped example, inclusive between and member paths', () => {
  const text = 'SJF-Query { (student.name = "小明" or student.name include "明") and (age > 16 or age between14 and 16) }'
  const node = SJFQuery.parse(text, columns)
  assert.equal(node.type, 'and')
  assert.equal(node.children[1].children[1].upper, 16)
  for (const age of [14, 15, 16, 22]) assert.ok(SJFQuery.test({ student: { name: '明月' }, age }, node))
  assert.ok(!SJFQuery.test({ student: { name: '小明' }, age: 13 }, node))
  assert.ok(!SJFQuery.test({ student: { name: '小雨' }, age: 19 }, node))
  assert.deepEqual(SJFQuery.parse(SJFQuery.stringify(node), columns), node)
  const schema = [{ label: '学生', children: [
    { column: 'student.name', label: '姓名', supports: [SJFQuery.Include, SJFQuery.EQ] },
    { column: 'age', label: '年龄' },
  ] }]
  assert.deepEqual(SJFQuery.parse(text, schema), node)
  assert.throws(() => SJFQuery.parse('student.name suffix-match "明"', schema), SyntaxError)
  assert.equal(readField({ 'student.name': 'flat', student: { name: 'nested' } }, 'student.name'), 'flat')
})

test('and binds more tightly than or, including the and inside a range', () => {
  const tree = parseSjfQuery('x = 1 OR age BETWEEN 10 AND 20 AnD enabled = true')
  assert.equal(tree.type, 'or')
  assert.equal(tree.children[1].type, 'and')
  assert.ok(matchesSjfQuery({ x: 1 }, tree))
  assert.ok(!matchesSjfQuery({ age: 20, enabled: false }, tree))
  assert.ok(matchesSjfQuery({ age: 10, enabled: true }, tree))
  assert.deepEqual(parseSjfQuery(stringifySjfQuery(tree)), tree)
})

test('operators, Unicode identifiers, escaped literals and strict comparisons', () => {
  for (const text of [
    '姓名 prefix-match "ab"', '姓名 SUFFIX-MATCH "cD"', '姓名 include "BC"',
    'age >= -2.5', 'age < 3e2', 'age <= 25', 'age != 24', 'age > 10', 'empty = null',
    'quote = "a\\"b and () {}"', 'age != "25"',
  ]) assert.ok(matchesSjfQuery({ 姓名: 'Abcd', age: 25, empty: null, quote: 'a"b and () {}' }, parseSjfQuery(text)), text)
  assert.equal(matchesSjfQuery({ age: '20' }, parseSjfQuery('age > 10')), false)
  assert.equal(matchesSjfQuery({}, parseSjfQuery('student.name = null')), false)
})

test('IN and NOT IN round-trip with grouping, escapes and column permissions', () => {
  const defs = [{ column: 'age', supports: [SJFQuery.IN, SJFQuery.Between] },
    { column: 'student.name', supports: [SJFQuery.NOT_IN] }]
  const node = SJFQuery.parse('(age IN(14, 16, 18) or age between 20 and 23) AND student.name NOT   IN ("A,B", "a\\"b")', defs)
  assert.deepEqual(node.children[0].children[0].value, [14, 16, 18])
  assert.equal(SJFQuery.stringify(node), 'SJF-Query { ((age in (14, 16, 18) or age between 20 and 23) and student.name not in ("A,B", "a\\"b")) }')
  assert.deepEqual(SJFQuery.parse(SJFQuery.stringify(node), defs), node)
  assert.ok(SJFQuery.test({ age: 21, student: { name: '小明' } }, node))
  assert.ok(!SJFQuery.test({ age: 16, student: { name: 'a,b' } }, node))
  assert.throws(() => SJFQuery.parse('age NOT IN (18)', defs), /不支持/)
  assert.throws(() => SJFQuery.parse('student.name IN ("小明")', defs), /不支持/)
})

test('membership follows equality for types, missing fields, null and repeated values', () => {
  const include = SJFQuery.parse('v in (null, true, 16, "Hi", "Hi", "")')
  const exclude = SJFQuery.parse('v not in (null, true, 16, "Hi", "Hi", "")')
  for (const [v, expected] of [[null, true], [true, true], [16, true], ['HI', true], ['', true],
    ['16', false], [false, false], [undefined, false], ['H', false]]) {
    assert.equal(SJFQuery.test({ v }, include), expected)
    assert.equal(SJFQuery.test({ v }, exclude), !expected)
  }
  assert.ok(SJFQuery.test({}, exclude))
  assert.ok(SJFQuery.test({ v: 2 }, SJFQuery.parse('v in (2)')))
})

test('membership rejects empty lists, incomplete values and expressions inside lists', () => {
  for (const expr of ['in ()', 'not in (1,)', 'in (1,,2)', 'in (,1)', 'in (1 2)', 'in 1', 'notin (1)',
    'in (1', 'in ((1))', 'in (foo)', 'in (1 or 2)', 'in (1e999)', 'in [1,2]', 'not in ("x", false) bad']) {
    assert.throws(() => SJFQuery.parse('age ' + expr), SyntaxError, expr)
  }
  assert.throws(() => SJFQuery.stringify({ type: 'rule', field: 'age', operator: 'in', value: [] }), SyntaxError)
})

test('invalid fields, syntax and disallowed operators fail before execution', () => {
  for (const text of [
    '', 'SJF-Query {}', 'age = 1 trailing', 'age = 1 or', 'age between 14 or 16',
    'age between 14 and "16"', 'age = 1e500', 'age > null', 'age include 12', '(age > 5',
    'SJF-Query { age = 1', 'age == 1', 'age = "unterminated', 'age = 1; run()', 'age = fetch()',
    'student.name suffix-match "明"', 'privateField = true', 'missing = 2', 'age = 2 and missing = 1',
    '('.repeat(35) + 'age = 2' + ')'.repeat(35), Array(257).fill('age = 1').join(' or '),
  ]) assert.throws(() => parseSjfQuery(text, columns), SyntaxError, text)
  assert.throws(() => parseSjfQuery('student.__proto__.name = 1'), SyntaxError)
  assert.throws(() => parseSjfQuery('student.name > 16', columns), /student.name.*第 14 个字符/)
})

const settle = () => new Promise(resolve => setImmediate(resolve))

test('page loader reports a total, starts on the requested page and keeps the same pageSize on a short last page', async () => {
  const calls = []
  const source = new SJFTableData(async ({ page, pageSize, condition, signal }) => {
    calls.push({ page, pageSize, condition })
    assert.ok(signal instanceof AbortSignal)
    const start = (page - 1) * pageSize
    return { total: 7, rows: Array.from({ length: Math.min(7 - start, pageSize) }, (_, i) => ({ id: start + i })) }
  })
  const condition = SJFQuery.stringify(SJFQuery.parse('age in (16, 17) and city not in ("上海")'))
  const blocks = new GridBlocks(source.query(condition), () => {}, 3, 2, 2)
  blocks.ensure(3, 6)
  await settle()
  assert.equal(blocks.count, 7)
  assert.equal(blocks.complete, true)
  blocks.ensure(6, 7)
  await settle()
  assert.equal(blocks.get(6).id, 6)
  assert.deepEqual(calls, [{ page: 2, pageSize: 3, condition }, { page: 3, pageSize: 3, condition }])
  await source.getRows({ start: 0, end: 3, signal: new AbortController().signal })
  assert.equal(calls.at(-1).condition, '')
})

test('unknown totals, aborted page loads, invalid and empty responses', async () => {
  const blocks = new GridBlocks(new SJFTableData(({ page }) => page === 1 ? [{}, {}] : [{}]), () => {}, 2)
  blocks.ensure(0, 2)
  await settle()
  assert.equal(blocks.count, 4)
  blocks.ensure(2, 4)
  await settle()
  assert.equal(blocks.count, 3)
  assert.equal(blocks.complete, true)
  const empty = new GridBlocks(new SJFTableData(() => ({ total: 0, rows: [] })), () => {}, 5)
  empty.ensure(0, 5)
  await settle()
  assert.equal(empty.count, 0)
  const invalid = new GridBlocks(new SJFTableData(() => ({ total: 20, rows: [{}] })), () => {}, 5)
  invalid.ensure(0, 5)
  await settle()
  assert.ok(invalid.failed(0))
  let request
  const pending = new GridBlocks(new SJFTableData(({ signal }) => new Promise(resolve => { request = { signal, resolve } })), () => {}, 5)
  pending.ensure(0, 1)
  pending.dispose()
  request.resolve({ rows: [], total: 0 })
  await settle()
  assert.ok(request.signal.aborted)
  assert.equal(pending.count, 5)
})
