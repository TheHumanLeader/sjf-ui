import { computed } from 'vue'
import { VirtualAxis, virtualScrollRange } from '../../core/virtual'
import type { SjfScrollbarInstance } from './index'

/** A fixed-row window for hosts that do not already have their own layout engine. */
export function useVirtualScroll(bar: SjfScrollbarInstance) {
  const axis = computed(() => {
    if (!bar.virtual) throw new TypeError('useVirtualScroll requires virtual.count and virtual.itemHeight')
    return new VirtualAxis(bar.virtual.count, bar.virtual.itemHeight)
  })
  const mapping = computed(() => virtualScrollRange(axis.value.getTotalSize(), bar.viewportHeight))
  const range = computed(() => axis.value.window(bar.top, bar.viewportHeight,
    Math.max(0, Math.floor(bar.virtual?.overscan ?? 3))))
  const indices = computed<number[]>((previous) => {
    const { start, end } = range.value
    if (previous && previous[0] === start && previous.length === end - start) return previous
    return Array.from({ length: end - start }, (_, i) => start + i)
  })
  const planeStyle = computed(() => ({
    height: Math.min(axis.value.getTotalSize(), mapping.value.physical + bar.viewportHeight) + 'px',
  }))
  const windowStyle = computed(() => ({
    top: Math.round(mapping.value.toPhysical(bar.top)) - bar.top + axis.value.getOffset(range.value.start) + 'px',
  }))
  const rowStyle = computed(() => ({ height: axis.value.estimate + 'px' }))
  return { indices, range, planeStyle, windowStyle, rowStyle }
}
