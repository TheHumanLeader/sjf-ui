import type { SjfSize } from '../../core/size'
import type {
  SjfHorizontalAlign,
  SjfLabelErrorDisplay,
  SjfLabelMode,
  SjfLabelOption,
} from '../Label'

export interface SjfFormProps {
  /** Use browser submit semantics for a standalone form. */
  native?: boolean
  /** Fit child controls into an existing table cell. */
  cell?: boolean
  columns?: number
  gap?: SjfSize | 0
  size?: SjfSize
  labelMode?: SjfLabelMode
  labelOption?: SjfLabelOption
  labelAlign?: SjfHorizontalAlign
  contentAlign?: SjfHorizontalAlign
  errorDisplay?: SjfLabelErrorDisplay
}

export interface SjfFormCellOption {
  colSpan?: number
  rowSpan?: number
}
