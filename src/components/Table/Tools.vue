<template>
  <div class="rail" ref="rail" :class="{ left: props.settings.sidebarSide === 'left' }">
    <SJFList type="tabs" aria-label="表格工具" :model-value="!open ? 0 : queryMode ? 1 : 2">
    <SJFItem :value="0" :title="props.name || '清单'"
      @click="close" @keydown="navigate">
      <SJFIcon name="list_alt" size="sm" /><span>{{ props.name || '清单' }}</span>
    </SJFItem>
    <SJFItem :value="1" :disabled="!props.queryable"
      :title="props.queryable ? '高级查询' : '当前数据源未提供查询能力'" :aria-controls="id"
      @click="open && queryMode ? close() : show(true)" @keydown="navigate">
      <SJFIcon name="manage_search" size="sm" /><span>高级查询</span>
    </SJFItem>
    <SJFItem :value="2" :aria-expanded="open && !queryMode"
      :aria-controls="id" @click="open && !queryMode ? close() : show(false)" @keydown="navigate">
      <SJFIcon name="tune" size="sm" /><span>配置</span>
    </SJFItem>
    </SJFList>
  </div>
  <div v-if="open" class="sheet" :class="{ left: props.settings.sidebarSide === 'left' }">
    <SJFDrawer :id="id" contained :width="436" :side="props.settings.sidebarSide" :model-value="open"
      :title="queryMode ? '高级查询' : '表格配置'" @cancel="close">
      <template #actions><SJFButton variant="text" size="sm" v-if="!queryMode" @click="emit('reset')">恢复默认</SJFButton></template>
      <QueryEditor v-if="queryMode" :columns="props.queryColumns" :condition="props.condition" :filters="props.filters" @apply="applyQuery" />
      <template v-else>
      <SJFList class="sections" horizontal type="tabs" indicator="underline" aria-label="配置分类"
        :model-value="columns" @update:model-value="columns = Boolean($event)">
        <SJFItem :value="false" title="表格" />
        <SJFItem :value="true" :title="'列与分组 · ' + props.shown + '/' + props.total" />
      </SJFList>
      <ColumnEditor v-if="columns" :items="props.items" :shown="props.shown" :reorderable="props.reorderable"
        @change="emit('column', $event)" />
      <div v-else class="general">
        <h4>布局</h4>
        <div class="setting"><span>侧边栏位置</span>
          <SJFList horizontal indicator="segmented" size="sm" aria-label="侧边栏位置"
            :model-value="props.settings.sidebarSide" @update:model-value="emit('configure', { sidebarSide: $event === 'left' ? 'left' : 'right' })">
            <SJFItem value="left" title="左侧" />
            <SJFItem value="right" title="右侧" />
          </SJFList>
        </div>
        <div class="setting"><span>行高</span>
          <SJFList horizontal indicator="segmented" size="sm" aria-label="行高"
            :model-value="props.settings.fixed" @update:model-value="emit('configure', { fixed: Boolean($event) })">
            <SJFItem :value="false" title="自适应" />
            <SJFItem :value="true" title="固定" />
          </SJFList>
        </div>
        <div v-if="props.settings.fixed" class="setting"><span>固定行高 (px)</span>
          <SJFInputNumber size="sm" aria-label="固定行高 (px)" :min="20" :max="600" :allow-empty="false"
            :model-value="props.settings.rowHeight" @change="number('rowHeight', $event, 20, 600)" />
        </div>
        <div class="setting"><span>斑马纹</span>
          <SJFSwitch :label-option="{ bare: true }" on-text="" off-text="" aria-label="斑马纹" :model-value="props.settings.striped" @change="emit('configure', { striped: $event })" />
        </div>
        <div v-if="props.hasTotals" class="setting"><span>底部汇总</span>
          <SJFSwitch :label-option="{ bare: true }" on-text="" off-text="" aria-label="底部汇总" :model-value="props.settings.summary" @change="emit('configure', { summary: $event })" />
        </div>
        <h4>分页与加载</h4>
        <div class="setting">浏览方式
          <SJFList horizontal indicator="segmented" size="sm" aria-label="浏览方式"
            :model-value="props.settings.pagination" @update:model-value="emit('configure', { pagination: Boolean($event) })">
            <SJFItem :value="false" title="连续滚动" />
            <SJFItem :value="true" title="分页" />
          </SJFList>
        </div>
        <div v-if="props.settings.pagination" class="setting"><span>每页行数</span>
          <SJFInputNumber size="sm" aria-label="每页行数" :min="1" :max="10000" :allow-empty="false"
            :model-value="props.settings.pageSize" @change="number('pageSize', $event, 1, 10000)" />
        </div>
        <div v-else-if="props.remote" class="setting"><span>每次加载行数</span>
          <SJFInputNumber size="sm" aria-label="每次加载行数" :min="1" :max="10000" :allow-empty="false"
            :model-value="props.settings.blockSize" @change="number('blockSize', $event, 1, 10000)" />
        </div>
        <div v-if="props.remote" class="setting"><span>缓存块数</span>
          <SJFInputNumber size="sm" aria-label="缓存块数" :min="1" :max="200" :allow-empty="false"
            :model-value="props.settings.cacheBlocks" @change="number('cacheBlocks', $event, 1, 200)" />
        </div>
        <h4>虚拟渲染 <span>{{ props.rendered }} 行 × {{ props.renderedColumns }} 列</span></h4>
        <div class="setting"><span>上下各预渲染行数</span>
          <SJFInputNumber size="sm" aria-label="上下各预渲染行数" :min="0" :max="100" :allow-empty="false"
            :model-value="props.settings.overscanRows" @change="number('overscanRows', $event, 0, 100)" />
        </div>
        <div class="setting"><span>左右各预渲染列数</span>
          <SJFInputNumber size="sm" aria-label="左右各预渲染列数" :min="0" :max="30" :allow-empty="false"
            :model-value="props.settings.overscanColumns" @change="number('overscanColumns', $event, 0, 30)" />
        </div>
      </div>
      </template>
    </SJFDrawer>
  </div>
</template>
<script setup vapor lang="ts">
import SJFItem from '../Item/index.vue'
import SJFList from '../List/index.vue'
import SJFDrawer from '../Drawer/index.vue'
import SJFSwitch from '../Switch/index.vue'
import SJFInputNumber from '../InputNumber/index.vue'
import SJFButton from '../Button/index.vue'
import { nextTick, ref, useId } from 'vue'
import SJFIcon from '../Icon/index.vue'
import QueryEditor from './QueryEditor.vue'
import type { SjfTableFilter, SjfTableLeaf } from './index'
import ColumnEditor from './ColumnEditor.vue'
import type { ColumnItem, ColumnAction } from './columnSettings'
import { bounded, type TableSettings } from './settings'

const props = defineProps<{
  items: ColumnItem[]
  queryColumns: SjfTableLeaf[]
  condition: string
  filters: SjfTableFilter[]
  queryable: boolean
  name?: string
  settings: TableSettings
  remote: boolean
  reorderable: boolean
  total: number
  shown: number
  rendered: number
  renderedColumns: number
  hasTotals: boolean
}>()
const emit = defineEmits<{
  query: [condition: string, filters: SjfTableFilter[]]
  column: [action: ColumnAction]
  configure: [patch: Partial<TableSettings>]
  reset: []
}>()
function number(key: 'rowHeight' | 'pageSize' | 'overscanRows' | 'overscanColumns' | 'blockSize' | 'cacheBlocks', raw: number | null, min: number, max: number) {
  const value = bounded(raw ?? props.settings[key], props.settings[key], min, max)
  if (value !== props.settings[key]) emit('configure', { [key]: value })
}
const id = 'sjf-table-settings-' + useId()
const open = ref(false)
const columns = ref(false)
const rail = ref<HTMLElement | null>(null)
const tab = (i: number) => rail.value?.querySelectorAll<HTMLElement>('[role=tab]')[i]
const queryMode = ref(false)
function applyQuery(text: string, filters: SjfTableFilter[]) {
  emit('query', text, filters)
  close()
}
function show(query: boolean) {
  queryMode.value = query
  open.value = true
  void nextTick(() => document.getElementById(id)?.querySelector<HTMLElement>(query ? '.add-query' : '.sections [aria-selected="true"]')?.focus({ preventScroll: true }))
}
function close() {
  open.value = false
  if (document.activeElement !== tab(0)) tab(queryMode.value ? 1 : 2)?.focus({ preventScroll: true })
}
function navigate(event: KeyboardEvent) {
  if (event.key === 'Escape') return close()
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  const tabs = [tab(0), tab(1), tab(2)].filter(tab => tab && tab.getAttribute('aria-disabled') !== 'true')
  const i = tabs.indexOf(event.currentTarget as HTMLElement)
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 :
    (i + (event.key === 'ArrowDown' ? 1 : -1) + tabs.length) % tabs.length
  if (next) show(tabs[next] === tab(1))
  else {
    close()
    tab(0)?.focus({ preventScroll: true })
  }
}
</script>
<style scoped>
.rail {
  grid-area: 1 / 2;
  width: 32px;
  min-height: 0;
  overflow: auto;
  scrollbar-width: none;
  border-left: 1px solid var(--line);
  background: var(--md-sys-color-surface-container-low);
  color: var(--md-sys-color-on-surface-variant);
}
.rail :deep(.sjf-item__content) { display: flex; flex-direction: column; align-items: center; gap: 6px; }
.rail :deep(.sjf-item) {
  width: 100%;
  padding: 11px 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  letter-spacing: 1px;
  border-bottom: 1px solid var(--line);
}
.rail :deep(.sjf-item .sjf-item__content > span:not(.sjf-icon)) { writing-mode: vertical-rl; max-height: 10em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rail :deep(.sjf-item[aria-selected="true"]) {
  color: var(--accent);
  background: var(--paper);
  box-shadow: inset -2px 0 var(--accent);
  font-weight: 650;
}
.rail :deep(.sjf-item[aria-disabled="true"]) { opacity: .55; cursor: default; }
.rail.left { grid-column: 1; border-left: 0; border-right: 1px solid var(--line); }
.rail.left :deep(.sjf-item[aria-selected="true"]) { box-shadow: inset 2px 0 var(--accent); }
.rail :deep(.sjf-item:not([aria-disabled="true"]):hover) { background: color-mix(in srgb, var(--accent) 7%, var(--paper)); }
.sheet {
  grid-area: 1 / 1 / 2 / 2;
  position: absolute;
  inset: 0;
  z-index: 5;
  overflow: hidden;
}
.sheet.left { grid-column: 2 / 3; }
.setting, h4 { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.general { overflow: auto; scrollbar-width: thin; padding: 0 5px 12px 0; }
h4 { color: var(--accent); margin: 2px 0 4px; font-weight: 650; }
h4 span { color: var(--md-sys-color-on-surface-variant); font-weight: 400; }
.setting + h4 { border-top: 1px solid var(--line); margin-top: 8px; padding-top: 10px; }
.setting { min-height: 34px; }
.setting > :deep(.sjf-label:not(.is-bare)) { width: 114px; }
</style>
