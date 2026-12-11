import type { InjectionKey } from 'vue'
import type { SjfSize } from '../../core/size'

export const dropdownKey: InjectionKey<{
  size: () => SjfSize | undefined
  closeAll: () => void
}> = Symbol('sjf-dropdown')
