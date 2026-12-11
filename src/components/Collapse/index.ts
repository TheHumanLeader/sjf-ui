import type { SjfSize } from '../../core/size'

export interface SjfCollapseProps {
  size?: SjfSize
  modelValue?: boolean
  label?: string
  disabled?: boolean
}

export interface SjfCollapseTriggerSlot {
  open: boolean
  toggle: () => void
  attrs: { 'aria-expanded': boolean; 'aria-controls': string }
}
