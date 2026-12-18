import assert from 'node:assert/strict'
import test from 'node:test'
import { scrollbarThumb, clampScroll } from '../src/components/Scrollbar/geometry.ts'
import { setSjfScrollbarDefaults, getSjfScrollbarDefaults } from '../src/components/Scrollbar/index.ts'

test('scrollbar length is proportional and both ends are reachable', () => {
  assert.deepEqual(scrollbarThumb(200, 100, 300, 150, 20), { size: 50, travel: 150, position: 75 })
  assert.deepEqual(scrollbarThumb(200, 100, 0, 0, 20), { size: 200, travel: 0, position: 0 })
  assert.equal(scrollbarThumb(200, 100, 300, -30, 20).position, 0)
  assert.equal(scrollbarThumb(200, 100, 300, 320, 20).position, 150)
})

test('minimum length, tiny tracks and very large logical offsets stay bounded', () => {
  for (const length of [0, 8, 23, 240]) {
    const { size, position, travel } = scrollbarThumb(length, 200, 400_000_000, 400_000_000, 26)
    assert.ok(size >= 0 && size <= length)
    if (length > 1) assert.ok(travel > 0)
    if (length === 240) assert.equal(size, 26)
    assert.equal(position, travel)
    assert.equal(position + size, length)
  }
  assert.equal(clampScroll(-Infinity, 100), 0)
  assert.equal(clampScroll(Infinity, 100), 100)
})

const builtins = { visibility: 'hover', thickness: 10, radius: 3, minThumbSize: 20, reserve: true, animation: true }

test('scrollbars default to animated hover gutters and compact rounded thumbs', () => {
  assert.deepEqual(getSjfScrollbarDefaults(), builtins)
  assert.ok(Object.isFrozen(getSjfScrollbarDefaults()))
})

test('scrollbar global configuration merges incremental updates and supports clearing overrides', () => {
  setSjfScrollbarDefaults({ thickness: 12, reserve: true })
  setSjfScrollbarDefaults({ color: 'var(--custom)', reserve: false })
  assert.deepEqual(getSjfScrollbarDefaults(), { ...builtins, thickness: 12, reserve: false, color: 'var(--custom)' })
  setSjfScrollbarDefaults({ color: undefined, thickness: undefined, reserve: undefined })
  assert.deepEqual(getSjfScrollbarDefaults(), builtins)
  assert.equal(getSjfScrollbarDefaults().color, undefined)
  assert.ok(Object.isFrozen(getSjfScrollbarDefaults()))
})
