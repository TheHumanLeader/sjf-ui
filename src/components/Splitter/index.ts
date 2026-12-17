import type { SjfSize } from '../../core/size'

export interface SjfSplitterProps {
  /** Panel count or ordered slot names. Defaults to the model length, then two. */
  panels?: number | readonly string[]
  /** Relative weights on input. Resizing emits percentages excluding the dividers. */
  modelValue?: readonly number[]
  vertical?: boolean
  /** Minimum percentage for each panel. */
  minSize?: number
  disabled?: boolean
  size?: SjfSize
}
