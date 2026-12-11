<template>
  <div class="sjf-control sjf-collapse" :style="style">
    <div :id="triggerId" ref="triggerElement" class="sjf-collapse-trigger" @click="toggle">
      <slot name="trigger" :open="open" :toggle="toggle" :attrs="triggerAttrs">
        <slot :open="open" :toggle="toggle" :attrs="triggerAttrs">
          <SJFButton :size="size" :disabled="disabled" v-bind="triggerAttrs" variant="text">
            {{ props.label ?? '展开内容' }}
          </SJFButton>
        </slot>
      </slot>
    </div>
    <div
      :id="panelId"
      ref="panel"
      class="sjf-collapse-region"
      :class="{ open }"
      :inert="!open"
      role="region"
      :aria-labelledby="triggerId"
    >
      <div class="sjf-collapse-content">
        <slot name="content" :open="open" :close="close" />
      </div>
    </div>
  </div>
</template>

<script setup vapor lang="ts">
import { computed, useId, useTemplateRef, watch } from 'vue'
import SJFButton from '../Button/index.vue'
import { useSjfListContext } from '../List/context'
import { useSjfControl, useSjfValue } from '../shared/control'
import type { SjfCollapseProps, SjfCollapseTriggerSlot } from './index'

const props = withDefaults(defineProps<SjfCollapseProps>(), {
  modelValue: undefined,
  disabled: undefined,
})
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()
defineSlots<{
  default?: (props: SjfCollapseTriggerSlot) => unknown
  trigger?: (props: SjfCollapseTriggerSlot) => unknown
  content?: (props: { open: boolean; close: () => void }) => unknown
}>()

const list = useSjfListContext()
const { style, size, disabled } = useSjfControl({
  get size() { return props.size ?? list?.size.value },
  get disabled() { return props.disabled },
})
const open = useSjfValue(() => props.modelValue, (value) => emit('update:modelValue', value), false)
const id = 'sjf-collapse-' + useId()
const triggerId = id + '-trigger'
const panelId = id + '-panel'
const triggerElement = useTemplateRef<HTMLElement>('triggerElement')
const panel = useTemplateRef<HTMLElement>('panel')
const triggerAttrs = computed(() => ({ 'aria-expanded': open.value, 'aria-controls': panelId }))

function toggle(): void {
  if (!disabled.value) open.value = !open.value
}

function close(): void {
  open.value = false
}

watch(disabled, (value) => {
  if (value) close()
})
watch(open, (value) => {
  if (!value && panel.value?.contains(document.activeElement)) {
    triggerElement.value?.querySelector<HTMLElement>('button,input,a[href],[tabindex]')?.focus()
  }
}, { flush: 'sync' })
</script>

<style scoped>
.sjf-collapse {
  min-inline-size: 0;
}
.sjf-collapse-trigger {
  display: flex;
}
.sjf-collapse-region {
  display: grid;
  grid-template-rows: 0fr;
  visibility: hidden;
  transition:
    grid-template-rows var(--sjf-motion-slow) var(--sjf-motion-ease-standard),
    visibility 0s var(--sjf-motion-slow);
}
.sjf-collapse-region.open {
  grid-template-rows: 1fr;
  visibility: inherit;
  transition-delay: 0s;
}
.sjf-collapse-content {
  min-block-size: 0;
  overflow: hidden;
}
</style>
