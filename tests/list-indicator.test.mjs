import assert from 'node:assert/strict'
import test from 'node:test'
import { getSjfListIndicatorGeometry } from '../src/components/List/indicator.ts'

test('a scaled dropdown uses the preselected first item’s unscaled bounds', () => {
  const origin = { left: 80, top: 100, width: 0.98, height: 0.98 }
  const item = { left: 80, top: 100, width: 139.16, height: 31.36 }

  assert.deepEqual(getSjfListIndicatorGeometry(origin, item), {
    x: 0, y: 0, width: 142, height: 32,
  })
})

test('a scaled dropdown keeps the preselected later item’s fractional offset and size', () => {
  for (const scale of [0.98, 0.993, 1]) {
    const origin = { left: 80, top: 100, width: scale, height: scale }
    const layout = { x: 12.5, y: 34.25, width: 142.625, height: 34.375 }
    const item = {
      left: origin.left + layout.x * scale,
      top: origin.top + layout.y * scale,
      width: layout.width * scale,
      height: layout.height * scale,
    }

    const geometry = getSjfListIndicatorGeometry(origin, item)
    assert.ok(geometry)
    for (const edge of Object.keys(layout)) {
      assert.ok(Math.abs(geometry[edge] - layout[edge]) < 1e-9, `${edge} at scale ${scale}`)
    }
  }
})

test('an origin without layout does not produce invalid indicator styles', () => {
  const hidden = { left: 0, top: 0, width: 0, height: 0 }
  assert.equal(getSjfListIndicatorGeometry(hidden, hidden), null)
})
