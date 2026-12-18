<template>
  <div class="rail" :class="{ left: props.settings.sidebarSide === 'left' }" role="tablist" aria-orientation="vertical" aria-label="表格工具">
    <button ref="listTab" type="button" role="tab" :aria-selected="!open" :title="props.name || '清单'"
      @click="close" @keydown="navigate">
      <SJFIcon name="list_alt" size="sm" /><span>{{ props.name || '清单' }}</span>
    </button>
    <button type="button" ref="queryTab" role="tab" :aria-selected="open && queryMode" :disabled="!props.queryable"
      :title="props.queryable ? '高级查询' : '当前数据源未提供查询能力'" :aria-controls="id"
      @click="open && queryMode ? close() : show(true)" @keydown="navigate">
      <SJFIcon name="manage_search" size="sm" /><span>高级查询</span>
    </button>
    <button ref="configTab" type="button" role="tab" :aria-selected="open && !queryMode" :aria-expanded="open && !queryMode"
      :aria-controls="id" @click="open && !queryMode ? close() : show(false)" @keydown="navigate">
      <SJFIcon name="tune" size="sm" /><span>配置</span>
    </button>
  </div>
  <div v-if="open" class="sheet" :class="{ left: props.settings.sidebarSide === 'left' }" @click.self="close" @keydown.esc.stop="close">
    <aside :id="id" :aria-label="queryMode ? '高级查询' : '表格配置'">
      <header>
        <strong>{{ queryMode ? '高级查询' : '表格配置' }}</strong>
        <button type="button" class="reset" v-if="!queryMode" @click="emit('reset')">恢复默认</button>
        <button type="button" :aria-label="queryMode ? '关闭高级查询' : '关闭配置'" @click="close"><SJFIcon name="close" size="sm" /></button>
      </header>
      <QueryEditor v-if="queryMode" :columns="props.queryColumns" :condition="props.condition" :filters="props.filters" @apply="applyQuery" />
      <template v-else>
      <div class="sections">
        <button type="button" :aria-pressed="!columns" @click="columns = false">表格</button>
        <button type="button" :aria-pressed="columns" @click="columns = true">列与分组 · {{ props.shown }}/{{ props.total }}</button>
      </div>
      <ColumnEditor v-if="columns" :items="props.items" :shown="props.shown" :reorderable="props.reorderable"
        @change="emit('column', $event)" />
      <div v-else class="general">
        <h4>布局</h4>
        <div class="setting"><span>侧边栏位置</span>
          <div class="segments">
            <button type="button" :aria-pressed="props.settings.sidebarSide === 'left'" @click="emit('configure', { sidebarSide: 'left' })">左侧</button>
            <button type="button" :aria-pressed="props.settings.sidebarSide === 'right'" @click="emit('configure', { sidebarSide: 'right' })">右侧</button>
          </div>
        </div>
        <div class="setting"><span>行高</span>
          <div class="segments">
            <button type="button" :aria-pressed="!props.settings.fixed" @click="emit('configure', { fixed: false })">自适应</button>
            <button type="button" :aria-pressed="props.settings.fixed" @click="emit('configure', { fixed: true })">固定</button>
          </div>
        </div>
        <label v-if="props.settings.fixed" class="setting">固定行高 (px)
          <input type="number" min="20" max="600" :value="props.settings.rowHeight" @change="number('rowHeight', $event)" />
        </label>
        <label class="setting">斑马纹<input type="checkbox" :checked="props.settings.striped"
          @change="emit('configure', { striped: !props.settings.striped })" /></label>
        <label v-if="props.hasTotals" class="setting">底部汇总<input type="checkbox" :checked="props.settings.summary"
          @change="emit('configure', { summary: !props.settings.summary })" /></label>
        <h4>分页与加载</h4>
        <div class="setting">浏览方式
          <div class="segments">
            <button type="button" :aria-pressed="!props.settings.pagination" @click="emit('configure', { pagination: false })">连续滚动</button>
            <button type="button" :aria-pressed="props.settings.pagination" @click="emit('configure', { pagination: true })">分页</button>
          </div>
        </div>
        <label v-if="props.settings.pagination" class="setting">每页行数
          <input type="number" min="1" max="10000" :value="props.settings.pageSize" @change="number('pageSize', $event)" />
        </label>
        <label v-else-if="props.remote" class="setting">每次加载行数
          <input type="number" min="1" max="10000" :value="props.settings.blockSize" @change="number('blockSize', $event)" />
        </label>
        <label v-if="props.remote" class="setting">缓存块数
          <input type="number" min="1" max="200" :value="props.settings.cacheBlocks" @change="number('cacheBlocks', $event)" />
        </label>
        <h4>虚拟渲染 <span>{{ props.rendered }} 行 × {{ props.renderedColumns }} 列</span></h4>
        <label class="setting">上下各预渲染行数
          <input type="number" min="0" max="100" :value="props.settings.overscanRows" @change="number('overscanRows', $event)" />
        </label>
        <label class="setting">左右各预渲染列数
          <input type="number" min="0" max="30" :value="props.settings.overscanColumns" @change="number('overscanColumns', $event)" />
        </label>
      </div>
      </template>
    </aside>
  </div>
</template>
<script setup vapor lang="ts">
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
function number(key: 'rowHeight' | 'pageSize' | 'overscanRows' | 'overscanColumns' | 'blockSize' | 'cacheBlocks', event: Event) {
  const input = event.target as HTMLInputElement
  const value = bounded(input.valueAsNumber, props.settings[key], Number(input.min), Number(input.max))
  input.value = String(value)
  emit('configure', { [key]: value })
}
const id = 'sjf-table-settings-' + useId()
const open = ref(false)
const columns = ref(false)
const listTab = ref<HTMLButtonElement | null>(null)
const configTab = ref<HTMLButtonElement | null>(null)
const queryMode = ref(false)
const queryTab = ref<HTMLButtonElement | null>(null)
function applyQuery(text: string, filters: SjfTableFilter[]) {
  emit('query', text, filters)
  close()
}
function show(query: boolean) {
  queryMode.value = query
  open.value = true
  void nextTick(() => document.getElementById(id)?.querySelector<HTMLElement>(query ? '.add-query' : '.sections [aria-pressed="true"]')?.focus({ preventScroll: true }))
}
function close() {
  open.value = false
  if (document.activeElement !== listTab.value) (queryMode.value ? queryTab : configTab).value?.focus({ preventScroll: true })
}
function navigate(event: KeyboardEvent) {
  if (event.key === 'Escape') return close()
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  const tabs = [listTab.value, queryTab.value, configTab.value].filter(tab => tab && !tab.disabled)
  const i = tabs.indexOf(event.currentTarget as HTMLButtonElement)
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 :
    (i + (event.key === 'ArrowDown' ? 1 : -1) + tabs.length) % tabs.length
  if (next) show(tabs[next] === queryTab.value)
  else {
    close()
    listTab.value?.focus({ preventScroll: true })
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
.rail button {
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
.rail span { writing-mode: vertical-rl; max-height: 10em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rail button[aria-selected="true"] {
  color: var(--accent);
  background: var(--paper);
  box-shadow: inset -2px 0 var(--accent);
  font-weight: 650;
}
.rail button:disabled { opacity: .55; cursor: default; }
.rail.left { grid-column: 1; border-left: 0; border-right: 1px solid var(--line); }
.rail.left button[aria-selected="true"] { box-shadow: inset 2px 0 var(--accent); }
.rail button:enabled:hover { background: color-mix(in srgb, var(--accent) 7%, var(--paper)); }
.sheet {
  grid-area: 1 / 1 / 2 / 2;
  position: absolute;
  inset: 0;
  z-index: 5;
  overflow: hidden;
  background: color-mix(in srgb, var(--md-sys-color-on-surface) 6%, transparent);
}
aside {
  margin-left: auto;
  height: 100%;
  width: min(436px, 100%);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  overscroll-behavior: contain;
  padding: 12px 14px 0;
  gap: 10px;
  border-left: 1px solid var(--line);
  box-shadow: -6px 0 22px rgb(0 0 0 / 8%);
  background: var(--paper);
  animation: slide-in var(--sjf-motion-enter) var(--sjf-motion-ease-enter);
}
.sheet.left { grid-column: 2 / 3; }
.left aside { margin: 0; border-left: 0; border-right: 1px solid var(--line); --from: -100%; }
@keyframes slide-in { from { transform: translateX(var(--from, 100%)); } }
@media (prefers-reduced-motion: reduce) { aside { animation: none; } }
header, .setting, h4 { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
header { min-height: 24px; }
strong { font-size: 1.12em; }
header button { color: var(--accent); display: flex; align-items: center; }
.reset, header strong + button { margin-left: auto; }
.sections, .segments { display: flex; }
.sections { border-bottom: 1px solid var(--line); }
.sections button { flex: 1; padding: 7px 0; border-bottom: 2px solid transparent; }
.sections button[aria-pressed="true"] { color: var(--accent); border-color: currentColor; font-weight: 650; }
.general { overflow: auto; scrollbar-width: thin; padding: 0 5px 12px 0; }
h4 { color: var(--accent); margin: 2px 0 4px; font-weight: 650; }
h4 span { color: var(--md-sys-color-on-surface-variant); font-weight: 400; }
.setting + h4 { border-top: 1px solid var(--line); margin-top: 8px; padding-top: 10px; }
.setting { min-height: 34px; }
.segments { padding: 2px; border-radius: 6px; background: var(--md-sys-color-surface-container); }
.segments button { padding: 5px 12px; border-radius: 4px; }
.segments button[aria-pressed="true"] { background: var(--paper); color: var(--accent); box-shadow: 0 1px 3px rgb(0 0 0 / 10%); }
input[type="number"] { color: inherit; border-radius: 4px; border: 1px solid var(--line); width: 88px; padding: 5px 7px; text-align: right; }
input[type="checkbox"] { appearance: auto; accent-color: var(--accent); width: 15px; height: 15px; }
</style>
