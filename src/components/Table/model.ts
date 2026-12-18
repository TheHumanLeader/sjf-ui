import type { SjfTableColumn, SjfTableLeaf, SjfTableGroup } from './index'

export interface ColumnPath {
  column: SjfTableLeaf
  groups: SjfTableGroup[]
}

export function flattenColumns(definitions: readonly SjfTableColumn[], order: readonly string[], overrides?: Map<string, ColumnPath>) {
  const paths: ColumnPath[] = []
  function walk(items: readonly SjfTableColumn[], groups: SjfTableGroup[], pin?: SjfTableLeaf['pinned']) {
    for (const item of items) {
      const pinned = item.pinned ?? pin
      if ('children' in item) walk(item.children, [...groups, item], pinned)
      else {
        const override = overrides?.get(item.field)
        const side = override ? override.column.pinned : pinned
        paths.push({ column: side === item.pinned ? item : { ...item, pinned: side }, groups: override?.groups ?? groups })
      }
    }
  }
  walk(definitions, [])
  const rank = new Map(order.map((field, i) => [field, i]))
  const zone = (col: SjfTableLeaf) => col.pinned === 'left' ? -1 : col.pinned === 'right' ? 1 : 0
  return paths.sort(({ column: a }, { column: b }) => zone(a) - zone(b)
    || (rank.get(a.field) ?? order.length) - (rank.get(b.field) ?? order.length))
}

export interface Heading {
  title: string
  start: number
  end: number
  level: number
  rows: number
  leaf?: SjfTableLeaf
}

// Index each span by its leaves so a virtual window can start in the middle of a group.
export function buildHeaders(paths: ColumnPath[]) {
  const depth = paths.reduce((n, path) => Math.max(n, path.groups.length + 1), 1)
  const levels = Array.from({ length: depth }, () => new Map<number, Heading>())
  paths.forEach(({ groups, column }, index) => {
    groups.forEach((group, level) => {
      const row = levels[level]
      const last = paths[index - 1]
      if (last?.groups[level] === group && last.column.pinned === column.pinned) {
        const span = row.get(index - 1)!
        span.end = index + 1
        row.set(index, span)
      } else {
        row.set(index, { title: group.title, level, start: index, end: index + 1, rows: 1 })
      }
    })
    levels[groups.length].set(index, { title: column.title, level: groups.length,
      start: index, end: index + 1, rows: depth - groups.length, leaf: column })
  })
  return levels
}

// Keep hidden columns in the persisted order. A drag never changes a column's pinned side.
export function moveColumns(all: SjfTableLeaf[], shown: SjfTableLeaf[], source: Heading, target: Heading, after: boolean) {
  if (source.start < target.end && source.end > target.start) return
  if (shown[source.start].pinned !== shown[target.start].pinned) return
  const moving = new Set(shown.slice(source.start, source.end).map(col => col.field))
  const rest = all.map(col => col.field).filter(field => !moving.has(field))
  const at = rest.indexOf(shown[after ? target.end - 1 : target.start].field)
  rest.splice(at + Number(after), 0, ...moving)
  return rest
}

export function aggregate<T>(columns: SjfTableLeaf[], entries: Iterable<T>, read: (entry: T, field: string) => unknown) {
  const states = columns.filter(col => col.summary).map(col => ({ col, count: 0, total: 0 }))
  for (const entry of entries) {
    for (const state of states) {
      const { field, summary } = state.col
      const raw = read(entry, field)
      if (raw == null || raw === '') continue
      if (summary === 'count') { state.count++; continue }
      const n = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() ? Number(raw) : NaN
      if (!Number.isFinite(n)) continue
      if (summary === 'min') state.total = state.count ? Math.min(state.total, n) : n
      else if (summary === 'max') state.total = state.count ? Math.max(state.total, n) : n
      else state.total += n
      state.count++
    }
  }
  return Object.fromEntries(states.map(({ col, count, total }) => [col.field,
    col.summary === 'count' ? count : col.summary === 'sum' ? total : !count ? null :
      col.summary === 'avg' ? total / count : total]))
}
