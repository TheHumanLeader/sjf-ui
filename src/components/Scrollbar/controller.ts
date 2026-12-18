import { markRaw, shallowRef } from 'vue'
import { virtualScrollRange } from '../../core/virtual'
import { clampScroll } from './geometry'
import { attachTracks } from './tracks'
import type { SjfScrollListener, SjfScrollbarConfig, SjfScrollbarInstance, SjfScrollPosition } from './index'

type Attach = (host: HTMLElement, props: SjfScrollbarConfig) => () => void
const bindings = new WeakMap<SjfScrollbarInstance, Attach>()

export function bindScrollbar(host: HTMLElement, controller: SjfScrollbarInstance, props: SjfScrollbarConfig = {}) {
  const attach = bindings.get(controller)
  if (!attach) throw new TypeError('Expected an SJFScrollbar instance')
  return attach(host, props)
}

export function isScrollbar(value: unknown): value is SjfScrollbarInstance {
  return bindings.has(value as SjfScrollbarInstance)
}

export function createController<T extends object>(view: T, options: SjfScrollbarConfig) {
  const viewport = shallowRef<HTMLElement | null>(null)
  const top = shallowRef(0), left = shallowRef(0)
  const height = shallowRef(0), width = shallowRef(0)
  const scrollWidth = shallowRef(0), scrollHeight = shallowRef(0)
  const listeners = {
    scroll: new Set<SjfScrollListener>(),
    'reach-top': new Set<SjfScrollListener>(),
    'reach-bottom': new Set<SjfScrollListener>(),
  }
  const listen = (name: keyof typeof listeners) => (fn: SjfScrollListener) => {
    listeners[name].add(fn)
    return () => { listeners[name].delete(fn) }
  }
  let local: SjfScrollbarConfig = {}
  let repaint: (() => void) | undefined
  let measure: (() => void) | undefined
  let physical = 0
  let measured = false
  const virtual = () => local.virtual ?? options.virtual
  const range = () => virtualScrollRange(scrollHeight.value, height.value, virtual() ? 8_000_000 : Infinity)
  const maxLeft = () => Math.max(0, scrollWidth.value - width.value)
  function notify(name: keyof typeof listeners) {
    const position = { top: top.value, left: left.value }
    const key = name === 'scroll' ? 'onScroll' : name === 'reach-top' ? 'onReachTop' : 'onReachBottom'
    options[key]?.(position)
    if (options !== local) local[key]?.(position)
    for (const fn of listeners[name]) fn(position)
    if (name !== 'scroll') viewport.value?.dispatchEvent(new CustomEvent(name, { detail: position }))
  }
  function update(y: number, x: number) {
    const old = top.value
    if (old === y && left.value === x) return
    top.value = y
    left.value = x
    repaint?.()
    notify('scroll')
    const max = range().logical
    if (old > 0 && y === 0) notify('reach-top')
    if (old < max && y >= max) notify('reach-bottom')
  }
  function scrollTo(position: Partial<SjfScrollPosition>) {
    const el = viewport.value
    if (!el) return
    // A parent may call scrollTo in onMounted, before the scheduled first frame.
    if (!measured) measure?.()
    const mapping = range()
    const y = clampScroll(position.top ?? top.value, mapping.logical)
    el.scrollTop = mapping.toPhysical(y)
    el.scrollLeft = clampScroll(position.left ?? left.value, maxLeft())
    physical = el.scrollTop
    update(mapping.scale > 1 ? y : physical, el.scrollLeft)
  }
  function read() {
    const el = viewport.value
    if (!el) return
    const mapping = range()
    const y = mapping.scale > 1 && el.scrollTop === physical ? top.value : mapping.toLogical(el.scrollTop)
    physical = el.scrollTop
    update(y, el.scrollLeft)
  }
  function resize() {
    const el = viewport.value!
    measured = true
    height.value = el.clientHeight
    width.value = el.clientWidth
    scrollWidth.value = el.scrollWidth
    const v = virtual()
    scrollHeight.value = v ? v.count * v.itemHeight : el.scrollHeight
    if (v && (top.value > range().logical || Math.abs(range().toPhysical(top.value) - physical) > 0.5))
      scrollTo({ top: top.value })
    else read()
  }
  const api = {
    get viewport() { return viewport.value },
    get top() { return top.value },
    get left() { return left.value },
    get scrollWidth() { return scrollWidth.value },
    get scrollHeight() { return scrollHeight.value },
    get viewportHeight() { return height.value },
    get isAtTop() { return top.value === 0 },
    get isAtBottom() { return top.value >= range().logical },
    get virtual() { return virtual() },
    scrollTo,
    scrollBy(delta: Partial<SjfScrollPosition>) {
      scrollTo({ top: top.value + (delta.top ?? 0), left: left.value + (delta.left ?? 0) })
    },
    scrollToIndex(index: number) {
      const v = virtual()
      if (v) scrollTo({ top: Math.floor(index) * v.itemHeight })
    },
    scrollToTop: () => scrollTo({ top: 0 }),
    scrollToBottom: () => scrollTo({ top: Infinity }),
    refresh: () => measure?.(),
    onScroll: listen('scroll'),
    onReachTop: listen('reach-top'),
    onReachBottom: listen('reach-bottom'),
  } satisfies SjfScrollbarInstance
  const controller = markRaw(Object.defineProperties(view, Object.getOwnPropertyDescriptors(api))) as T & SjfScrollbarInstance
  bindings.set(controller, (el, props) => {
    if (viewport.value || el.$sjf?.scrollbar) throw new Error('Each scrollbar needs its own viewport')
    const namespace = el.$sjf ?? {}
    const ownsNamespace = !el.$sjf
    if (ownsNamespace) Object.defineProperty(el, '$sjf', { configurable: true, value: namespace })
    namespace.scrollbar = controller
    viewport.value = el
    local = props
    physical = el.scrollTop
    top.value = physical
    left.value = el.scrollLeft
    measured = false
    const tracks = attachTracks(el, controller, options, props, read, resize)
    measure = tracks.refresh
    repaint = tracks.paint
    return () => {
      tracks.dispose()
      repaint = measure = undefined
      viewport.value = null
      local = {}
      if (namespace.scrollbar === controller) delete namespace.scrollbar
      if (ownsNamespace && el.$sjf === namespace && !Reflect.ownKeys(namespace).length)
        Reflect.deleteProperty(el, '$sjf')
    }
  })
  return controller
}
