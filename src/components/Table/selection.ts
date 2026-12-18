import { computed, nextTick, ref, shallowRef } from 'vue'
import { readField } from '../../core/query'
import type { SjfTableKey, SjfTableRow, SjfTableChange, SjfTableLeaf } from './index'

export interface GridEntry {
  key: SjfTableKey
  row: SjfTableRow
  level: number
  detail?: boolean
}

interface Point { r: number; c: number }

export function useGridSelection(options: {
  viewport: () => HTMLElement | null
  rowCount: () => number
  entry: (index: number) => GridEntry | undefined
  columns: () => SjfTableLeaf[]
  reveal: (r: number, c: number) => void
  editable: () => boolean
  change: (changes: SjfTableChange[]) => void
}) {
  const anchor = shallowRef<Point>()
  const cursor = shallowRef<Point>()
  const editing = shallowRef<Point & { entry: GridEntry; kind: 'text' | 'number' | 'checkbox' }>()
  const draft = ref('')
  const message = ref('')
  const edits = new Map<SjfTableKey, Map<string, unknown>>()
  const revision = ref(0)
  const undo: SjfTableChange[][] = []
  const redo: SjfTableChange[][] = []
  const selection = computed(() => {
    const a = anchor.value, b = cursor.value
    return a && b && {
      top: Math.min(a.r, b.r), bottom: Math.max(a.r, b.r),
      left: Math.min(a.c, b.c), right: Math.max(a.c, b.c),
    }
  })
  function value(entry: GridEntry, field: string) {
    void revision.value
    const patch = edits.get(entry.key)
    return patch?.has(field) ? patch.get(field) : readField(entry.row, field)
  }

  function select(r: number, c: number, extend = false, reveal = false) {
    const cols = options.columns()
    if (!cols.length || !options.rowCount()) return
    r = Math.max(0, Math.min(options.rowCount() - 1, r))
    c = Math.max(0, Math.min(cols.length - 1, c))
    if (!extend || !anchor.value) anchor.value = { r, c }
    cursor.value = { r, c }
    message.value = ''
    if (reveal) options.reveal(r, c)
    options.viewport()?.focus({ preventScroll: true })
  }

  function clearSelection() {
    anchor.value = cursor.value = editing.value = undefined
    message.value = ''
  }

  function reset() {
    clearSelection()
    edits.clear()
    undo.length = redo.length = 0
    revision.value++
  }

  const writable = (col: SjfTableLeaf) => col.editable ?? options.editable()

  function editor(col: SjfTableLeaf, entry: GridEntry, previous: unknown) {
    if (col.editor && col.editor !== 'auto') return col.editor
    if (col.parse) return 'text'
    // A cleared numeric cell still uses its source type when reopened.
    const source = previous ?? readField(entry.row, col.field)
    if (typeof source === 'number') return 'number'
    return typeof source === 'boolean' ? 'checkbox' : 'text'
  }

  function start(r: number, c: number, initial?: string, caret?: number | 'end') {
    const entry = options.entry(r), col = options.columns()[c]
    if (!entry || entry.detail || !col || !writable(col)) return
    select(r, c, false, true)
    const previous = value(entry, col.field)
    const kind = editor(col, entry, previous)
    if (kind === 'checkbox') {
      const checked = /^(true|1)$/i.test(String(previous))
      draft.value = String(initial === ' ' ? !checked : checked)
    } else draft.value = initial ?? String(previous ?? '')
    // A number input cannot be initialized with just a sign or decimal point.
    // Keep that first keystroke in a text field, still parsing as a number on commit.
    const partial = kind === 'number' && initial != null && !/^\d$/.test(initial)
    editing.value = { r, c, entry, kind: partial ? 'text' : kind }
    void nextTick(() => {
      const input = options.viewport()?.querySelector<HTMLInputElement | HTMLTextAreaElement>('.sjf-table-editor :is(input:not([type=hidden]),textarea):enabled')
      input?.focus({ preventScroll: true })
      if (initial === undefined && input?.type !== 'checkbox') {
        if (caret === undefined) input?.select()
        else if (input?.type === 'textarea' || input?.type === 'text') {
          const offset = caret === 'end' ? input.value.length : caret
          input.setSelectionRange(offset, offset)
        }
      }
    })
  }

  function apply(batch: SjfTableChange[], record = true) {
    if (!batch.length) return
    for (const change of batch) {
      const patch = edits.get(change.rowKey) ?? new Map()
      patch.set(change.field, change.value)
      edits.set(change.rowKey, patch)
    }
    if (record) {
      undo.push(batch)
      if (undo.length > 100) undo.shift()
      redo.length = 0
    }
    revision.value++
    options.change(batch)
  }

  function changeAt(r: number, c: number, input: string, batch: SjfTableChange[]) {
    const entry = options.entry(r), col = options.columns()[c]
    if (!col || !writable(col) || entry?.detail) return
    if (!entry) throw new Error('请先加载目标行')
    const previous = value(entry, col.field)
    const kind = editor(col, entry, previous)
    if (kind === 'checkbox' && !col.parse && !/^(true|false|1|0)$/i.test(input.trim())) throw new Error('请输入 true、false、1 或 0')
    const next = col.parse ? col.parse(input, entry.row)
      : kind === 'checkbox' ? /^(true|1)$/i.test(input.trim())
      : kind === 'number' ? (input.trim() ? Number(input) : null) : input
    if (typeof next === 'number' && !Number.isFinite(next)) throw new Error('请输入有效数字')
    if (!Object.is(previous, next))
      batch.push({ rowKey: entry.key, field: col.field, previous, value: next })
  }

  function finish(cancel = false) {
    const cell = editing.value
    if (!cell) return true
    const current = options.entry(cell.r)
    // A blur may run before the render watcher when a row is replaced.
    if (!cancel && current?.row === cell.entry.row && current.key === cell.entry.key && !current.detail) {
      const batch: SjfTableChange[] = []
      try {
        changeAt(cell.r, cell.c, draft.value, batch)
      } catch (err) {
        message.value = (err as Error).message
        return false
      }
      apply(batch)
    }
    editing.value = undefined
    message.value = ''
    return true
  }

  function blur() {
    if (!finish()) editing.value = undefined
  }

  function keydown(event: KeyboardEvent) {
    if (event.isComposing || event.defaultPrevented) return
    const key = event.key, ctrl = event.ctrlKey || event.metaKey
    if (editing.value) {
      if (event.shiftKey && key === 'Enter' && event.target instanceof HTMLTextAreaElement) return
      if (!['Enter', 'Escape', 'Tab'].includes(key)) return
      event.preventDefault()
      if (!finish(key === 'Escape')) return
      options.viewport()?.focus({ preventScroll: true })
      if (key === 'Escape') return
    } else if (event.target !== options.viewport()) return
    if (ctrl && ['z', 'y'].includes(key.toLowerCase())) {
      event.preventDefault()
      const back = key.toLowerCase() === 'z' && !event.shiftKey
      const batch = (back ? undo : redo).pop()
      if (batch) {
        apply(back ? batch.map(x => ({ ...x, value: x.previous, previous: x.value })) : batch, false)
        if (back) redo.push(batch)
        else undo.push(batch)
      }
      return
    }
    const { r, c } = cursor.value ?? { r: 0, c: 0 }
    const last = options.columns().length - 1
    const direction = event.shiftKey ? -1 : 1
    let row = r, column = c
    switch (key) {
      case 'ArrowUp': row--; break
      case 'ArrowDown': row++; break
      case 'ArrowLeft': column--; break
      case 'ArrowRight': column++; break
      case 'Home': column = 0; if (ctrl) row = 0; break
      case 'End': column = last; if (ctrl) row = options.rowCount() - 1; break
      case 'Tab':
        if (!cursor.value) return
        column += direction
        if (column < 0 || column > last) {
          row += direction
          if (row < 0 || row >= options.rowCount()) return
          column = column < 0 ? last : 0
        }
        break
      case 'Enter':
        if (!event.defaultPrevented) {
          event.preventDefault()
          start(r, c)
          return
        }
        row += direction
        break
      case 'F2': event.preventDefault(); start(r, c); return
      case 'Escape': clearSelection(); return
      default:
        if (!ctrl && !event.altKey && key.length === 1) {
          event.preventDefault()
          start(r, c, key)
        }
        return
    }
    event.preventDefault()
    if (options.entry(row)?.detail) row += row < r ? -1 : 1
    select(row, column, event.shiftKey && key !== 'Tab' && key !== 'Enter', true)
  }

  function copy(event: ClipboardEvent) {
    const range = selection.value
    if (event.target !== options.viewport() || !range || editing.value || !event.clipboardData) return
    event.preventDefault()
    const columns = options.columns().slice(range.left, range.right + 1)
    const lines = []
    for (let i = range.top; i <= range.bottom; i++) {
      const entry = options.entry(i)
      if (!entry) { message.value = '选区含未加载的数据'; return }
      if (!entry.detail) lines.push(columns.map(col =>
        String(value(entry, col.field) ?? '').replace(/[\t\r\n]/g, ' ')).join('\t'))
    }
    event.clipboardData.setData('text/plain', lines.join('\n'))
  }

  function paste(event: ClipboardEvent) {
    const origin = selection.value
    if (event.target !== options.viewport() || !origin || editing.value || !event.clipboardData) return
    event.preventDefault()
    const batch: SjfTableChange[] = []
    const lines = event.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n')
    try {
      lines.forEach((line, i) => {
        if (origin.top + i >= options.rowCount()) return
        line.split('\t').forEach((v, j) => changeAt(origin.top + i, origin.left + j, v, batch))
      })
    } catch (err) {
      message.value = (err as Error).message
      return
    }
    apply(batch)
    message.value = '已更新 ' + batch.length + ' 个单元格'
  }

  return { cursor, selection, editing, draft, message, value, select, start, finish,
    blur, keydown, copy, paste, clearSelection, reset, writable }
}
