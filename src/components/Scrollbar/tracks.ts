import { nextTick, watchEffect } from 'vue'
import { virtualScrollRange } from '../../core/virtual'
import { SJF_SCROLLBAR_DEFAULTS, getSjfScrollbarDefaults, type SjfScrollbarConfig, type SjfScrollbarInstance, type SjfScrollbarOptions } from './index'
import { scrollbarThumb } from './geometry'
import './style.css'

type Axis = 'x' | 'y'
const attributes = ['axis', 'visibility', 'reserve', 'animation', 'thickness', 'radius',
  'min-thumb-size', 'color', 'hover-color', 'track-color']

function readAttributes(el: HTMLElement): SjfScrollbarOptions {
  const result: SjfScrollbarOptions = {}
  for (const key of attributes) {
    const value = el.getAttribute(key)
    if (value === null) continue
    const name = key.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
    if (key === 'reserve' || key === 'animation') result[key] = !/^(false|0|off)$/i.test(value)
    else if (['thickness', 'radius', 'min-thumb-size'].includes(key)) {
      if (value.trim() && Number.isFinite(+value)) Object.assign(result, { [name]: +value })
    } else if (value) Object.assign(result, { [name]: value })
  }
  return result
}

function merge(...sources: SjfScrollbarOptions[]) {
  const result: SjfScrollbarOptions & typeof SJF_SCROLLBAR_DEFAULTS = { ...SJF_SCROLLBAR_DEFAULTS }
  for (const source of sources) {
    for (const [key, value] of Object.entries(source))
      if (value !== undefined) Object.assign(result, { [key]: value })
  }
  return result
}

export function attachTracks(el: HTMLElement, api: SjfScrollbarInstance, options: SjfScrollbarConfig,
  local: SjfScrollbarConfig, read: () => void, resize: () => void) {
  const signal = new AbortController()
  const listen = { signal: signal.signal }
  const origin = document.createElement('div')
  origin.className = 'sjf-scrollbar-origin'
  origin.setAttribute('aria-hidden', 'true')
  const layer = document.createElement('div')
  layer.className = 'sjf-scrollbar'
  origin.append(layer)
  let disposed = false
  let frame = 0
  let config = merge()
  let base: SjfScrollbarOptions = {}
  let inside = false, keyboard = false, touch = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let drag: { axis: Axis; pointer: number; grab: number } | undefined
  let w = 0, h = 0, thickness = config.thickness
  const ownsTabindex = !el.hasAttribute('tabindex')
  if (ownsTabindex) el.tabIndex = 0
  let extraRight = 0, extraBottom = 0, initialized = false
  const style = el.style
  const saved = new Map<string, string>()
  function variable(name: string, value: string) {
    if (!saved.has(name)) saved.set(name, style.getPropertyValue(name))
    if (style.getPropertyValue(name) !== value) style.setProperty(name, value)
  }
  // Tracks are siblings of the host. The browser retains the original children,
  // scroll position, focus, keyboard handling and native scroll event target.
  function track(axis: Axis) {
    const rail = document.createElement('div')
    const thumb = document.createElement('div')
    rail.className = 'sjf-scrollbar__track is-' + axis
    thumb.className = 'sjf-scrollbar__thumb'
    rail.append(thumb)
    layer.append(rail)
    const y = axis === 'y'
    let geometry = scrollbarThumb(0, 0, 0, 0, 0)
    let max = 0
    function coordinate(event: PointerEvent) {
      const box = rail.getBoundingClientRect()
      return y ? (event.clientY - box.top) * rail.clientHeight / box.height
        : (event.clientX - box.left) * rail.clientWidth / box.width
    }
    function move(event: PointerEvent) {
      if (event.pointerId !== drag?.pointer || drag.axis !== axis || !geometry.travel) return
      const target = (coordinate(event) - drag.grab) / geometry.travel * max
      api.scrollTo(y ? { top: target } : { left: target })
    }
    function stop(event: PointerEvent) {
      if (drag?.pointer !== event.pointerId) return
      drag = undefined
      rail.classList.remove('is-active')
      paint()
    }
    rail.addEventListener('pointerdown', event => {
      if (event.button || drag || !geometry.travel) return
      event.preventDefault()
      rail.setPointerCapture(event.pointerId)
      const hit = coordinate(event) - geometry.position
      drag = { axis, pointer: event.pointerId, grab: hit >= 0 && hit <= geometry.size ? hit : geometry.size / 2 }
      rail.classList.add('is-active')
      move(event)
    }, listen)
    rail.addEventListener('pointermove', move, listen)
    rail.addEventListener('pointerup', stop, listen)
    rail.addEventListener('pointercancel', stop, listen)
    rail.addEventListener('lostpointercapture', stop, listen)
    return (show: boolean, cross: number, viewport: number, limit: number) => {
      rail.classList.toggle('is-visible', show)
      if (!show) return
      rail.style[y ? 'bottom' : 'right'] = cross + 'px'
      max = limit
      geometry = scrollbarThumb((y ? h : w) - cross, viewport, max, y ? api.top : api.left,
        Math.max(1, config.minThumbSize))
      thumb.style[y ? 'height' : 'width'] = geometry.size + 'px'
      thumb.style.transform = (y ? 'translateY(' : 'translateX(') + geometry.position + 'px)'
    }
  }
  const x = track('x'), y = track('y')
  function paint() {
    const mode = config.visibility
    const always = mode === 'always'
    const fits = api.scrollWidth <= w && api.scrollHeight <= h
    const visible = (always || !fits) && mode !== 'hidden' &&
      (mode !== 'hover' || inside || keyboard || touch || !!drag)
    const maxX = Math.max(0, api.scrollWidth - el.clientWidth)
    const maxY = Math.max(0, api.scrollHeight - el.clientHeight)
    const showX = visible && config.axis !== 'y' && (always || maxX > 0)
    const showY = visible && config.axis !== 'x' && (always || maxY > 0)
    const gapX = showY ? thickness + 4 : 0
    const gapY = showX ? thickness + 4 : 0
    x(showX, gapX, el.clientWidth, maxX)
    y(showY, gapY, el.clientHeight, maxY)
    variable('--sjf-scrollbar-right', (config.reserve ? gapX : 0) + 'px')
    variable('--sjf-scrollbar-bottom', (config.reserve ? gapY : 0) + 'px')
  }

  function refresh() {
    if (disposed || !el.isConnected || !el.parentElement) return
    if (!initialized) {
      // Vapor applies dynamic attributes after invoking the directive.
      configure()
      initialized = true
      const original = getComputedStyle(el)
      extraRight = parseFloat(original.borderRightWidth) || 0
      extraBottom = parseFloat(original.borderBottomWidth) || 0
      if (extraRight || extraBottom) {
        el.setAttribute('data-sjf-preserve-border', '')
        variable('--sjf-scrollbar-pad-right', original.paddingRight)
        variable('--sjf-scrollbar-pad-bottom', original.paddingBottom)
      } else el.setAttribute('data-sjf-gutter', '')
    }
    if (origin.parentElement !== el.parentElement) el.parentElement.append(origin)
    const box = el.getBoundingClientRect()
    const anchor = origin.getBoundingClientRect()
    const sx = anchor.width || 1, sy = anchor.height || 1
    w = Math.round(box.width / sx) - el.clientLeft - extraRight
    h = Math.round(box.height / sy) - el.clientTop - extraBottom
    layer.style.left = ((box.left - anchor.left) / sx + el.clientLeft) + 'px'
    layer.style.top = ((box.top - anchor.top) / sy + el.clientTop) + 'px'
    layer.style.width = Math.max(0, w) + 'px'
    layer.style.height = Math.max(0, h) + 'px'
    resize()
    if (!el.hasAttribute('data-sjf-ready')) el.setAttribute('data-sjf-ready', '')
    paint()
  }
  function schedule() {
    if (!disposed && !frame) frame = requestAnimationFrame(() => { frame = 0; refresh() })
  }
  function configure() {
    config = merge(base, readAttributes(el))
    thickness = Math.max(1, config.thickness)
    el.setAttribute('data-sjf-scrollbar', config.axis ?? 'both')
    variable('--sjf-scrollbar-duration', config.animation === false ? '0ms' : 'var(--sjf-motion-enter, 220ms)')
    layer.style.setProperty('--sjf-scrollbar-duration', style.getPropertyValue('--sjf-scrollbar-duration'))
    layer.style.setProperty('--sjf-scrollbar-size', thickness + 'px')
    layer.style.setProperty('--sjf-scrollbar-radius', Math.max(0, config.radius) + 'px')
    layer.style.setProperty('--sjf-scrollbar-color', config.color ?? '')
    layer.style.setProperty('--sjf-scrollbar-hover', config.hoverColor ?? '')
    layer.style.setProperty('--sjf-scrollbar-track', config.trackColor ?? '')
    schedule()
  }
  const unwatch = watchEffect(() => {
    base = merge(getSjfScrollbarDefaults(), options, local)
    configure()
  })
  function enter() { inside = true; paint() }
  function leave(e: PointerEvent) {
    if (e.relatedTarget instanceof Node && (el.contains(e.relatedTarget) || layer.contains(e.relatedTarget))) return
    inside = false
    paint()
  }
  function reveal() {
    touch = true
    clearTimeout(timer)
    timer = setTimeout(() => { touch = false; paint() }, 900)
    paint()
  }
  function wheel(event: WheelEvent) {
    if (event.ctrlKey || event.defaultPrevented || !event.cancelable) return
    const horizontal = event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)
    if (event.currentTarget === el &&
      (!api.virtual || horizontal || virtualScrollRange(api.scrollHeight, api.viewportHeight).scale === 1)) return
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? el.clientHeight : 1
    const delta = (horizontal ? event.deltaX || event.deltaY : event.deltaY) * unit
    const before = horizontal ? api.left : api.top
    api.scrollBy(horizontal ? { left: delta } : { top: delta })
    if (before !== (horizontal ? api.left : api.top)) event.preventDefault()
  }
  for (const target of [el, layer]) {
    target.addEventListener('pointerenter', enter, listen)
    target.addEventListener('pointerleave', leave, listen)
    target.addEventListener('wheel', wheel, { ...listen, passive: false })
  }
  el.addEventListener('pointerdown', event => { if (event.pointerType === 'touch') reveal() }, listen)
  el.addEventListener('focusin', e => { keyboard = (e.target as HTMLElement).matches(':focus-visible'); paint() }, listen)
  el.addEventListener('focusout', () => { keyboard = false; paint() }, listen)
  el.addEventListener('scroll', () => {
    read()
    if (touch) reveal()
  }, { ...listen, passive: true })
  el.addEventListener('keydown', event => {
    if (event.target !== el || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
    keyboard = true
    paint()
    if (!api.virtual || virtualScrollRange(api.scrollHeight, api.viewportHeight).scale === 1) return
    const row = api.virtual.itemHeight, step = el.clientHeight
    const keys: Record<string, number> = {
      ArrowDown: row, ArrowUp: -row, PageDown: step, PageUp: -step,
      ' ': event.shiftKey ? -step : step, Home: -Infinity, End: Infinity,
    }
    if (!Object.hasOwn(keys, event.key)) return
    event.preventDefault()
    api.scrollBy({ top: keys[event.key] })
  }, listen)

  const observer = new ResizeObserver(schedule)
  function observeSize() {
    observer.disconnect()
    observer.observe(el)
    if (el.parentElement) observer.observe(el.parentElement)
    for (const child of el.children) observer.observe(child)
  }
  const mutations = new MutationObserver(records => {
    if (records.some(record => record.type === 'attributes')) configure()
    if (records.some(record => record.type === 'childList')) observeSize()
    schedule()
  })
  mutations.observe(el, { attributes: true, attributeFilter: attributes, childList: true })
  window.addEventListener('resize', schedule, listen)
  window.addEventListener('scroll', event => {
    if (event.target !== el && event.target instanceof Element && event.target.contains(el)) schedule()
  }, { ...listen, capture: true, passive: true })
  el.addEventListener('load', schedule, { ...listen, capture: true })
  void nextTick(() => {
    if (disposed) return
    observeSize()
    refresh()
  })
  return {
    refresh, paint,
    dispose() {
      disposed = true
      signal.abort()
      observer.disconnect()
      mutations.disconnect()
      unwatch()
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      origin.remove()
      if (ownsTabindex && el.tabIndex === 0) el.removeAttribute('tabindex')
      el.removeAttribute('data-sjf-scrollbar')
      el.removeAttribute('data-sjf-preserve-border')
      el.removeAttribute('data-sjf-gutter')
      el.removeAttribute('data-sjf-ready')
      for (const [name, value] of saved) style.setProperty(name, value)
    },
  }
}
