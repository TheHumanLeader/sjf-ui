import assert from 'node:assert/strict'
import test from 'node:test'
import { createSjfListNavigation, getSjfListFocusIndex } from '../src/components/List/navigation.ts'

// A deliberately small DOM adapter: the tests exercise the navigation module,
// not a duplicate implementation of its selection or tree traversal rules.
class TestElement {
  constructor(document, classes = [], attributes = {}) {
    this.ownerDocument = document
    this.classes = new Set(classes)
    this.attributes = new Map(Object.entries(attributes))
    this.children = []
    this.parentElement = null
    this.dataset = {}
    this.disabled = false
    this.tabIndex = 0
    this.hasLayout = true
    this.visibility = 'visible'
    this.clicks = 0
    this.scrolls = []
    document.elements.push(this)
  }

  append(...children) {
    for (const child of children) {
      child.parentElement = this
      this.children.push(child)
    }
    return children.at(-1)
  }

  getAttribute(name) { return this.attributes.get(name) ?? null }
  setAttribute(name, value) { this.attributes.set(name, String(value)) }
  removeAttribute(name) { this.attributes.delete(name) }
  getClientRects() { return this.hasLayout ? [{}] : [] }

  querySelectorAll(selector) {
    assert.equal(selector, '.sjf-item', 'DOM adapter only supports the public item selector')
    return this.children.flatMap(child => [
      ...(child.classes.has('sjf-item') ? [child] : []),
      ...child.querySelectorAll(selector),
    ])
  }

  closest(selector) {
    let node = this
    while (node) {
      if (selector === '.sjf-list' && node.classes.has('sjf-list')) return node
      if (selector === '[inert],[hidden],[aria-hidden="true"]'
        && (node.attributes.has('inert') || node.attributes.has('hidden')
          || node.getAttribute('aria-hidden') === 'true')) return node
      node = node.parentElement
    }
    return null
  }

  contains(element) {
    for (let node = element; node; node = node.parentElement) {
      if (node === this) return true
    }
    return false
  }

  focus(options) {
    this.focusOptions = options
    this.ownerDocument.activeElement = this
    this.ownerDocument.onFocus?.({ target: this })
  }

  scrollIntoView(options) { this.scrolls.push(options) }
  click() { this.clicks++; this.onClick?.() }
}

function harness(t, type = 'menu', horizontal = false, options = {}) {
  const previousStyle = globalThis.getComputedStyle
  globalThis.getComputedStyle = element => ({ visibility: element.visibility })
  t.after(() => {
    if (previousStyle) globalThis.getComputedStyle = previousStyle
    else delete globalThis.getComputedStyle
  })
  const document = {
    elements: [],
    activeElement: null,
    getElementById(id) { return this.elements.find(element => element.getAttribute('id') === id) ?? null },
  }
  const root = new TestElement(document, ['sjf-list'])
  const navigation = createSjfListNavigation(() => ({ root, type, horizontal, ...options }))
  document.onFocus = event => { if (root.contains(event.target)) navigation.focusin(event) }

  function item(parent = root, attributes = {}) {
    return parent.append(new TestElement(document, ['sjf-item'], attributes))
  }

  function group(parent = root, id = 'children') {
    return parent.append(new TestElement(document, [], { id, role: 'group' }))
  }

  function key(target, value, modifiers = {}) {
    const event = {
      target,
      key: value,
      defaultPrevented: false,
      preventDefault() { this.defaultPrevented = true },
      ...modifiers,
    }
    navigation.keydown(event)
    return event
  }

  return { document, root, navigation, item, group, key }
}

test('focus index handles empty lists, entry direction, Home/End, wrapping and tree boundaries', () => {
  assert.equal(getSjfListFocusIndex(0, 0, 'ArrowDown'), -1)
  assert.equal(getSjfListFocusIndex(-1, 3, 'ArrowDown'), 0)
  assert.equal(getSjfListFocusIndex(-1, 3, 'ArrowUp'), 2)
  assert.equal(getSjfListFocusIndex(1, 3, 'Home'), 0)
  assert.equal(getSjfListFocusIndex(0, 3, 'End'), 2)
  assert.equal(getSjfListFocusIndex(2, 3, 'ArrowDown'), 0)
  assert.equal(getSjfListFocusIndex(0, 3, 'ArrowUp'), 2)
  assert.equal(getSjfListFocusIndex(2, 3, 'ArrowDown', false, false), 2)
  assert.equal(getSjfListFocusIndex(0, 3, 'ArrowUp', false, false), 0)
  assert.equal(getSjfListFocusIndex(0, 3, 'ArrowRight', true), 1)
  assert.equal(getSjfListFocusIndex(1, 3, 'ArrowDown', true), 1)
  assert.equal(getSjfListFocusIndex(1, 3, 'Enter'), 1)
})

test('menu skips disabled, hidden, inert, CSS-hidden and nested-List items', t => {
  const h = harness(t)
  const first = h.item()
  const disabled = h.item(); disabled.disabled = true
  const hidden = h.item(); hidden.setAttribute('hidden', '')
  const inertGroup = h.group(h.root, 'inert'); inertGroup.setAttribute('inert', '')
  const inert = h.item(inertGroup)
  const ariaGroup = h.group(h.root, 'aria-hidden'); ariaGroup.setAttribute('aria-hidden', 'true')
  const ariaHidden = h.item(ariaGroup)
  const noLayout = h.item(); noLayout.hasLayout = false
  const cssHidden = h.item(); cssHidden.visibility = 'hidden'
  const nested = h.root.append(new TestElement(h.document, ['sjf-list']))
  const nestedItem = h.item(nested)
  const last = h.item()
  h.navigation.sync()

  assert.deepEqual(h.navigation.items(), [first, last])
  for (const node of [disabled, hidden, inert, ariaHidden, noLayout, cssHidden]) assert.equal(node.tabIndex, -1)
  assert.equal(nestedItem.tabIndex, 0, 'outer List must not change the nested List roving index')
  first.focus()
  assert.equal(h.key(first, 'ArrowDown').defaultPrevented, true)
  assert.equal(h.document.activeElement, last)
  assert.equal(last.tabIndex, 0)
  assert.equal(first.tabIndex, -1)
  assert.equal(last.clicks, 0, 'menu arrows move focus without selecting')
  assert.deepEqual(last.scrolls.at(-1), { block: 'nearest', inline: 'nearest', behavior: 'instant' })
  h.key(last, 'ArrowDown')
  assert.equal(h.document.activeElement, first)
  assert.equal(h.key(nestedItem, 'ArrowDown').defaultPrevented, false)
})

test('menu Home/End reaches visible boundaries and does not intercept modified or unrelated keys', t => {
  const h = harness(t)
  const first = h.item()
  const middle = h.item()
  const last = h.item()
  middle.focus()
  h.key(middle, 'End')
  assert.equal(h.document.activeElement, last)
  h.key(last, 'Home')
  assert.equal(h.document.activeElement, first)
  for (const modifiers of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }, { shiftKey: true }]) {
    assert.equal(h.key(first, 'ArrowDown', modifiers).defaultPrevented, false)
    assert.equal(h.document.activeElement, first)
  }
  assert.equal(h.key(first, 'Enter').defaultPrevented, false)
  assert.equal(h.key(first, 'ArrowRight').defaultPrevented, false)
  const alreadyHandled = h.key(first, 'ArrowDown', { defaultPrevented: true })
  assert.equal(alreadyHandled.defaultPrevented, true)
  assert.equal(h.document.activeElement, first)
})

test('horizontal Tabs arrows select the next enabled tab, with Home/End and one roving stop', t => {
  const h = harness(t, 'tabs', true)
  const first = h.item()
  const disabled = h.item(); disabled.disabled = true
  const last = h.item()
  first.dataset.active = 'true'
  for (const tab of [first, last]) {
    tab.onClick = () => {
      first.dataset.active = String(tab === first)
      last.dataset.active = String(tab === last)
    }
  }
  h.navigation.sync()
  first.focus()
  h.key(first, 'ArrowRight')
  assert.equal(h.document.activeElement, last)
  assert.equal(last.clicks, 1)
  assert.equal(last.dataset.active, 'true')
  assert.equal(disabled.clicks, 0)
  assert.deepEqual([first, disabled, last].map(tab => tab.tabIndex), [-1, -1, 0])
  assert.equal(h.key(last, 'ArrowDown').defaultPrevented, false)
  h.key(last, 'Home')
  assert.equal(first.clicks, 1)
  h.key(first, 'End')
  assert.equal(last.clicks, 2)
  h.key(last, 'ArrowRight')
  assert.equal(h.document.activeElement, first)
  assert.equal(first.clicks, 2)
})

test('Tabs sync prefers externally changed active tab when focus has left the List', t => {
  const h = harness(t, 'tabs', true)
  const first = h.item()
  const last = h.item()
  first.dataset.active = 'true'
  first.focus()
  h.document.activeElement = new TestElement(h.document)
  first.dataset.active = 'false'
  last.dataset.active = 'true'
  h.navigation.sync()
  assert.equal(first.tabIndex, -1)
  assert.equal(last.tabIndex, 0)
  assert.notEqual(h.document.activeElement, last, 'external active changes do not steal focus')
})

test('horizontal switchers retain automatic selection without overriding multi-select or ordinary lists', t => {
  const options = { indicator: 'segmented', multiple: false }
  const h = harness(t, 'list', true, options)
  const first = h.item()
  const disabled = h.item(h.root, { 'aria-disabled': 'true' })
  const last = h.item()
  first.focus()
  h.key(first, 'ArrowRight')
  assert.equal(h.document.activeElement, last)
  assert.equal(last.clicks, 1)
  assert.equal(disabled.tabIndex, -1)
  options.indicator = 'underline'
  h.key(last, 'Home')
  assert.equal(first.clicks, 1)
  options.multiple = true
  h.key(first, 'End')
  assert.equal(h.document.activeElement, last)
  assert.equal(last.clicks, 1)
  options.multiple = false
  options.indicator = 'fill'
  h.key(last, 'Home')
  assert.equal(h.document.activeElement, first)
  assert.equal(first.clicks, 1)
})

test('the table tool rail keeps its own handled keys and nested inputs keep their caret keys', t => {
  const h = harness(t, 'tabs')
  const first = h.item()
  const last = h.item()
  first.focus()
  h.key(first, 'End', { defaultPrevented: true })
  assert.equal(h.document.activeElement, first)
  assert.equal(last.clicks, 0)
  const input = h.root.append(new TestElement(h.document))
  input.focus()
  assert.equal(h.key(input, 'Home').defaultPrevented, false)
  assert.equal(h.document.activeElement, input)
  assert.equal(first.clicks, 0)
})

test('a nested List mounted inside a closed Collapse has a Tab entry as soon as it opens', t => {
  const h = harness(t, 'list')
  const collapse = new TestElement(h.document, [], { inert: '' })
  collapse.append(h.root)
  const first = h.item()
  const last = h.item()
  h.navigation.sync()
  assert.deepEqual(h.navigation.items(), [])
  collapse.removeAttribute('inert')
  assert.deepEqual([first.tabIndex, last.tabIndex], [0, -1])
  first.focus()
  h.key(first, 'ArrowDown')
  assert.equal(h.document.activeElement, last)
})

test('the indicator keeps disabled selections but never tracks hidden branches or a nested List', t => {
  const h = harness(t, 'tree')
  const nested = h.root.append(new TestElement(h.document, ['sjf-list']))
  h.item(nested).dataset.active = 'true'
  const branch = h.group()
  const selected = h.item(branch)
  selected.disabled = true
  selected.dataset.active = 'true'
  const peer = h.item()
  assert.equal(h.navigation.sync(), selected)
  assert.equal(selected.tabIndex, -1)
  assert.equal(peer.tabIndex, 0)
  branch.setAttribute('inert', '')
  assert.equal(h.navigation.sync(), undefined)
})

test('Tree arrows enter visible children and find the nearest parent without changing selection', t => {
  const h = harness(t, 'tree')
  const parent = h.item(h.root, { 'aria-controls': 'src', 'aria-expanded': 'true' })
  const group = h.group(h.root, 'src')
  const branch = h.item(group, { 'aria-controls': 'components', 'aria-expanded': 'true' })
  const childGroup = h.group(group, 'components')
  const leaf = h.item(childGroup)
  const peer = h.item(group)
  const last = h.item()
  parent.focus()
  h.key(parent, 'ArrowRight')
  assert.equal(h.document.activeElement, branch)
  h.key(branch, 'ArrowRight')
  assert.equal(h.document.activeElement, leaf)
  h.key(leaf, 'ArrowLeft')
  assert.equal(h.document.activeElement, branch, 'leaf returns to the deepest owner, not the root ancestor')
  h.key(branch, 'ArrowDown')
  assert.equal(h.document.activeElement, leaf)
  h.key(leaf, 'ArrowDown')
  assert.equal(h.document.activeElement, peer)
  h.key(peer, 'ArrowLeft')
  assert.equal(h.document.activeElement, parent)
  h.key(parent, 'ArrowLeft', { defaultPrevented: true })
  assert.equal(h.document.activeElement, parent, 'the Item owns a handled expand/collapse request')
  parent.setAttribute('aria-expanded', 'false')
  group.setAttribute('inert', '')
  h.navigation.sync()
  assert.deepEqual(h.navigation.items(), [parent, last])
  for (const child of [branch, leaf, peer]) assert.equal(child.tabIndex, -1)
  h.key(parent, 'ArrowRight')
  assert.equal(h.document.activeElement, parent, 'navigation does not turn expansion into selection')
  assert.equal(parent.clicks, 0)
  parent.setAttribute('aria-expanded', 'true')
  group.removeAttribute('inert')
  h.navigation.sync()
  h.key(parent, 'ArrowRight')
  assert.equal(h.document.activeElement, branch)
  assert.equal([parent, branch, leaf, peer, last].reduce((count, node) => count + node.clicks, 0), 0)
})

test('Tree collapse restores focus to nearest available owner and leaves no hidden tab stop', t => {
  const h = harness(t, 'tree')
  const ancestor = h.item(h.root, { 'aria-controls': 'outer', 'aria-expanded': 'true' })
  const outer = h.group(h.root, 'outer')
  const parent = h.item(outer, { 'aria-controls': 'inner', 'aria-expanded': 'true' })
  const inner = h.group(outer, 'inner')
  const leaf = h.item(inner)
  ancestor.dataset.active = 'true'
  leaf.focus()
  inner.setAttribute('inert', '')
  parent.setAttribute('aria-expanded', 'false')
  h.navigation.sync()
  assert.equal(h.document.activeElement, parent)
  assert.equal(parent.tabIndex, 0)
  assert.equal(ancestor.tabIndex, -1)
  assert.equal(leaf.tabIndex, -1)
})

test('Tree visible traversal clamps at boundaries even for a horizontal composition', t => {
  const h = harness(t, 'tree', true)
  const first = h.item()
  const disabled = h.item(); disabled.disabled = true
  const last = h.item()
  first.focus()
  h.key(first, 'ArrowUp')
  assert.equal(h.document.activeElement, first)
  h.key(first, 'End')
  assert.equal(h.document.activeElement, last)
  h.key(last, 'ArrowDown')
  assert.equal(h.document.activeElement, last)
  h.key(last, 'Home')
  assert.equal(h.document.activeElement, first)
  assert.equal(first.clicks + last.clicks, 0)
})

test('Tree rejects aria-controls groups outside its own root or lacking group semantics', t => {
  const h = harness(t, 'tree')
  const external = new TestElement(h.document, [], { id: 'external', role: 'group' })
  const unrelated = h.item(external)
  const parent = h.item(h.root, { 'aria-controls': 'external', 'aria-expanded': 'true' })
  const leaf = h.item()
  parent.focus()
  h.key(parent, 'ArrowRight')
  assert.equal(h.document.activeElement, parent)
  const ordinaryDiv = h.group(h.root, 'ordinary')
  ordinaryDiv.removeAttribute('role')
  h.item(ordinaryDiv)
  parent.setAttribute('aria-controls', 'ordinary')
  h.key(parent, 'ArrowRight')
  assert.equal(h.document.activeElement, parent)
  leaf.focus()
  h.key(leaf, 'ArrowLeft')
  assert.equal(h.document.activeElement, leaf)
  assert.equal(unrelated.tabIndex, 0, 'unrelated DOM is untouched')
})

test('navigation with an absent root and an empty or fully disabled List is safe', t => {
  const absent = createSjfListNavigation(() => ({ root: null, type: 'menu', horizontal: false }))
  absent.sync()
  assert.deepEqual(absent.items(), [])
  const h = harness(t)
  h.navigation.sync()
  assert.deepEqual(h.navigation.items(), [])
  const disabled = h.item(); disabled.disabled = true
  h.navigation.sync()
  assert.equal(disabled.tabIndex, -1)
  assert.equal(h.key(disabled, 'ArrowDown').defaultPrevented, false)
})
