import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { parse } from '@vue/compiler-sfc'
import { componentCatalog, componentGroups, matchesComponentSearch, resolveDocsRoute } from '../docs/catalog.ts'

const root = new URL('../', import.meta.url)

test('table dropdowns use SJFSelect and the query field supports searching', () => {
  for (const file of ['index.vue', 'QueryGroup.vue', 'ColumnEditor.vue']) {
    const source = fs.readFileSync(new URL('src/components/Table/' + file, root), 'utf8')
    const template = parse(source).descriptor.template.content
    assert.doesNotMatch(template, /<select\b/i, file)
    assert.match(template, /<SJFSelect\b/, file)
    if (file === 'QueryGroup.vue') {
      assert.match(template, /<SJFSelect\b[^>]*aria-label="查询字段"[^>]*\bsearchable\b/)
    }
  }
})

test('all component and documentation SFCs parse with the installed Vapor compiler', () => {
  for (const directory of ['src/components', 'docs']) {
    const base = new URL(directory + '/', root)
    for (const name of fs
      .readdirSync(base, { recursive: true })
      .filter((name) => name.endsWith('.vue'))) {
      const filename = path.join(directory, name)
      const { errors } = parse(
        fs.readFileSync(new URL(name.replaceAll('\\', '/'), base), 'utf8'),
        { filename },
      )
      assert.deepEqual(
        errors.map((error) => String(error)),
        [],
        filename,
      )
    }
  }
})

test('the component catalog has unique routes, live sources, public types and design notes', () => {
  assert.equal(componentCatalog.length, 42)
  assert.ok(componentCatalog.some(entry => entry.name === 'Table'))
  assert.ok(!componentCatalog.some(entry => entry.name === 'DataGrid'))
  assert.equal(new Set(componentCatalog.map((entry) => entry.name)).size, componentCatalog.length)
  assert.equal(new Set(componentCatalog.map((entry) => entry.path)).size, componentCatalog.length)
  const registry = fs.readFileSync(
    new URL('src/components/registry.ts', root),
    'utf8',
  )
  const registration = registry.slice(
    registry.indexOf('export const sjfComponents'),
  )
  for (const entry of componentCatalog) {
    if (entry.name === 'Router') {
      assert.match(entry.code, /new Router\(routes\)/)
      const exports = fs.readFileSync(new URL('src/index.ts', root), 'utf8')
      assert.match(exports, /export \{ Router,.*from '\.\/components\/Router'/)
    } else {
      assert.ok(
        registration.includes('SJF' + entry.name + ','),
        entry.name + ' is globally registered',
      )
      assert.ok(entry.code.includes('SJF' + entry.name), entry.name + ' has a usage example')
    }
    for (const file of ['index.vue', 'index.ts', 'design.md']) {
      assert.ok(
        fs.existsSync(new URL(`src/components/${entry.name}/${file}`, root)),
        entry.name + '/' + file,
      )
    }
    assert.ok(entry.api.length, entry.name + ' has API documentation')
  }
})

test('navigation recipes do not recreate removed public components or discard newer entries', () => {
  const exports = fs.readFileSync(new URL('src/index.ts', root), 'utf8')
  const registry = fs.readFileSync(new URL('src/components/registry.ts', root), 'utf8')
  const listPage = fs.readFileSync(new URL('docs/pages/ListPage.vue', root), 'utf8')
  const componentPage = fs.readFileSync(new URL('docs/pages/ComponentPage.vue', root), 'utf8')
  for (const name of ['Menu', 'Tree', 'Tabs']) {
    assert.ok(!componentCatalog.some(entry => entry.name === name), name)
    assert.doesNotMatch(exports, new RegExp(`components/${name}(?:/|')`))
    assert.doesNotMatch(registry, new RegExp(`\\bSJF${name}\\b`))
    assert.doesNotMatch(componentPage, new RegExp(`\\bSJF${name}\\b`))
    assert.ok(!fs.existsSync(new URL(`src/components/${name}/index.vue`, root)))
    assert.ok(listPage.includes(`id="list-${name.toLowerCase()}"`), name + ' recipe anchor')
  }
  for (const name of ['Router', 'Splitter', 'Scrollbar', 'Table', 'Dropdown']) {
    assert.ok(componentCatalog.some(entry => entry.name === name), name + ' remains available')
  }
  const dropdown = componentCatalog.find(entry => entry.name === 'Dropdown')
  assert.ok(dropdown.api.some(row => row.prop === 'content' && row.type === 'slot'))
  assert.ok(!dropdown.api.some(row => row.prop === 'items'))
  assert.equal(componentGroups.flatMap(group => group.items).length, componentCatalog.length)
})

test('legacy component bookmarks resolve to List sections without losing DataGrid compatibility', () => {
  for (const name of ['menu', 'tree', 'tabs']) {
    const target = { path: '/components/list', section: 'list-' + name }
    assert.deepEqual(resolveDocsRoute('#/components/' + name), target)
    assert.deepEqual(resolveDocsRoute('#/components/list#list-' + name), target)
  }
  assert.deepEqual(resolveDocsRoute('#/components/data-grid'), { path: '/components/table', section: '' })
  assert.deepEqual(resolveDocsRoute('#/components/data-grid#query'), { path: '/components/table', section: 'query' })
  for (const path of ['/', '/components', '/foundations', '/components/router', '/components/splitter', '/components/scrollbar', '/unknown']) {
    assert.deepEqual(resolveDocsRoute('#' + path), { path, section: '' })
  }
  assert.deepEqual(resolveDocsRoute(''), { path: '/', section: '' })
})

test('catalog and sidebar search find List recipes while preserving names, descriptions and paths', () => {
  const list = componentCatalog.find(entry => entry.name === 'List')
  for (const keyword of ['Menu', ' tree ', 'TABS', '菜单', '树形列表', '标签页', '页签']) {
    assert.ok(matchesComponentSearch(list, keyword), keyword)
  }
  for (const entry of componentCatalog) {
    for (const keyword of [entry.name, entry.label, entry.path, entry.name + entry.label, '']) {
      assert.ok(matchesComponentSearch(entry, keyword), entry.name + ': ' + keyword)
    }
  }
  assert.equal(matchesComponentSearch(list, 'nonexistent widget'), false)
  const app = fs.readFileSync(new URL('docs/App.vue', root), 'utf8')
  const catalogPage = fs.readFileSync(new URL('docs/pages/ComponentsPage.vue', root), 'utf8')
  assert.match(app, /matchesComponentSearch\(entry, keyword\)/)
  assert.match(catalogPage, /matchesComponentSearch\(entry, query\.value\)/)
  assert.match(app, /await nextTick\(\)[\s\S]*target\.scrollIntoView/)
  assert.match(app, /<GlobalSettings\b/)
  for (const page of ['RouterPage', 'TablePage', 'ScrollbarPage', 'SplitterPage']) {
    assert.ok(app.includes('<' + page), page)
  }
})
