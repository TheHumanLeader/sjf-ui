import { shallowRef, type DefineVaporComponent } from 'vue'

export interface SjfScrollbarOptions {
  axis?: 'x' | 'y' | 'both'
  animation?: boolean
  /** Visible thumb thickness in CSS pixels. */
  thickness?: number
  radius?: number
  minThumbSize?: number
  color?: string
  hoverColor?: string
  trackColor?: string
  visibility?: 'auto' | 'hover' | 'always' | 'hidden'
  reserve?: boolean
}

export interface SjfScrollbarVirtual {
  count: number
  itemHeight: number
  overscan?: number
}

export type SjfScrollListener = (position: SjfScrollPosition) => void

export interface SjfScrollbarConfig extends SjfScrollbarOptions {
  target?: HTMLElement | null
  virtual?: SjfScrollbarVirtual
  onScroll?: SjfScrollListener
  onReachTop?: SjfScrollListener
  onReachBottom?: SjfScrollListener
}

export interface SjfScrollbarInstance {
  readonly viewport: HTMLElement | null
  readonly top: number
  readonly left: number
  readonly scrollWidth: number
  readonly scrollHeight: number
  readonly viewportHeight: number
  readonly isAtTop: boolean
  readonly isAtBottom: boolean
  readonly virtual?: SjfScrollbarVirtual
  scrollTo(position: Partial<SjfScrollPosition>): void
  scrollBy(delta: Partial<SjfScrollPosition>): void
  scrollToIndex(index: number): void
  scrollToTop(): void
  scrollToBottom(): void
  refresh(): void
  onScroll(fn: SjfScrollListener): () => void
  onReachTop(fn: SjfScrollListener): () => void
  onReachBottom(fn: SjfScrollListener): () => void
}

export type SjfScrollbarComponent = DefineVaporComponent<SjfScrollbarConfig> & SjfScrollbarInstance
export type SjfScrollbarProps = SjfScrollbarConfig
export interface SjfElementContext {
  scrollbar?: SjfScrollbarInstance
}

declare global {
  interface HTMLElement {
    readonly $sjf?: SjfElementContext
  }
}

export interface SjfScrollPosition {
  top: number
  left: number
}

type ScrollbarDefaults = Required<Pick<SjfScrollbarOptions,
  'visibility' | 'thickness' | 'radius' | 'minThumbSize' | 'reserve' | 'animation'>>

export const SJF_SCROLLBAR_DEFAULTS = Object.freeze<ScrollbarDefaults>({
  visibility: 'hover',
  thickness: 10,
  radius: 3,
  minThumbSize: 20,
  reserve: true,
  animation: true,
})

const defaults = shallowRef<Readonly<SjfScrollbarOptions>>(SJF_SCROLLBAR_DEFAULTS)

export function setSjfScrollbarDefaults(options: SjfScrollbarOptions) {
  const next = { ...defaults.value, ...options }
  for (const key of Object.keys(options) as (keyof SjfScrollbarOptions)[]) {
    if (options[key] === undefined) delete next[key]
  }
  defaults.value = Object.freeze({ ...SJF_SCROLLBAR_DEFAULTS, ...next })
}

export function getSjfScrollbarDefaults() {
  return defaults.value
}
