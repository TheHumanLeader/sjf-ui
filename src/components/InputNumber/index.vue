<template>
  <FieldShell v-bind="field" :filled="draft !== ''" :focused="focused"
    ><div class="sjf-control sjf-number" :style="style">
      <SJFButton v-if="showButtons" variant="plain"
        type="button"
        aria-label="减少"
        :disabled="disabled || props.readonly || atMin"
        @mousedown.prevent
        @click="step(-1)"
      >
        −
      </SJFButton>
      <input
        v-bind="attrs"
        class="sjf-native"
        type="number"
        :value="draft"
        :min="props.min"
        :max="props.max"
        :step="props.step ?? 1"
        :name="props.name"
        :aria-label="(attrs['aria-label'] as string | undefined) ?? props.label ?? '数值'"
        :aria-invalid="error || undefined"
        :disabled="disabled"
        :readonly="props.readonly"
        :required="required"
        :placeholder="props.placeholder"
        @input="onInput"
        @focus="focused = true"
        @blur="
          () => {
            focused = false
            commit()
          }
        "
        @keydown.enter="!$event.isComposing && commit()"
        @keydown.up.prevent="step(1)"
        @keydown.down.prevent="step(-1)"
      />
      <SJFButton v-if="showButtons" variant="plain"
        type="button"
        aria-label="增加"
        :disabled="disabled || props.readonly || atMax"
        @mousedown.prevent
        @click="step(1)"
      >
        +
      </SJFButton>
    </div></FieldShell
  >
</template>
<script setup vapor lang="ts">
import SJFButton from '../Button/index.vue'
import { computed, ref, useAttrs, watch } from 'vue'
import { useSjfFormContext } from '../Form/context'
import FieldShell from '../shared/FieldShell.vue'
import { useSjfControl, useSjfValue } from '../shared/control'
import { clampSjfNumber, stepSjfNumber } from '../shared/models'
import type { SjfInputNumberProps } from './index'
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<SjfInputNumberProps>(), {
  controls: undefined,
  allowEmpty: true,
  disabled: undefined,
  required: undefined,
  error: undefined,
})
const emit = defineEmits<{
  'update:modelValue': [value: number | null]
  change: [value: number | null]
  draft: [text: string]
}>()
const attrs = useAttrs()
const form = useSjfFormContext()
const showButtons = computed(() => props.controls ?? !form?.cell.value)
const { style, field, disabled, required, error } = useSjfControl(props)
const model = useSjfValue<number | null>(
  () => props.modelValue,
  (value) => {
    emit('update:modelValue', value)
    emit('change', value)
  },
  null,
)
const draft = ref(String(model.value ?? ''))
const focused = ref(false)
watch(model, (value) => {
  draft.value = String(value ?? '')
})
const atMin = computed(
  () => model.value !== null && model.value <= (props.min ?? -Infinity),
)
const atMax = computed(
  () => model.value !== null && model.value >= (props.max ?? Infinity),
)
function onInput(event: Event) {
  const input = event.target as HTMLInputElement
  // Browsers expose an incomplete sign or exponent as an empty value.
  if (input.validity.badInput) return
  draft.value = input.value
  emit('draft', draft.value)
}
function parsedDraft() {
  if (!draft.value.trim()) return props.allowEmpty ? null : model.value
  const n = Number(draft.value)
  return Number.isFinite(n) ? clampSjfNumber(n, props.min, props.max) : model.value
}
function commit() {
  if (disabled.value || props.readonly) return
  const next = parsedDraft()
  if (next !== model.value) model.value = next
  draft.value = String(next ?? '')
}
function step(direction: number) {
  if (disabled.value || props.readonly) return
  const amount =
    Number.isFinite(props.step) && (props.step ?? 0) > 0 ? props.step! : 1
  const next = stepSjfNumber(
    parsedDraft(),
    amount * direction,
    props.min,
    props.max,
  )
  if (next !== model.value) model.value = next
  draft.value = String(next)
}
</script>
<style scoped>
.sjf-number {
  display: flex;
  align-items: center;
  gap: var(--sjf-c-gap);
  width: 100%;
  min-width: 0;
}
.sjf-number input {
  appearance: textfield;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
.sjf-number button {
  display: grid;
  place-items: center;
  min-width: 1.6em;
  min-height: 1.6em;
  border-radius: var(--sjf-c-rd);
  background: var(--md-sys-color-surface-container);
  font-size: 1.2em;
}
.sjf-number input::-webkit-inner-spin-button { appearance: none; }
</style>
