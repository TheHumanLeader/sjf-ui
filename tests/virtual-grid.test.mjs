import test from 'node:test'
import assert from 'node:assert/strict'
import { VirtualAxis, virtualScrollRange } from '../src/core/virtual/index.ts'
import { GridBlocks } from '../src/components/Table/blocks.ts'

test('ten million variable-height rows support exact prefix lookup and end scrolling', () => {
  const axis = new VirtualAxis(10_000_000, 40)
  axis.setSize(0, 60)
  axis.setSize(5_000_000, 18)
  axis.setSize(9_999_999, 52)
  assert.equal(axis.getTotalSize(), 400_000_010)
  assert.equal(axis.getIndex(59), 0)
  assert.equal(axis.getIndex(60), 1)
  assert.equal(axis.getIndex(200_000_020), 5_000_000)
  assert.equal(axis.getIndex(200_000_038), 5_000_001)
  assert.equal(axis.getIndex(axis.getTotalSize()), 9_999_999)
  const scroll = virtualScrollRange(axis.getTotalSize(), 440)
  assert.equal(scroll.physical, 8_000_000)
  assert.equal(scroll.toLogical(scroll.physical), scroll.logical)
  assert.equal(scroll.toPhysical(scroll.logical), scroll.physical)
  assert.equal(axis.window(scroll.logical, 440).end, 10_000_000)
})

test('dynamic widths, fractional offsets, overscan and exact viewport boundaries', () => {
  const axis = new VirtualAxis(5, 100)
  axis.setSize(1, 34.5)
  assert.deepEqual(axis.window(100, 34.5, 0), { start: 1, end: 2 })
  assert.deepEqual(axis.window(101, 34.5, 1), { start: 0, end: 4 })
  assert.equal(axis.getOffset(2), 134.5)
  assert.equal(axis.setSize(1, 34.5), false)
  assert.equal(axis.setSize(1, 100), true)
  assert.equal(axis.getTotalSize(), 500)
  assert.throws(() => axis.setSize(-1, 42), RangeError)
  assert.throws(() => axis.setSize(1, 0), RangeError)
  assert.deepEqual(new VirtualAxis(0, 12).window(0, 300), { start: 0, end: 0 })
})

test('appending blocks and collapsing branches retain prefix measurements', () => {
  const axis = new VirtualAxis(3, 1)
  axis.setSize(2, 5)
  axis.grow(10_000_000)
  assert.equal(axis.getIndex(6), 2)
  assert.equal(axis.getOffset(3), 7)
  assert.equal(axis.getOffset(9_999_999), 10_000_003)
  axis.setSize(12, 3)
  const shorter = axis.resized(20, 10)
  assert.equal(shorter.getTotalSize(), 24)
  assert.equal(shorter.getSize(12), 1)
})

test('variable-size index agrees with a linear reference after repeated edits', () => {
  const axis = new VirtualAxis(301, 32)
  const values = Array(301).fill(32)
  for (let i = 0; i < 1000; i++) {
    const index = i * 37 % values.length
    const size = 1 + i * 53 % 197
    values[index] = size
    axis.setSize(index, size)
    const start = values.slice(0, index).reduce((a, b) => a + b, 0)
    assert.equal(axis.getOffset(index), start)
    assert.equal(axis.getIndex(start), index)
    assert.equal(axis.getIndex(start + size - 0.25), index)
  }
})

const settle = () => new Promise(resolve => setImmediate(resolve))
const page = (start, end) => Array.from({ length: end - start }, (_, i) => ({ id: start + i }))

test('requests coalesce, abort on jump and ignore stale data even if fetch ignores abort', async () => {
  const requests = []
  let notifications = 0
  const blocks = new GridBlocks({
    rowCount: 10_000_000,
    getRows: req => new Promise(resolve => requests.push({ ...req, resolve })),
  }, () => notifications++)
  blocks.ensure(0, 14)
  blocks.ensure(2, 18)
  assert.equal(requests.length, 1)
  blocks.ensure(9_999_980, 10_000_000)
  assert.ok(requests[0].signal.aborted)
  for (const request of requests.reverse()) request.resolve(page(request.start, request.end))
  await settle()
  assert.equal(notifications, 1)
  assert.equal(blocks.get(0), undefined)
  assert.equal(blocks.get(9_999_999).id, 9_999_999)
  blocks.dispose()
})

test('an unknown total grows by blocks, stops on a short page and evicts old rows', async () => {
  const blocks = new GridBlocks({
    getRows: ({ start, end }) => page(start, Math.min(7, end)),
  }, () => {}, 3, 2)
  for (let start = 0; start <= 6; start += 3) {
    blocks.ensure(start, start + 1)
    await settle()
  }
  blocks.ensure(6, 7)
  assert.equal(blocks.count, 7)
  assert.equal(blocks.complete, true)
  assert.equal(blocks.get(0), undefined)
  assert.equal(blocks.get(6).id, 6)
})

test('failed blocks wait for retry, short final known block uses exact bounds', async () => {
  let calls = 0
  const blocks = new GridBlocks({ rowCount: 11, getRows: async ({ start, end }) => {
    if (++calls === 1) throw Error('offline')
    return page(start, end)
  } }, () => {}, 10)
  blocks.ensure(10, 11)
  await settle()
  blocks.ensure(10, 11)
  assert.equal(calls, 1)
  assert.equal(blocks.failed(10), true)
  blocks.retry(10)
  await settle()
  assert.deepEqual(blocks.get(10), { id: 10 })
  assert.equal(blocks.failed(10), false)
})
