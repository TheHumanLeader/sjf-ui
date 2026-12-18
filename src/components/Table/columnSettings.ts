import type { SjfTableLeaf, SjfTableGroup } from './index'
import type { ColumnPath, Heading } from './model'

export type Pin = SjfTableLeaf['pinned']
export type Placement = 'before' | 'inside' | 'after'

// Only keep an ancestor's vertical line when another sibling follows it.
export function treeGuides(items: readonly Pick<ColumnItem, 'id' | 'level'>[]) {
  const result = new Map<string, string[]>()
  const following: boolean[] = []
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i]
    following.length = item.level + 1
    const parts = Array.from({ length: item.level }, (_, depth) => {
      const more = following[depth + 1]
      if (depth + 1 === item.level) return more ? 'fork' : 'end'
      return more ? 'line' : 'blank'
    })
    result.set(item.id, parts)
    following[item.level] = true
  }
  return result
}
export interface ColumnItem extends Heading {
  id: string
  pin: Pin
  width: number
  checked: boolean
  partial: boolean
}
export type ColumnAction = { type: 'only'; fields: Set<string> } | ItemAction
type ItemAction =
  | { type: 'move'; item: ColumnItem; target: ColumnItem; placement: Placement }
  | { type: 'pin'; item: ColumnItem; pin: Pin }
  | { type: 'width'; item: ColumnItem; width?: number }
  | { type: 'toggle' | 'ungroup' | 'lift'; item: ColumnItem }
  | { type: 'create' | 'rename'; item: ColumnItem; title: string }

export function columnItems(paths: ColumnPath[], levels: Map<number, Heading>[], hidden: Set<string>, width: (col: SjfTableLeaf) => number) {
  const items: ColumnItem[] = []
  paths.forEach(({ column, groups }, index) => {
    for (let level = 0; level <= groups.length; level++) {
      const span = levels[level].get(index)!
      if (span.start !== index) continue
      const fields = paths.slice(span.start, span.end)
      const count = fields.filter(p => !hidden.has(p.column.field)).length
      items.push({ ...span, id: (span.leaf ? 'col:' : 'group:' + level + ':') + column.field,
        pin: column.pinned, width: width(column), checked: count === fields.length, partial: !!count && count < fields.length })
    }
  })
  return items
}

// The tree is stored as ordered leaf paths. A group operation replaces a contiguous
// prefix of each affected path, retaining the subgroups and all hidden descendants.
export function editPaths(paths: ColumnPath[], action: ItemAction): ColumnPath[] {
  const { item } = action
  const { start, end, level } = item
  const result = paths.slice()
  const range = paths.slice(start, end)
  if (!range.length) return paths
  if (action.type === 'move') {
    const { target, placement } = action
    if (target.start >= start && target.end <= end && target.level >= level) return paths
    if (placement === 'inside' && target.leaf) return paths
    const parent = paths[target.start].groups.slice(0, target.level + Number(placement === 'inside'))
    const moved = range.map(p => ({
      column: { ...p.column, pinned: target.pin },
      groups: [...parent, ...p.groups.slice(level)],
    }))
    result.splice(start, range.length)
    const at = placement === 'before' ? target.start : target.end
    result.splice(at >= end ? at - range.length : at, 0, ...moved)
    return result
  }
  if (action.type === 'pin') {
    for (let i = start; i < end; i++) result[i] = {
      ...paths[i], column: { ...paths[i].column, pinned: action.pin },
    }
    const zone = (pin: Pin) => pin === 'left' ? -1 : pin === 'right' ? 1 : 0
    return result.sort((a, b) => zone(a.column.pinned) - zone(b.column.pinned))
  }
  const group: SjfTableGroup = { title: 'title' in action ? action.title.trim() : '', children: [] }
  for (let i = start; i < end; i++) {
    const groups = [...paths[i].groups]
    if (action.type === 'create' && group.title) groups.splice(level, 0, group)
    else if (action.type === 'rename' && group.title && !item.leaf) groups[level] = group
    else if (action.type === 'ungroup' && !item.leaf) groups.splice(level, 1)
    else if (action.type === 'lift' && level) groups.splice(level - 1, 1)
    else return paths
    result[i] = { ...paths[i], groups }
  }
  return result
}
