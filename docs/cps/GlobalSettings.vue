<template>
  <SJFDrawer title="SJFUI 全局设置" size="nm" :width="432" :model-value="modelValue"
    @update:model-value="emit('update:modelValue', $event)">
    <div class="global-settings" v-sjf-scrollbar axis="y" :reserve="false" visibility="hover" thickness="5">
      <p class="hint">修改即时生效，保存在当前浏览器。组件单独指定的属性优先。</p>
      <section>
        <h3><SJFIcon name="palette" size="sm" />外观</h3>
        <div class="palette" role="group" aria-label="主题色">
          <SJFButton v-for="theme in themes" :key="theme.name" variant="plain"
            class="swatch" :aria-pressed="currentTheme === theme.name" @click="currentTheme = theme.name">
            <span :style="{ background: theme.colors.primary, color: theme.colors['on-primary'] }">
              <SJFIcon v-if="currentTheme === theme.name" name="check" size="mn" />
            </span>{{ theme.label }}
          </SJFButton>
        </div>
        <div class="line"><span>默认尺寸</span><small>控件高度 {{ getSjfSizeValue('controlHeight', settings.defaultSize) }}</small></div>
        <SJFList horizontal indicator="segmented" size="nm" aria-label="默认尺寸" v-model="settings.defaultSize">
          <SJFItem v-for="size in SJF_BUILTIN_SIZE_ORDER" :key="size" :title="size" :value="size" />
        </SJFList>
        <div class="line">
          <span>动画</span>
          <SJFList horizontal indicator="segmented" size="nm" aria-label="动画偏好" v-model="previewMotion">
            <SJFItem title="完整" value="full" />
            <SJFItem title="跟随系统" value="system" />
            <SJFItem title="减少" value="reduced" />
          </SJFList>
        </div>
      </section>

      <section>
        <h3><SJFIcon name="swap_vert" size="sm" />滚动条</h3>
        <SJFList horizontal indicator="segmented" size="nm" aria-label="滚动条显示方式" v-model="settings.scrollbar.visibility">
          <SJFItem v-for="mode in visibilityModes" :key="mode" :title="modes[mode]" :value="mode" />
        </SJFList>
        <div class="line"><span>滑块粗细</span><small>{{ settings.scrollbar.thickness }} px</small></div>
        <SJFSlider size="nm" v-model="settings.scrollbar.thickness" label="滑块粗细" :label-option="bare" :min="2" :max="20" />
        <div class="preview">
          <div class="sample" v-sjf-scrollbar axis="y" role="region" aria-label="滚动条预览">
            <div v-for="(name, i) in samples" :key="name">
              <SJFIcon name="description" size="mn" />{{ name }}<small>{{ (i + 1) * 8 }} KB</small>
            </div>
          </div>
        </div>
        <div v-for="item in barNumbers" :key="item.key" class="line">
          <span>{{ item.label }} <small>px</small></span>
          <SJFInputNumber v-model="settings.scrollbar[item.key]" size="nm" :label-option="bare"
            :aria-label="item.label" :min="item.min" :max="item.max" :allow-empty="false" />
        </div>
        <div v-for="item in barSwitches" :key="item.key" class="line">
          <span>{{ item.label }}</span>
          <SJFSwitch v-model="settings.scrollbar[item.key]" :aria-label="item.label"
            :label-option="bare" size="nm" on-text="" off-text="" />
        </div>
      </section>

      <section>
        <h3><SJFIcon name="layers" size="sm" />浮层</h3>
        <div class="line">
          <span>默认位置</span>
          <SJFSelect aria-label="默认位置" size="nm" :label-option="bare" :options="placementOptions" v-model="settings.overlay.placement" />
        </div>
        <div class="line">
          <span>定位策略</span>
          <SJFSelect aria-label="定位策略" size="nm" :label-option="bare" :options="strategyOptions" v-model="settings.overlay.strategy" />
        </div>
        <div v-for="item in overlayNumbers" :key="item.key" class="line">
          <span>{{ item.label }} <small>px</small></span>
          <SJFInputNumber v-model="settings.overlay[item.key]" size="nm" :label-option="bare"
            :aria-label="item.label" :min="0" :max="48" :allow-empty="false" />
        </div>
        <div v-for="item in overlaySwitches" :key="item.key" class="line">
          <span>{{ item.label }}</span>
          <SJFSwitch v-model="settings.overlay[item.key]" :aria-label="item.label"
            :label-option="bare" size="nm" on-text="" off-text="" />
        </div>
      </section>
      <section v-if="showCode" ref="codeSection">
        <h3><SJFIcon name="code" size="sm" />当前配置</h3>
        <pre><code>{{ configCode }}</code></pre>
      </section>
    </div>
    <template #footer>
      <SJFButton size="nm" icon="restart_alt" variant="text" class="reset" @click="resetSettings">恢复默认</SJFButton>
      <SJFButton size="nm" icon="code" variant="tonal" :aria-expanded="showCode" @click="toggleCode">{{ showCode ? '收起代码' : '配置代码' }}</SJFButton>
      <SJFButton size="nm" @click="emit('update:modelValue', false)">完成</SJFButton>
    </template>
  </SJFDrawer>
</template>

<script setup vapor lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { SJF_THEME_PRESETS } from '@/core/theme'
import { getSjfSizeValue, SJF_BUILTIN_SIZE_ORDER } from '@/core/size'
import SJFButton from '@/components/Button/index.vue'
import SJFDrawer from '@/components/Drawer/index.vue'
import SJFIcon from '@/components/Icon/index.vue'
import SJFInputNumber from '@/components/InputNumber/index.vue'
import SJFItem from '@/components/Item/index.vue'
import SJFList from '@/components/List/index.vue'
import SJFSelect from '@/components/Select/index.vue'
import SJFSlider from '@/components/Slider/index.vue'
import SJFSwitch from '@/components/Switch/index.vue'
import { vSjfScrollbar } from '@/directives/scrollbar'
import { settings, currentTheme, previewMotion, placements, strategies, visibilityModes, resetSettings } from '../preview'

defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [open: boolean] }>()
const bare = { bare: true }
const themes = Object.values(SJF_THEME_PRESETS)
const modes = { auto: '自动', hover: '悬停', always: '常显', hidden: '隐藏' }
const samples = ['项目清单', '交付计划', '版本记录', '需求文档', '验收报告', '会议纪要']
const barNumbers = [
  { key: 'radius', label: '滑块圆角', min: 0, max: 999 },
  { key: 'minThumbSize', label: '最小滑块长度', min: 8, max: 100 },
] as const
const barSwitches = [
  { key: 'reserve', label: '占用内容空间' },
  { key: 'animation', label: '显隐与占位动画' },
] as const
const placementOptions = placements.map(value => ({ label: value, value }))
const strategyOptions = strategies.map(value => ({ label: value, value }))
const overlayNumbers = [
  { key: 'offset', label: '与触发元素间距' },
  { key: 'viewportPadding', label: '与窗口边缘间距' },
] as const
const overlaySwitches = [
  { key: 'flip', label: '空间不足时翻转方向' },
  { key: 'shift', label: '自动移入可视区域' },
  { key: 'matchWidth', label: '最小宽度跟随触发元素' },
] as const
const showCode = ref(false)
const codeSection = useTemplateRef<HTMLElement>('codeSection')
const configCode = computed(() => 'SJFUI.configure(' + JSON.stringify({
  theme: currentTheme.value, motion: previewMotion.value, ...settings,
}, null, 2) + ')')
async function toggleCode() {
  showCode.value = !showCode.value
  await nextTick()
  codeSection.value?.scrollIntoView({ block: 'start' })
}
</script>

<style scoped>
:global(.sjf-modal-drawer[open]:has(.global-settings)) { display: flex; flex-direction: column; overflow: hidden; }
:global(.sjf-modal-body:has(> .global-settings)) { position: relative; min-height: 0; flex: 1; padding: 0; }
:global(.sjf-modal-drawer:has(.global-settings) > :is(header, footer)) { padding: 14px 20px; }
.global-settings { height: 100%; padding: 16px 20px 24px; font-size: 13px; line-height: 1.5; }
.hint, small { color: var(--md-sys-color-on-surface-variant); font-size: 12px; }
.hint { margin: 0; }
section { display: grid; gap: 12px; padding-block: 18px; min-width: 0; }
section + section { border-top: 1px solid var(--md-sys-color-outline-variant); }
h3, .line, .sample > div, .swatch { display: flex; align-items: center; gap: 8px; }
h3 { color: var(--md-sys-color-primary); margin: 0; font-size: 14px; }
.line { justify-content: space-between; }
.line :deep(.sjf-number) { width: 112px; }
.line :deep(.sjf-select) { width: 155px; }
.palette { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.swatch { justify-content: center; background: var(--md-sys-color-surface); padding: 8px 4px; border-radius: 8px; border: 1px solid transparent; }
.swatch:hover { background: var(--md-sys-color-surface-container-low); }
.swatch[aria-pressed=true] { background: var(--md-sys-color-primary-container); border-color: var(--md-sys-color-primary); color: var(--md-sys-color-on-primary-container); }
.swatch span { display: grid; place-items: center; width: 18px; height: 18px; border-radius: 50%; }
section > :deep(.sjf-list-frame), section > :deep(.sjf-list-frame .sjf-list) { width: 100%; }
.global-settings section > :deep(.sjf-list-frame .sjf-list.is-horizontal[data-indicator="segmented"] > .sjf-item) {
  flex: 1;
  text-align: center;
  padding-inline: 4px;
}
.preview { position: relative; padding: 4px; background: var(--md-sys-color-surface); border-radius: 8px; }
.sample { height: 90px; padding-inline: 8px 14px; }
.sample > div { height: 30px; font-size: 12px; }
.reset { margin-right: auto; }
.sample small { margin-left: auto; }
pre { background: var(--docs-code-bg); color: var(--docs-code-fg); border-radius: 8px; font-size: 12px; padding: 14px; margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; user-select: all; }
@media (max-width: 420px) {
  .global-settings { padding-inline: 12px; }
  :global(.sjf-modal-drawer:has(.global-settings) > :is(header, footer)) { padding: 10px; }
}
</style>
