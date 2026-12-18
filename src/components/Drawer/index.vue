<template>
  <template v-if="props.contained">
    <!-- 局部遮罩靠事件目标区分内外，检查点击面板不关闭、点击背景关闭。 -->
    <div v-if="model" class="sjf-drawer-mask" :class="{ left: props.side === 'left' }"
      @click.self="props.closeOnBackdrop && dismiss()" @keydown.esc.stop="dismiss">
      <aside v-bind="$attrs" :aria-label="props.title" :style="{ width: panelWidth }">
        <header v-if="props.title || props.closable || slots.actions">
          <strong>{{ props.title }}</strong><slot name="actions" />
          <SJFButton v-if="props.closable" variant="text" size="sm" icon="close" :aria-label="'关闭' + (props.title ?? '抽屉')" @click="dismiss" />
        </header>
        <slot /><slot name="footer" />
      </aside>
    </div>
  </template>
  <ModalShell v-else v-bind="{ ...$attrs, ...modalProps }"
    drawer
    :model-value="model"
    @update:model-value="model = $event"
    @cancel="emit('cancel')"
    ><slot /><template v-if="slots.footer" #footer
      ><slot name="footer" /></template
  ></ModalShell>
</template>
<script setup vapor lang="ts">
import SJFButton from '../Button/index.vue'
import ModalShell from '../shared/ModalShell.vue'
import { useSjfValue } from '../shared/control'
import type { SjfDrawerProps } from './index'
import { computed } from 'vue'
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<SjfDrawerProps>(), {
  modelValue: undefined,
  closable: true,
  closeOnBackdrop: true,
})
const modalProps = computed(() => { const { contained, ...rest } = props; return rest })
const panelWidth = computed(() => typeof props.width === 'number' ? props.width + 'px' : props.width ?? '360px')
function dismiss() {
  if (props.persistent || props.loading) return
  model.value = false
  emit('cancel')
}
const slots = defineSlots<{ actions?: () => unknown; default?: () => unknown; footer?: () => unknown }>()
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  cancel: []
}>()
const model = useSjfValue(
  () => props.modelValue,
  (v) => emit('update:modelValue', v),
  false,
)
</script>
<style scoped>
.sjf-drawer-mask { position: absolute; inset: 0; overflow: hidden; background: color-mix(in srgb, var(--md-sys-color-on-surface) 6%, transparent); }
aside { margin-left: auto; height: 100%; max-width: 100%; box-sizing: border-box; display: flex; flex-direction: column; overflow: hidden; overscroll-behavior: contain; padding: 12px 14px 0; gap: 10px; border-left: 1px solid var(--md-sys-color-outline-variant); box-shadow: -6px 0 22px rgb(0 0 0 / 8%); background: var(--md-sys-color-surface-container-lowest); animation: slide-in var(--sjf-motion-enter) var(--sjf-motion-ease-enter); }
.left aside { margin: 0; border-left: 0; border-right: 1px solid var(--md-sys-color-outline-variant); --from: -100%; }
header { display: flex; align-items: center; gap: 8px; }
strong { font-size: 1.12em; margin-right: auto; }
@keyframes slide-in { from { transform: translateX(var(--from, 100%)); } }
@media (prefers-reduced-motion: reduce) { aside { animation: none; } }
</style>
