import type { SjfListType, SjfListProps } from './index'

export function getSjfListFocusIndex(current: number, count: number, key: string, horizontal = false, loop = true): number {
  if (count <= 0) return -1
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  const forward = horizontal ? 'ArrowRight' : 'ArrowDown'
  const backward = horizontal ? 'ArrowLeft' : 'ArrowUp'
  if (key !== forward && key !== backward) return current
  if (current < 0) return key === forward ? 0 : count - 1
  const next = current + (key === forward ? 1 : -1)
  return loop ? (next + count) % count : Math.max(0, Math.min(count - 1, next))
}

/** One roving focus model for data-driven and slotted List compositions. */
export function createSjfListNavigation(options: () => {
  root: HTMLElement | null
  type: SjfListType
  horizontal: boolean
  multiple?: boolean
  indicator?: SjfListProps['indicator']
}) {
  let remembered: HTMLButtonElement | null = null
  function selectsOnFocus(): boolean {
    const { type, horizontal, multiple, indicator } = options()
    return !multiple && (type === 'tabs' || (type === 'list' && horizontal
      && (indicator === 'segmented' || indicator === 'underline')))
  }
  function items(): HTMLButtonElement[] {
    const root = options().root
    return root ? Array.from(root.querySelectorAll<HTMLButtonElement>('.sjf-item'))
      .filter(item => item.closest('.sjf-list') === root) : []
  }
  function enabled(item: HTMLButtonElement): boolean {
    return !item.disabled && item.getAttribute('aria-disabled') !== 'true'
  }
  function visible(item: HTMLButtonElement): boolean {
    return !item.closest('[inert],[hidden],[aria-hidden="true"]')
      && item.getClientRects().length > 0 && getComputedStyle(item).visibility !== 'hidden'
  }
  function groupFor(item: HTMLButtonElement): HTMLElement | null {
    const root = options().root
    const id = item.getAttribute('aria-controls')
    const group = id ? item.ownerDocument.getElementById(id) : null
    return root && group && root.contains(group) && group.getAttribute('role') === 'group' ? group : null
  }
  function parentFor(item: HTMLButtonElement, candidates: HTMLButtonElement[]): HTMLButtonElement | undefined {
    // Walk outward so a deep leaf returns to the nearest available parent.
    const parents = new Map<HTMLElement, HTMLButtonElement>()
    for (const candidate of candidates) {
      const group = groupFor(candidate)
      if (group) parents.set(group, candidate)
    }
    for (let node = item.parentElement; node && node !== options().root; node = node.parentElement) {
      const parent = parents.get(node)
      if (parent) return parent
    }
  }
  function sync(): HTMLButtonElement | undefined {
    const all = items()
    const { root } = options()
    const shown = all.filter(visible)
    // A surrounding Collapse can hide the entire List without resizing it.
    // Retain one entry point for when that container opens again.
    const suspended = !shown.length && root?.closest('[inert],[hidden],[aria-hidden="true"]')
    const available = (suspended ? all : shown).filter(enabled)
    const active = root?.ownerDocument.activeElement
    const focused = available.find(item => item === active)
    const selected = available.find(item => item.dataset.active === 'true')
    const previous = remembered && available.includes(remembered) ? remembered : null
    const displaced = remembered && active === remembered && !previous && !suspended ? remembered : null
    const recovered = displaced ? parentFor(displaced, available) : undefined
    const target = focused ?? recovered ?? (selectsOnFocus() ? selected : previous)
      ?? selected ?? previous ?? available[0]
    for (const item of all) {
      const tabIndex = item === target ? 0 : -1
      if (item.tabIndex !== tabIndex) item.tabIndex = tabIndex
    }
    remembered = target ?? null
    if (displaced) target?.focus({ preventScroll: true })
    return shown.find(item => item.dataset.active === 'true')
  }
  function focus(item: HTMLButtonElement | undefined): void {
    if (!item) return
    item.focus({ preventScroll: true })
    item.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
  }
  function focusin(event: FocusEvent): void {
    const item = event.target as HTMLButtonElement
    if (item.closest('.sjf-list') === options().root) sync()
  }
  const availableItems = () => items().filter(item => enabled(item) && visible(item))
  function keydown(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const { type, horizontal } = options()
    const sideways = type !== 'tree' && horizontal
    const treeNavigation = type === 'tree' && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
    const keys = ['Home', 'End', sideways ? 'ArrowRight' : 'ArrowDown', sideways ? 'ArrowLeft' : 'ArrowUp']
    if (!treeNavigation && !keys.includes(event.key)) return
    const available = availableItems()
    const item = available.find(item => item === event.target)
    if (!item) return // Do not intercept keys belonging to a nested control/List.
    event.preventDefault()
    if (treeNavigation) {
      const expanded = item.getAttribute('aria-expanded')
      // Item emits expansion requests separately; focus navigation never selects a branch.
      if (event.key === 'ArrowRight') {
        const group = expanded === 'true' && groupFor(item)
        if (group) focus(available.find(child => group.contains(child)))
      } else if (expanded !== 'true') focus(parentFor(item, available))
      return
    }
    const next = available[getSjfListFocusIndex(available.indexOf(item), available.length, event.key, sideways, type !== 'tree')]
    focus(next)
    if (selectsOnFocus() && next && next !== item) next.click()
  }
  return { sync, focusin, keydown, items: availableItems }
}
