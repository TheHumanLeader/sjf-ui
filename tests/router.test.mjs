import assert from 'node:assert/strict'
import test from 'node:test'
import vue from '@vitejs/plugin-vue'
import { build } from 'vite'

// Use the browser build of Vue so the constructor sees the real Vapor components.
const [bundle] = await build({
  configFile: false,
  plugins: [vue({ features: { vapor: true, optionsAPI: false } })],
  logLevel: 'error',
  build: {
    write: false,
    lib: { entry: 'src/components/Router/index.ts', formats: ['es'] },
  },
})
const entry = bundle.output.find((chunk) => chunk.type === 'chunk' && chunk.isEntry)
const { Router } = await import('data:text/javascript;base64,' + Buffer.from(entry.code).toString('base64'))

const component = {}
const routes = [
  { path: '/draft', component, cache: true },
  { path: '/', component },
  { path: '/preview', component },
]

test('each view has an independent history and stable, read-only routes', () => {
  const view = new Router(routes)
  const other = new Router(routes, { initialPath: '/preview', transition: false })
  assert.equal(view.current.path, '/')
  assert.equal(view.current.cache, false)
  assert.equal(view.push(), view.current)
  const draft = view.push('/draft')
  assert.equal(draft.component, component)
  assert.equal(draft.cache, true)
  assert.equal(view.push('/draft'), draft)
  assert.equal(view.history.length, 2)
  assert.throws(() => { draft.path = '/changed' }, TypeError)
  assert.throws(() => view.history.pop(), TypeError)
  draft.clearCache()
  draft.refresh()
  assert.equal(view.current, draft)
  assert.equal(view.history[1], draft)
  assert.equal(other.current.path, '/preview')
  assert.equal(other.history.length, 1)
})

test('back and forward preserve entries until a new path branches the history', () => {
  const view = new Router(routes)
  assert.equal(view.back(), undefined)
  const draft = view.push('/draft')
  const preview = view.push('/preview')
  assert.equal(view.back(), draft)
  assert.equal(view.historyIndex, 1)
  assert.equal(view.forward(), preview)
  assert.equal(view.forward(), undefined)
  view.back()
  assert.throws(() => view.push('/missing'), RangeError)
  assert.equal(view.current, draft)
  assert.equal(view.history[2], preview)
  view.push('/')
  assert.equal(view.forward(), undefined)
  assert.deepEqual(view.history.map((route) => route.path), ['/', '/draft', '/'])
})

test('route registration and initial path handle missing, empty and duplicate paths', () => {
  const empty = new Router([])
  assert.equal(empty.current, undefined)
  assert.equal(empty.historyIndex, -1)
  assert.deepEqual(empty.history, [])
  assert.equal(new Router([routes[0]]).current.path, '/draft')
  assert.throws(() => new Router(routes, { initialPath: '/missing' }), RangeError)
  assert.throws(() => new Router([routes[0], routes[0]]), TypeError)
  assert.throws(() => new Router([{ path: ' ', component }]), TypeError)
})
