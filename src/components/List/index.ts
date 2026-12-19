import './motion.css'
import './pager.css'
import type { SjfSize } from '../../core/size'

export const SJF_LIST_TYPES = ['list', 'menu', 'tree', 'tabs'] as const

export type SjfListType = (typeof SJF_LIST_TYPES)[number]
export type SjfListRole = 'listbox' | 'menu' | 'tree' | 'tablist'
export type SjfListItemRole = 'option' | 'menuitem' | 'treeitem' | 'tab'
export type SjfListModelValue = unknown | unknown[] | null
export type SjfListItemField = string | ((item: unknown, index: number) => unknown)
export type SjfListItemHeightMode = 'auto' | 'fixed'

export interface SjfListProps {
  modelValue?: SjfListModelValue
  list?: readonly unknown[]
  itemTitle?: SjfListItemField
  itemSubtitle?: SjfListItemField
  itemIcon?: SjfListItemField
  itemValue?: SjfListItemField
  /** Nested rows in tree mode. Defaults to children. */
  itemChildren?: SjfListItemField
  itemDisabled?: SjfListItemField
  itemHeightMode?: SjfListItemHeightMode
  activeColor?: string
  height?: string | number
  horizontal?: boolean
  /** Appearance of the shared selection indicator in horizontal single-select lists. */
  indicator?: 'fill' | 'segmented' | 'underline'
  multiple?: boolean
  size?: SjfSize
  type?: SjfListType
  showTreeLines?: boolean
  ariaLabel?: string
}

export interface SjfListSelectPayload {
  value: unknown
  active: boolean
  item?: unknown
  index?: number
}

export function resolveSjfListItemField(
  item: unknown,
  field: SjfListItemField | undefined,
  index: number,
): unknown {
  if (!field) return undefined
  if (typeof field === 'function') return field(item, index)
  if (!field) return undefined

  return field.split('.').reduce<unknown>((value, key) => {
    if (value === null || typeof value !== 'object') return undefined
    return (value as Record<string, unknown>)[key]
  }, item)
}

export function getSjfListRole(type: SjfListType): SjfListRole {
  const roles: Record<SjfListType, SjfListRole> = {
    list: 'listbox',
    menu: 'menu',
    tree: 'tree',
    tabs: 'tablist',
  }
  return roles[type]
}

export function getSjfListItemRole(type: SjfListType): SjfListItemRole {
  const roles: Record<SjfListType, SjfListItemRole> = {
    list: 'option',
    menu: 'menuitem',
    tree: 'treeitem',
    tabs: 'tab',
  }
  return roles[type]
}
