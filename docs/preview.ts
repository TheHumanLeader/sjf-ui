import { reactive, ref, watch } from 'vue'
import SJFUI from '@/sjfui'
import { SJF_DEFAULT_THEME, readStoredSjfTheme, setSjfTheme } from '@/core/theme'
import { SJF_BUILTIN_SIZE_ORDER, useSjfBaseSize, type SjfBuiltinSize } from '@/core/size'
import type { SjfMotionPreference } from '@/core/motion'
import type { SjfOverlayPlacement, SjfOverlayStrategy } from '@/core/overlay'
import { SJF_SCROLLBAR_DEFAULTS, type SjfScrollbarOptions } from '@/components/Scrollbar'

const storageKey = 'sjf-docs-settings-v1'
const defaultOverlay = { ...SJFUI.getOverlay() }
export const placements = [
  'bottom-start', 'bottom', 'bottom-end', 'top-start', 'top', 'top-end',
  'left-start', 'left', 'left-end', 'right-start', 'right', 'right-end',
] as const satisfies readonly SjfOverlayPlacement[]
export const strategies = ['auto', 'fixed', 'absolute'] as const satisfies readonly SjfOverlayStrategy[]
export const visibilityModes = ['auto', 'hover', 'always', 'hidden'] as const satisfies readonly SjfScrollbarOptions['visibility'][]

function choice<T extends string>(choices: readonly T[], value: unknown, fallback: T): T {
  return choices.find(item => item === value) ?? fallback
}
function numberIn(value: unknown, min: number, max: number, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max ? value : fallback
}

function defaults() {
  return {
    defaultSize: 'nm' as SjfBuiltinSize,
    scrollbar: { ...SJF_SCROLLBAR_DEFAULTS },
    overlay: { ...defaultOverlay },
  }
}

function readSettings() {
  const result = defaults()
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    const bar = data?.scrollbar, overlay = data?.overlay
    result.defaultSize = choice(SJF_BUILTIN_SIZE_ORDER, data?.defaultSize, result.defaultSize)
    result.scrollbar.visibility = choice(visibilityModes, bar?.visibility, result.scrollbar.visibility)
    result.scrollbar.thickness = numberIn(bar?.thickness, 2, 20, result.scrollbar.thickness)
    result.scrollbar.radius = numberIn(bar?.radius, 0, 999, result.scrollbar.radius)
    result.scrollbar.minThumbSize = numberIn(bar?.minThumbSize, 8, 100, result.scrollbar.minThumbSize)
    for (const key of ['reserve', 'animation'] as const) {
      if (typeof bar?.[key] === 'boolean') result.scrollbar[key] = bar[key]
    }
    result.overlay.placement = choice(placements, overlay?.placement, result.overlay.placement)
    result.overlay.strategy = choice(strategies, overlay?.strategy, result.overlay.strategy)
    for (const key of ['offset', 'viewportPadding'] as const) {
      result.overlay[key] = numberIn(overlay?.[key], 0, 48, result.overlay[key])
    }
    for (const key of ['flip', 'shift', 'matchWidth'] as const) {
      if (typeof overlay?.[key] === 'boolean') result.overlay[key] = overlay[key]
    }
  } catch {
    // Keep defaults if storage is unavailable or a saved value is malformed.
  }
  return result
}

function readMotion(): SjfMotionPreference {
  try {
    return choice(['full', 'system', 'reduced'] as const, localStorage.getItem('sjf-docs-motion'), 'full')
  } catch {
    return 'full'
  }
}

export const currentTheme = ref(readStoredSjfTheme())
export const previewMotion = ref(readMotion())
export const settings = reactive(readSettings())

watch(currentTheme, setSjfTheme)
watch(previewMotion, motion => {
  SJFUI.setMotion(motion)
  try { localStorage.setItem('sjf-docs-motion', motion) } catch { /* Optional storage */ }
})
// The Label demo also changes the global size directly.
watch(useSjfBaseSize(), size => {
  settings.defaultSize = choice(SJF_BUILTIN_SIZE_ORDER, size, settings.defaultSize)
})
watch(settings, config => {
  SJFUI.configure(config)
  try { localStorage.setItem(storageKey, JSON.stringify(config)) } catch { /* Optional storage */ }
})

export function resetSettings() {
  currentTheme.value = SJF_DEFAULT_THEME
  previewMotion.value = 'full'
  Object.assign(settings, defaults())
}
