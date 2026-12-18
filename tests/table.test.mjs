import assert from 'node:assert/strict'
import test from 'node:test'
import { aggregate, buildHeaders, flattenColumns, moveColumns } from '../src/components/Table/model.ts'

const leaf = field => ({ field, title: field })
const columns = [
  { ...leaf('id'), pinned: 'left' },
  { title: 'Customer', children: [leaf('name'), leaf('city')] },
  { title: 'Order', children: [
    { title: 'Payment', children: [leaf('amount'), leaf('fee')] },
    leaf('owner'),
  ] },
  { ...leaf('state'), pinned: 'right' },
]
const paths = flattenColumns(columns, [])
const leaves = paths.map(p => p.column)
const levels = buildHeaders(paths)

test('mixed-depth table headings span the remaining rows and survive a mid-group virtual window', () => {
  assert.equal(levels.length, 3)
  assert.equal(levels[0].get(0).rows, 3)
  assert.equal(levels[1].get(1).rows, 2)
  assert.equal(levels[2].get(3).leaf.field, 'amount')
  const order = levels[0].get(4)
  assert.equal(order, levels[0].get(5))
  assert.deepEqual([order.start, order.end], [3, 6])
  assert.equal(levels[2].has(5), false)
  assert.equal(buildHeaders([]).length, 1)
})

test('moving a group preserves leaf order, pinned boundaries and original definitions', () => {
  const order = moveColumns(leaves, leaves, levels[0].get(3), levels[0].get(1), false)
  assert.deepEqual(order, ['id', 'amount', 'fee', 'owner', 'name', 'city', 'state'])
  const moved = flattenColumns(columns, order)
  assert.deepEqual(moved.map(item => item.column.field), order)
  assert.equal(buildHeaders(moved)[0].get(1).title, 'Order')
  assert.equal(moveColumns(leaves, leaves, levels[1].get(1), levels[0].get(0), true), undefined)
  assert.equal(moveColumns(leaves, leaves, levels[0].get(3), levels[1].get(3), false), undefined)
  assert.equal(columns[1].children[0].field, 'name')
})

test('moving a leaf keeps hidden fields and splits noncontiguous group spans', () => {
  const visible = paths.filter(item => item.column.field !== 'owner')
  const rows = buildHeaders(visible)
  const order = moveColumns(leaves, visible.map(item => item.column), rows[1].get(1), rows[2].get(3), true)
  assert.deepEqual(order, ['id', 'city', 'amount', 'name', 'fee', 'owner', 'state'])
  const [groups] = buildHeaders(flattenColumns(columns, order))
  assert.notEqual(groups.get(2), groups.get(4))
  assert.equal(groups.get(2).end, 3)
  assert.equal(groups.get(4).end, 6)
})

test('group pins propagate to children and an override starts a separate span', () => {
  const pinned = flattenColumns([{ title: 'Account', pinned: 'left', children: [
    leaf('name'), { ...leaf('code'), pinned: 'right' }, leaf('email'),
  ] }], [])
  assert.deepEqual(pinned.map(p => p.column.pinned), ['left', 'left', 'right'])
  const [row] = buildHeaders(pinned)
  assert.equal(row.get(0), row.get(1))
  assert.notEqual(row.get(1), row.get(2))
})

test('table aggregates ignore empty or invalid numbers and read the edited value', () => {
  const cols = ['sum', 'avg', 'max', 'min', 'count'].map(summary => ({ ...leaf(summary), summary }))
  const data = [0, -2, null, '7.5', '', 'N/A', 12]
  const result = aggregate(cols, data, raw => raw === 12 ? 4 : raw)
  assert.deepEqual(result, { sum: 9.5, avg: 9.5 / 4, min: -2, max: 7.5, count: 5 })
  assert.deepEqual(aggregate(cols, [], () => 0), { sum: 0, avg: null, min: null, max: null, count: 0 })
})
