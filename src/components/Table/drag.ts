import { onBeforeUnmount, shallowRef, type Ref } from 'vue'
import type { Heading } from './model'

export function useHeaderDrag(
  viewport: Ref<HTMLElement | null>,
  levels: () => Map<number, Heading>[],
  canMove: (from: Heading, to: Heading) => boolean,
  commit: (from: Heading, to: Heading, after: boolean) => void,
) {
  const dragging = shallowRef<Heading>()
  const drop = shallowRef<{ target: Heading; after: boolean }>()
  let start: { source: Heading; x: number; id: number; host: HTMLElement } | undefined
  let x = 0, y = 0, frame = 0
  function begin(event: PointerEvent, source: Heading) {
    if (event.button !== 0 || !event.isPrimary || start) return
    const host = (event.currentTarget as HTMLElement).closest<HTMLElement>('.grid-head-scroll')!
    host.setPointerCapture(event.pointerId)
    start = { source, x: event.clientX, id: event.pointerId, host }
  }
  function update() {
    frame = 0
    if (!start || !dragging.value || !viewport.value) return
    const cell = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-head-start]')
    const source = start.source
    const target = cell && start.host.contains(cell)
      ? levels()[Number(cell.dataset.level)]?.get(Number(cell.dataset.headStart)) : undefined
    drop.value = undefined
    if (!cell || !target) return
    if (canMove(source, target) && (source.start >= target.end || source.end <= target.start)) {
      const box = cell.getBoundingClientRect()
      const delta = x - box.left - box.width / 2
      drop.value = { target, after: Math.abs(delta) < 3 ? target.start > source.start : delta > 0 }
    }
    const bounds = start.host.getBoundingClientRect()
    const step = x < bounds.left + 28 ? -14 : x > bounds.right - 28 ? 14 : 0
    if (step) {
      const el = viewport.value, old = el.scrollLeft
      el.scrollLeft += step
      if (el.scrollLeft !== old) frame = requestAnimationFrame(update)
    }
  }
  function track(event: PointerEvent) {
    if (event.pointerId !== start?.id) return
    x = event.clientX
    y = event.clientY
    if (!dragging.value && Math.abs(x - start.x) < 4) return
    dragging.value = start.source
    if (!frame) update()
  }
  function cancel() {
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    dragging.value = drop.value = start = undefined
  }
  function release(event: PointerEvent) {
    if (event.pointerId !== start?.id) return
    const from = dragging.value, to = drop.value
    cancel()
    if (from && to) commit(from, to.target, to.after)
  }
  onBeforeUnmount(cancel)
  return { dragging, drop, begin, track, release, cancel }
}
