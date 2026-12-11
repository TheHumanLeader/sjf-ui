<template>
  <SJFPopover
    ref="popover"
    v-bind="popoverProps"
    v-model="open"
    :size="size()"
    :placement="props.placement ?? (parent ? 'right-start' : 'bottom-start')"
    :popup-role="props.menu ? 'menu' : 'dialog'"
  >
    <template v-if="slots.default || slots.trigger" #trigger="binding">
      <slot name="trigger" v-bind="binding">
        <slot v-bind="binding" />
      </slot>
    </template>
    <template #default="{ close }">
      <slot name="content" :close="close" :closeAll="closeAll" />
    </template>
  </SJFPopover>
</template>

<script setup vapor lang="ts">
import { computed, inject, provide, useTemplateRef } from 'vue'
import SJFPopover from '../Popover/index.vue'
import type { SjfPopoverTriggerSlot } from '../Popover'
import { useSjfListContext } from '../List/context'
import { useSjfValue } from '../shared/control'
import { dropdownKey } from './context'
import type { SjfDropdownProps } from './index'

const props = withDefaults(defineProps<SjfDropdownProps>(), {
  modelValue: undefined,
  disabled: undefined,
})
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()
const slots = defineSlots<{
  default?: (props: SjfPopoverTriggerSlot) => unknown
  trigger?: (props: SjfPopoverTriggerSlot) => unknown
  content?: (props: { close: () => void; closeAll: () => void }) => unknown
}>()

const parent = inject(dropdownKey, null)
const list = useSjfListContext()
const popover = useTemplateRef<{ focusTrigger: () => void }>('popover')
const open = useSjfValue(() => props.modelValue, (value) => emit('update:modelValue', value), false)
const popoverProps = computed(() => ({
  title: props.title,
  label: props.label,
  trigger: props.trigger,
  disabled: props.disabled,
}))
const size = () => props.size ?? list?.size.value ?? parent?.size()

function closeAll(): void {
  open.value = false
  if (parent) parent.closeAll()
  else popover.value?.focusTrigger()
}

provide(dropdownKey, { size, closeAll })
</script>
