import assert from 'node:assert/strict'
import test from 'node:test'
import { panelSizes, resizePanels } from '../src/components/Splitter/layout.ts'

test('splitter divides space evenly or normalizes relative panel weights', () => {
  assert.deepEqual(panelSizes(0, [], 5), [])
  assert.deepEqual(panelSizes(1, [], 5), [100])
  assert.deepEqual(panelSizes(4, [], 5), [25, 25, 25, 25])
  assert.deepEqual(panelSizes(3, [1, 2, 1], 5), [25, 50, 25])
  for (const invalid of [[1, 2], [-3, 1, 2, 3], [NaN, 1, 1, 1], [0, 0, 0, 0]]) {
    assert.deepEqual(panelSizes(4, invalid, 5), [25, 25, 25, 25])
  }
})

test('splitter respects minimums for initial layouts and drag limits', () => {
  assert.deepEqual(panelSizes(3, [0, 1, 1], 10), [10, 45, 45])
  assert.deepEqual(panelSizes(2, [1, 3], 50), [50, 50])
  const sizes = Object.freeze([10, 30, 40, 20])
  assert.deepEqual(resizePanels(sizes, 1, -100, 10), [10, 10, 60, 20])
  assert.deepEqual(resizePanels(sizes, 1, 100, 10), [10, 60, 10, 20])
  assert.deepEqual(resizePanels(sizes, 1, 12.5, 10), [10, 42.5, 27.5, 20])
})

test('repeated resizes preserve total space and only move the adjacent pair', () => {
  let sizes = panelSizes(7, [], 5)
  for (let index = 0; index < 6; index++) {
    const next = resizePanels(sizes, index, 7.123, 5)
    assert.ok(Math.abs(next.reduce((a, b) => a + b) - 100) < 1e-9)
    assert.ok(next.every(size => size >= 5))
    for (const [i, size] of sizes.entries()) {
      if (i !== index && i !== index + 1) assert.equal(next[i], size)
    }
    sizes = next
  }
})
