import { computed, shallowRef } from 'vue'
import { VirtualAxis } from '../../core/virtual'
import type { SjfTableColumn, SjfTableLeaf } from './index'
import { columnItems, editPaths, type ColumnAction } from './columnSettings'
import { buildHeaders, flattenColumns, moveColumns, type Heading, type ColumnPath } from './model'

export function useGridColumns(read: () => readonly SjfTableColumn[], getWidth: () => number, getLeft: () => number, getOverscan: () => number) {
  const order = shallowRef<string[]>([])
  const hidden = shallowRef(new Set<string>())
  const overrides = shallowRef(new Map<string, ColumnPath>())
  const paths = computed(() => flattenColumns(read(), order.value, overrides.value))
  const all = computed(() => paths.value.map(p => p.column))
  const shown = computed(() => {
    const items = paths.value.filter(p => !hidden.value.has(p.column.field))
    return items.length ? items : paths.value.slice(0, 1)
  })
  const levels = computed(() => buildHeaders(shown.value))
  function move(source: Heading, target: Heading, after: boolean) {
    const next = moveColumns(all.value, layout.value.columns, source, target, after)
    if (next && next.some((field, i) => all.value[i].field !== field)) {
      order.value = next
      return next
    }
  }
  function configureColumn(action: ColumnAction) {
    if (action.type === 'only') {
      if (action.fields.size) hidden.value = new Set(all.value.map(col => col.field).filter(field => !action.fields.has(field)))
      return
    }
    const { item } = action
    if (action.type === 'toggle') {
      const fields = new Set(hidden.value)
      for (const col of all.value.slice(item.start, item.end)) {
        if (item.checked) fields.add(col.field)
        else fields.delete(col.field)
      }
      if (all.value.some(col => !fields.has(col.field))) hidden.value = fields
      return
    }
    if (action.type === 'width') {
      const col = item.leaf
      if (!col) return
      const next = new Map(widths.value)
      if (action.width === undefined) {
        manual.delete(col.field)
        next.delete(col.field)
      } else {
        manual.add(col.field)
        next.set(col.field, limit(col, action.width))
      }
      widths.value = next
      return
    }
    const changed = editPaths(paths.value, action)
    if (changed === paths.value) return
    overrides.value = new Map(changed.map(path => [path.column.field, path]))
    order.value = changed.map(path => path.column.field)
    if (action.type === 'pin' || action.type === 'move') return order.value
  }
  function resetColumns() {
    hidden.value = new Set()
    overrides.value = new Map()
    order.value = []
    reset()
  }
  const widths = shallowRef(new Map<string, number>())
  const manual = new Set<string>()
  const limit = (column: SjfTableLeaf, width: number) =>
    Math.max(column.minWidth ?? 64, Math.min(column.maxWidth ?? 1200, width))

  const columnWidth = (col: SjfTableLeaf) =>
    limit(col, widths.value.get(col.field) ?? (col.width === 'auto' ? 64 : col.width ?? 128))
  const items = computed(() => columnItems(paths.value, buildHeaders(paths.value), hidden.value, columnWidth))
  const layout = computed(() => {
    const columns = shown.value.map(path => path.column)
    const axis = new VirtualAxis(columns.length, 128)
    columns.forEach((col, index) => axis.setSize(index, columnWidth(col)))
    const after = columns.length - columns.filter(col => col.pinned === 'right').length
    const width = Math.max(axis.getTotalSize(), getWidth())
    const left = axis.getOffset(columns.filter(col => col.pinned === 'left').length)
    const right = axis.getTotalSize() - axis.getOffset(after)
    // Avoid obscuring the scrollable area when pinned columns exhaust a narrow viewport.
    const pin = left + right <= getWidth() - 64
    const always = columns.flatMap((col, i) => (col.wrap || (pin && col.pinned)) ? [i] : [])
    const position = (index: number) => axis.getOffset(index) + (index >= after ? width - axis.getTotalSize() : 0)
    return { columns, axis, width, position, pin, always, left: pin ? left : 0, right: pin ? right : 0 }
  })

  // Moving inside a column doesn't change the body window. Group titles still
  // track the exact pixel offset independently in headers below.
  const columnWindow = computed<{ start: number; end: number }>(previous => {
    const next = layout.value.axis.window(getLeft(), getWidth(), getOverscan())
    return previous?.start === next.start && previous.end === next.end ? previous : next
  })
  function visibleColumns(previousCells?: ReturnType<typeof buildCells>) {
    const previous = new Map(previousCells?.map(cell => [cell.index, cell]))
    return buildCells().map(cell => {
      const old = previous.get(cell.index)
      if (old && old.column === cell.column && old.gap === cell.gap && old.pinned === cell.pinned &&
        old.style.width === cell.style.width && old.style.left === cell.style.left &&
        old.style.right === cell.style.right && old.style.textAlign === cell.style.textAlign) return old
      return cell
    })
  }
  const visible = computed(visibleColumns)
  function buildCells() {
    const { columns, axis, width, position, pin, always } = layout.value
    const range = columnWindow.value
    const indices = new Set(always)
    for (let i = range.start; i < range.end; i++) indices.add(i)
    const sorted = [...indices].sort((a, b) => a - b)
    return sorted.map((index, i) => {
      const column = columns[index]
      const pinned = pin ? column.pinned : undefined
      const offset = position(index)
      const previous = sorted[i - 1]
      const gap = offset - (i ? position(previous) + axis.getSize(previous) : 0)
      const style = {
        width: axis.getSize(index) + 'px',
        left: pinned === 'left' ? offset + 'px' : undefined,
        right: pinned === 'right' ? width - offset - axis.getSize(index) + 'px' : undefined,
        textAlign: column.align,
        justifyContent: column.align === 'right' ? 'flex-end' : column.align,
      }
      return { column, index, style, pinned, gap }
    })
  }

  const headers = computed(() => levels.value.map(row => {
    const { columns, axis, width, pin, position, left, right } = layout.value
    const spans = new Set<Heading>()
    for (const cell of visible.value) {
      const span = row.get(cell.index)
      if (span) spans.add(span)
    }
    const items = [...spans]
    let cursor = 0
    return items.map(span => {
      const { start, end, leaf } = span
      const pinned = pin ? columns[start].pinned : undefined
      const offset = position(start)
      const size = axis.getOffset(end) - axis.getOffset(start)
      const gap = offset - cursor
      cursor = offset + size
      // Keep a wide group's title centered over the portion between pinned columns.
      const clipLeft = Math.max(0, getLeft() + left - offset)
      const clipRight = Math.max(0, cursor - (getLeft() + getWidth() - right))
      const center = !leaf && !pinned && size - clipLeft - clipRight > 24
      return { span, pinned, gap, style: {
        width: size + 'px',
        height: span.rows * 100 + '%',
        paddingLeft: center ? clipLeft + 11 + 'px' : undefined,
        paddingRight: center ? clipRight + 11 + 'px' : undefined,
        left: pinned === 'left' ? offset + 'px' : undefined,
        right: pinned === 'right' ? width - offset - size + 'px' : undefined,
        justifyContent: !leaf ? 'center' : leaf.align === 'right' ? 'flex-end' : leaf.align,
      } }
    })
  }))

  function measure(root: HTMLElement) {
    const updates = new Map(widths.value)
    let changed = false
    root.querySelectorAll<HTMLElement>('[data-measure-col]').forEach(el => {
      const index = Number(el.dataset.measureCol)
      const col = layout.value.columns[index]
      if (!col || col.width !== 'auto' || manual.has(col.field)) return
      // A full-width form field follows the column, so measuring it would grow the column on every pass.
      if (el.classList.contains('sjf-form--cell') && el.querySelector(':scope > .sjf-label')) return
      const current = updates.get(col.field) ?? layout.value.axis.getSize(index)
      const controls = el.previousElementSibling
      const extra = controls instanceof HTMLElement ? controls.offsetWidth : 0
      const width = limit(col, el.scrollWidth + extra + 24)
      if (width > current) {
        updates.set(col.field, width)
        changed = true
      }
    })
    if (changed) widths.value = updates
  }

  function resize(index: number, width: number) {
    const column = layout.value.columns[index]
    manual.add(column.field)
    widths.value = new Map(widths.value).set(column.field, limit(column, width))
  }
  function reset() {
    manual.clear()
    widths.value = new Map()
  }
  let drag: { index: number; start: number; width: number; pointer: number } | undefined
  function startResize(event: PointerEvent, index: number) {
    if (event.button !== 0) return
    const handle = event.currentTarget as HTMLElement
    handle.setPointerCapture(event.pointerId)
    drag = { index, start: event.clientX, width: layout.value.axis.getSize(index), pointer: event.pointerId }
  }
  function moveResize(event: PointerEvent) {
    if (!drag || drag.pointer !== event.pointerId) return
    resize(drag.index, drag.width + event.clientX - drag.start)
  }
  function endResize() { drag = undefined }

  return { layout, visible, headers, levels, all, shown, items, move, configureColumn, resetColumns,
    measure, reset, resize, startResize, moveResize, endResize }
}
