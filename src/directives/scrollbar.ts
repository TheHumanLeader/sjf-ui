import { watch } from 'vue'
import { bindScrollbar, isScrollbar } from '../components/Scrollbar/controller'
import { createScrollbar } from '../components/Scrollbar/factory'
import type { SjfScrollbarConfig, SjfScrollbarInstance } from '../components/Scrollbar'

export type SjfScrollbarDirectiveValue = SjfScrollbarInstance | SjfScrollbarConfig | undefined

// Vapor supplies a getter for a bound value and disposes the returned function with the element.
export function vSjfScrollbar(el: HTMLElement, read?: () => SjfScrollbarDirectiveValue) {
  const fallback = createScrollbar()
  let dispose: (() => void) | undefined
  const stop = watch(() => read?.(), value => {
    dispose?.()
    dispose = isScrollbar(value) ? bindScrollbar(el, value) : bindScrollbar(el, fallback, value)
  }, { immediate: true, flush: 'post' })
  return () => {
    stop()
    dispose?.()
  }
}
export default vSjfScrollbar
