import type { SjfPopoverProps } from '../Popover'
export interface SjfDropdownProps extends Omit<SjfPopoverProps, 'tooltip' | 'popupRole'> {
  menu?: boolean
}
