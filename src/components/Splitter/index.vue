<template>
  <div
    class="sjf-splitter"
    :class="{ 'is-vertical': props.vertical, 'is-resizing': drag }"
    :style="style"
  >
    <template v-for="(name, index) in names" :key="name">
      <div
        :id="id + '-' + index"
        class="sjf-splitter__panel"
        :style="{ flexGrow: sizes[index] }"
      >
        <slot :name="name" :index="index" :size="sizes[index]">
          <slot :index="index" :size="sizes[index]" />
        </slot>
      </div>
      <div
        v-if="index < names.length - 1"
        class="sjf-splitter__handle"
        :class="{ 'is-active': drag?.index === index }"
        role="separator"
        :tabindex="disabled ? -1 : 0"
        :aria-disabled="disabled"
        :aria-label="`调整第 ${index + 1} 块面板`"
        :aria-controls="id + '-' + index"
        :aria-orientation="props.vertical ? 'horizontal' : 'vertical'"
        :aria-valuemin="minimum"
        :aria-valuemax="sizes[index] + sizes[index + 1] - minimum"
        :aria-valuenow="sizes[index]"
        @pointerdown="startDrag($event, index)"
        @pointermove="moveDrag"
        @pointerup="endDrag"
        @pointercancel="endDrag"
        @lostpointercapture="endDrag"
        @keydown="resizeByKey($event, index)"
      ></div>
    </template>
  </div>
</template>

<script setup vapor lang="ts">
import { computed, shallowRef, useId, watch } from 'vue'
import { useSjfControl, useSjfValue } from '../shared/control'
import type { SjfSplitterProps } from './index'
import { panelSizes, resizePanels } from './layout'

const props = withDefaults(defineProps<SjfSplitterProps>(), { disabled: undefined })
const emit = defineEmits<{ 'update:modelValue': [sizes: number[]] }>()
const { style, disabled } = useSjfControl(props)
const id = 'sjf-splitter-' + useId()
const model = useSjfValue<readonly number[]>(
  () => props.modelValue,
  value => emit('update:modelValue', [...value]),
  [],
)
const names = computed(() => {
  const panels = props.panels ?? (props.modelValue?.length || 2)
  if (typeof panels !== 'number') return panels
  if (!Number.isSafeInteger(panels) || panels < 1) return []
  return Array.from({ length: panels }, (_, i) => 'panel-' + (i + 1))
})
const minimum = computed(() => {
  const count = names.value.length
  if (!count) return 0
  const fallback = Math.min(5, 50 / count)
  const value = props.minSize ?? fallback
  return Number.isFinite(value) ? Math.max(0, Math.min(value, 100 / count)) : fallback
})
const sizes = computed(() => panelSizes(names.value.length, model.value, minimum.value))

interface Drag {
  pointer: number
  index: number
  handle: HTMLElement
  start: number
  initial: number[]
  percentPerPixel: number
}
const drag = shallowRef<Drag>()

function coordinate(event: PointerEvent) {
  return props.vertical ? event.clientY : event.clientX
}

function direction(handle: HTMLElement) {
  return !props.vertical && getComputedStyle(handle).direction === 'rtl' ? -1 : 1
}

function startDrag(event: PointerEvent, index: number) {
  if (disabled.value || drag.value || event.button !== 0 || !event.isPrimary) return
  const handle = event.currentTarget as HTMLElement
  const axis = props.vertical ? 'height' : 'width'
  const before = handle.previousElementSibling!.getBoundingClientRect()[axis]
  const after = handle.nextElementSibling!.getBoundingClientRect()[axis]
  if (before + after <= 0) return

  event.preventDefault()
  handle.focus({ preventScroll: true })
  handle.setPointerCapture(event.pointerId)
  const initial = sizes.value
  drag.value = {
    pointer: event.pointerId,
    index,
    handle,
    start: coordinate(event),
    initial,
    percentPerPixel: direction(handle) * (initial[index] + initial[index + 1]) / (before + after),
  }
}

function moveDrag(event: PointerEvent) {
  const active = drag.value
  if (!active || active.pointer !== event.pointerId) return
  const delta = (coordinate(event) - active.start) * active.percentPerPixel
  model.value = resizePanels(active.initial, active.index, delta, minimum.value)
}

function endDrag(event?: PointerEvent) {
  const active = drag.value
  if (!active || (event && active.pointer !== event.pointerId)) return
  drag.value = undefined
  if (active.handle.hasPointerCapture(active.pointer)) {
    active.handle.releasePointerCapture(active.pointer)
  }
}

watch([() => props.vertical, () => names.value.length, minimum, disabled], () => endDrag())

function resizeByKey(event: KeyboardEvent, index: number) {
  if (disabled.value || drag.value) return
  const step = direction(event.currentTarget as HTMLElement) * (event.shiftKey ? 10 : 1)
  let delta: number
  switch (event.key) {
    case 'Home': delta = -100; break
    case 'End': delta = 100; break
    case props.vertical ? 'ArrowUp' : 'ArrowLeft': delta = -step; break
    case props.vertical ? 'ArrowDown' : 'ArrowRight': delta = step; break
    default: return
  }
  event.preventDefault()
  model.value = resizePanels(sizes.value, index, delta, minimum.value)
}
</script>

<style scoped>
.sjf-splitter {
  --splitter-cursor: col-resize;
  display: flex;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
}
.sjf-splitter.is-vertical {
  --splitter-cursor: row-resize;
  flex-direction: column;
}
.sjf-splitter.is-resizing {
  cursor: var(--splitter-cursor);
  user-select: none;
}
.sjf-splitter__panel {
  flex-basis: 0;
  min-width: 0;
  min-height: 0;
  overflow: auto;
}
.sjf-splitter__handle {
  position: relative;
  display: grid;
  place-items: center;
  flex: 0 0 max(12px, var(--sjf-c-pd));
  color: var(--md-sys-color-outline);
  cursor: var(--splitter-cursor);
  touch-action: none;
  user-select: none;
}
.sjf-splitter__handle::before,
.sjf-splitter__handle::after {
  content: '';
  position: absolute;
  width: 1px;
  height: 100%;
  background: var(--md-sys-color-outline-variant);
}
.sjf-splitter__handle::after {
  width: 4px;
  height: min(32px, 60%);
  border-radius: 4px;
  background: currentColor;
}
.is-vertical > .sjf-splitter__handle::before {
  width: 100%;
  height: 1px;
}
.is-vertical > .sjf-splitter__handle::after {
  width: min(32px, 60%);
  height: 4px;
}
.sjf-splitter__handle[aria-disabled='true'] {
  cursor: default;
  touch-action: auto;
  opacity: 0.5;
}
.sjf-splitter__handle:not([aria-disabled='true']):is(:hover, :focus-visible, .is-active) {
  color: var(--md-sys-color-primary);
  background: color-mix(in srgb, currentColor 10%, transparent);
}
.sjf-splitter__handle:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: -2px;
}
</style>
