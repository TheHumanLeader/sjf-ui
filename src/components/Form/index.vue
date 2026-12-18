<template>
  <!-- 原生提交由 Form 本身承载，回归检查 Enter 提交与 submit.prevent。 -->
  <form v-if="props.native" class="sjf-form sjf-form--native" v-bind="attrs" :style="formStyle">
    <slot />
  </form>
  <div v-else v-bind="attrs"
    class="sjf-form"
    :class="{ 'is-box-group': boxGroup, 'sjf-form--cell': inCell }"
    :style="formStyle"
    :data-columns="resolvedColumns"
    :data-label-mode="resolvedLabelOption.mode ?? 'm3'"
    :data-label-align="resolvedLabelOption.align ?? 'left'"
    :data-content-align="resolvedContentAlign"
    :data-error-display="resolvedLabelOption.errorDisplay ?? 'message'"
  >
    <slot />
  </div>
</template>

<script setup vapor lang="ts">
import { computed, provide, useAttrs } from 'vue'
import { getSjfSizeValue, useSjfBaseSize } from '../../core/size'
import { SJF_FORM_CONTEXT_KEY, useSjfFormContext } from './context'
import type { SjfFormProps } from './index'

defineOptions({ inheritAttrs: false })
const attrs = useAttrs()
const props = withDefaults(defineProps<SjfFormProps>(), { cell: undefined })
const parent = useSjfFormContext()
const inCell = computed(() => props.cell ?? parent?.cell.value ?? false)

const globalBaseSize = useSjfBaseSize()
const resolvedColumns = computed(() => Math.max(1, Math.floor(props.columns ?? 1)))
const effectiveSize = computed(() => props.size ?? parent?.size.value ?? globalBaseSize.value)
const resolvedContentAlign = computed(() => props.contentAlign ?? 'left')

const resolvedLabelOption = computed(() => ({
  ...(props.labelOption ?? {}),
  ...(props.labelMode !== undefined ? { mode: props.labelMode } : {}),
  ...(props.labelAlign !== undefined ? { align: props.labelAlign } : {}),
  ...(props.errorDisplay !== undefined ? { errorDisplay: props.errorDisplay } : {}),
  ...(props.size !== undefined && props.labelOption?.size === undefined ? { size: props.size } : {}),
}))

const boxMode = computed(() => {
  const mode = resolvedLabelOption.value.mode ?? 'm3'
  return mode === 'horizontal-box' || mode === 'vertical-box'
})

const boxGroup = computed(() => boxMode.value && (props.gap === undefined || props.gap === 0))
const horizontalBoxGroup = computed(() =>
  boxGroup.value && (resolvedLabelOption.value.mode ?? 'm3') === 'horizontal-box',
)

const gapValue = computed(() => {
  if (horizontalBoxGroup.value) return '0px'
  if (boxGroup.value) {
    return getSjfSizeValue('lineWidth', effectiveSize.value, -1)
  }
  if (props.gap === 0) return '0px'
  return getSjfSizeValue('gap', props.gap ?? effectiveSize.value)
})

const lineWidth = computed(() => getSjfSizeValue('lineWidth', effectiveSize.value, -1))
const radius = computed(() => getSjfSizeValue('radius', effectiveSize.value, -1))

const formStyle = computed(() => ({
  '--sjf-form-columns': String(resolvedColumns.value),
  '--sjf-form-gap': gapValue.value,
  '--sjf-form-line-width': lineWidth.value,
  '--sjf-form-radius': radius.value,
}))

provide(SJF_FORM_CONTEXT_KEY, {
  cell: inCell,
  columns: resolvedColumns,
  size: effectiveSize,
  labelOption: resolvedLabelOption,
  contentAlign: resolvedContentAlign,
  boxGroup,
})
</script>

<style scoped>
.sjf-form:not(.sjf-form--native):not(.sjf-form--cell) {
  min-width: 0;
  display: grid;
  grid-template-columns: repeat(var(--sjf-form-columns), minmax(0, 1fr));
  grid-auto-flow: row;
  align-items: stretch;
  gap: var(--sjf-form-gap);
}

.sjf-form.is-box-group[data-label-mode='horizontal-box'] {
  position: relative;
  overflow: hidden;
  border-radius: var(--sjf-form-radius);
  background: var(--md-sys-color-surface, #fff);
}

.sjf-form.is-box-group[data-label-mode='horizontal-box']::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
  border: var(--sjf-form-line-width) solid var(--md-sys-color-outline-variant, #cac4d0);
  border-radius: inherit;
}

.sjf-form.is-box-group[data-label-mode='horizontal-box']
  :deep(.sjf-label.is-form-box-group .sjf-label__box-label),
.sjf-form.is-box-group[data-label-mode='horizontal-box']
  :deep(.sjf-label.is-form-box-group .sjf-label__box-content) {
  border: 0;
  border-inline-end: var(--sjf-form-line-width) solid var(--md-sys-color-outline-variant, #cac4d0);
  border-block-end: var(--sjf-form-line-width) solid var(--md-sys-color-outline-variant, #cac4d0);
  border-radius: 0;
}

.sjf-form.is-box-group:not([data-label-mode='horizontal-box']) {
  overflow: hidden;
  border: var(--sjf-form-line-width) solid var(--md-sys-color-outline-variant, #cac4d0);
  border-radius: var(--sjf-form-radius);
  background: var(--md-sys-color-outline-variant, #cac4d0);
}
.sjf-form--cell:has(> .sjf-label) {
  display: flex;
  align-items: center;
  min-width: 0;
  min-height: 0;
  container-type: size;
}
.sjf-form--cell > :deep(.sjf-label.is-bare) { flex: 1; height: 100%; }
.sjf-form--cell :deep(.sjf-field),
.sjf-form--cell :deep(.sjf-input__control),
.sjf-form--cell :deep(.sjf-number),
.sjf-form--cell :deep(.sjf-select),
.sjf-form--cell :deep(.sjf-textarea) {
  height: 100%;
  min-height: 0;
  min-width: 0;
}
.sjf-form--cell :deep(.sjf-textarea) { grid-template-rows: minmax(0, 1fr); }
.sjf-form--cell :deep(.sjf-input__native),
.sjf-form--cell :deep(.sjf-native) {
  height: 100%;
  min-height: 0;
  padding: 0 min(var(--sjf-cell-padding, 8px), 12cqw);
  font-size: min(var(--sjf-c-font), 100cqh / 1.5);
  line-height: 1.5;
  text-align: var(--sjf-label-content-align);
}
.sjf-form--cell :deep(.sjf-input__native:focus-visible) { outline: none; }
.sjf-form--cell :deep(.sjf-textarea textarea) {
  padding-block: clamp(0px, (100cqh - 1.5em) / 2, 8px);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  scrollbar-width: thin;
}
.sjf-form--cell :deep(.sjf-select) { padding-right: min(6px, 5cqw); }
.sjf-form--cell :deep(.sjf-select input) { padding-right: 0; }
.sjf-form--cell :deep(.sjf-choice) { margin: auto; min-height: 0; gap: 0; }
.sjf-form--cell :deep(.sjf-choice input) { max-width: 90cqw; max-height: 90cqh; }
</style>
