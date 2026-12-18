import test from 'node:test'
import assert from 'node:assert/strict'
import { buildHeaders, flattenColumns } from '../src/components/Table/model.ts'
import { columnItems, editPaths, treeGuides } from '../src/components/Table/columnSettings.ts'
import { matchesFilter } from '../src/components/Table/filter.ts'

const leaf = field => ({ field, title: field })
const paths = flattenColumns([
  leaf('id'),
  { title: 'orders', children: [
    { title: 'amounts', children: [leaf('net'), leaf('tax')] },
    { title: 'delivery', children: [leaf('city')] },
  ] },
  { ...leaf('state'), pinned: 'right' },
], [])
const items = paths => columnItems(paths, buildHeaders(paths), new Set(['net']), () => 100)
const find = (paths, title) => items(paths).find(node => node.title === title)

test('guide lines stop at the last visible sibling and reconnect after filtering', () => {
  const nodes = items(paths)
  const guides = treeGuides(nodes)
  assert.deepEqual(guides.get('col:id'), [])
  assert.deepEqual(guides.get('col:net'), ['line', 'fork'])
  assert.deepEqual(guides.get('col:tax'), ['line', 'end'])
  assert.deepEqual(guides.get('col:city'), ['blank', 'end'])
  const filtered = treeGuides(nodes.filter(item => ['orders', 'amounts', 'net'].includes(item.title)))
  assert.deepEqual(filtered.get('col:net'), ['blank', 'end'])
  assert.deepEqual(filtered.get('group:1:net'), ['end'])
})

test('tree moves retain nested groups, hidden leaves and fixed zones', () => {
  const amounts = find(paths, 'amounts')
  assert.equal(amounts.partial, true)
  const move = { type: 'move', item: amounts, target: find(paths, 'delivery'), placement: 'inside' }
  const nested = editPaths(paths, move)
  assert.deepEqual(nested.map(p => p.column.field), ['id', 'city', 'net', 'tax', 'state'])
  assert.deepEqual(nested[2].groups.map(g => g.title), ['orders', 'delivery', 'amounts'])
  const pinned = editPaths(nested, { type: 'pin', item: find(nested, 'delivery'), pin: 'left' })
  assert.deepEqual(pinned.map(p => p.column.pinned), ['left', 'left', 'left', undefined, 'right'])
  assert.equal(editPaths(paths, { ...move, target: find(paths, 'tax') }), paths)
})

test('new group, rename, move out and dissolve leave caller definitions intact', () => {
  const created = editPaths(paths, { type: 'create', item: find(paths, 'id'), title: 'key' })
  const named = editPaths(created, { type: 'rename', item: find(created, 'key'), title: 'reference' })
  assert.equal(named[0].groups[0].title, 'reference')
  const lifted = editPaths(named, { type: 'lift', item: find(named, 'city') })
  assert.deepEqual(lifted[3].groups.map(g => g.title), ['orders'])
  const ungrouped = editPaths(lifted, { type: 'ungroup', item: find(lifted, 'amounts') })
  assert.deepEqual(ungrouped[1].groups.map(g => g.title), ['orders'])
  assert.equal(paths[1].groups.length, 2)
  assert.equal(paths[0].groups.length, 0)
})

test('column filters handle numbers, blanks, case-insensitive text and independent conditions', () => {
  assert.ok(matchesFilter('ABC', { operator: 'contains', value: 'b' }))
  assert.ok(matchesFilter('杭州', { operator: 'equals', value: '杭州' }))
  assert.ok(matchesFilter(0, { operator: 'gte', value: '0' }))
  assert.ok(matchesFilter('75', { operator: 'lte', value: '100' }))
  assert.ok(!matchesFilter('', { operator: 'lte', value: '5' }))
  assert.ok(!matchesFilter(null, { operator: 'equals', value: 'null' }))
  assert.ok(!matchesFilter('a', { operator: 'gte', value: '5' }))
})
