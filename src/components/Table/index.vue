<template>
  <div class="sjf-control sjf-table" :style="style"
    :class="{ 'rail-left': props.sidebar && settings.sidebarSide === 'left', striped: settings.striped }">
    <div ref="grid" class="grid-frame" :style="{ height, '--depth': levels.length }"
      :role="props.treeField ? 'treegrid' : 'grid'" :aria-label="props.label ?? props.name ?? '数据表格'"
      :aria-rowcount="complete ? count + levels.length + Number(hasSummary) : -1" :aria-colcount="shown.length">
      <div class="grid-head-strip" @wheel="wheel">
        <div ref="header" class="grid-head-scroll" :style="{ width: viewWidth + 'px' }"
          @pointermove="track" @pointerup="release" @lostpointercapture="cancel">
          <div v-for="(row, level) in headers" :key="level" class="grid-head" role="row"
            :aria-rowindex="level + 1" :style="{ width: layout.width + 'px' }">
            <template v-for="cell in row" :key="cell.span.start">
              <div v-if="cell.gap > 0" aria-hidden="true" :style="{ flex: '0 0 ' + cell.gap + 'px' }"></div>
              <div class="grid-cell" role="columnheader"
                :class="[cell.pinned, { group: !cell.span.leaf, movable: props.reorderable, dragging: dragging === cell.span,
                  before: drop?.target === cell.span && !drop?.after, after: drop?.target === cell.span && drop?.after }]"
                :style="cell.style" :aria-colindex="cell.span.start + 1" :aria-colspan="cell.span.end - cell.span.start"
                :aria-rowspan="cell.span.rows" :data-level="level" :data-head-start="cell.span.start"
                :data-field="cell.span.leaf?.field" @pointerdown="props.reorderable && begin($event, cell.span)">
                <span class="cell-text" :style="{ textAlign: cell.span.leaf?.align }"
                  :data-measure-col="cell.span.leaf?.width === 'auto' ? cell.span.start : undefined">
                  {{ cell.span.title }}
                </span>
                <button v-if="filterable && cell.span.leaf && filterOperators(cell.span.leaf, legacy).length" type="button"
                  class="filter-trigger" :aria-label="'筛选' + cell.span.title" :aria-pressed="conditions.has(cell.span.leaf.field)"
                  @focus="revealColumn(cell.span.start)" @pointerdown.stop @click="openFilter($event, cell.span.leaf)">
                  <SJFIcon name="filter_alt" size="mn" />
                </button>
                <span v-if="cell.span.leaf" class="resize" role="separator" tabindex="0" aria-orientation="vertical"
                  :aria-label="'调整' + cell.span.title + '列宽'" :aria-valuenow="layout.axis.getSize(cell.span.start)"
                  @focus="revealColumn(cell.span.start)"
                  @pointerdown.stop.prevent="startResize($event, cell.span.start)" @pointermove="moveResize"
                  @lostpointercapture="endResize"
                  @keydown.left.prevent="resize(cell.span.start, layout.axis.getSize(cell.span.start) - 8)"
                  @keydown.right.prevent="resize(cell.span.start, layout.axis.getSize(cell.span.start) + 8)"></span>
              </div>
            </template>
          </div>
        </div>
      </div>
      <div ref="viewport" class="sjf-table-viewport" role="rowgroup" tabindex="0"
        @scroll="scroll" @wheel="wheel" @keydown="keydown" @copy="copy" @paste="paste">
        <div class="grid-plane" :style="{ width: layout.width + 'px', height: range.physical + bodyHeight + 'px' }">
          <div v-if="!count" class="grid-empty">暂无数据</div>
          <div v-for="line in lines" :key="line.entry ? line.index : 'loading-' + line.index" :data-line="line.index" :class="{ alternate: line.index % 2 }" class="grid-line"
            role="row" :aria-rowindex="line.index + levels.length + 1" :aria-level="props.treeField && line.entry ? line.entry.level + 1 : undefined"
            :style="{ top: nativeTop + (line.offset - top) + 'px',
              minHeight: !line.entry || fixed ? estimate + 'px' : 'var(--sjf-c-h)',
              height: fixed && !line.entry?.detail ? estimate + 'px' : undefined }">
            <div v-if="!line.entry" class="grid-placeholder" role="gridcell">
              <button v-if="line.failed" type="button" @click="blocks?.retry(line.root)">加载失败，重试</button>
              <span v-else>正在加载第 {{ line.root + 1 }} 行…</span>
            </div>
            <div v-else-if="line.entry.detail" class="grid-detail" role="gridcell" :style="{ width: viewWidth + 'px' }">
              <slot name="expand" :row="line.entry.row" :index="line.root" />
            </div>
            <template v-else>
              <template v-for="cell in visible" :key="cell.column.field">
                <div v-if="cell.gap > 0" aria-hidden="true" :style="{ flex: '0 0 ' + cell.gap + 'px' }"></div>
                <div class="grid-cell"
                  :data-field="cell.column.field" role="gridcell" :aria-colindex="cell.index + 1"
                  :aria-readonly="!writable(cell.column)" :aria-selected="selected(line.index, cell.index)"
                  :class="[cell.pinned, { wrap: cell.column.wrap, current: cursor?.r === line.index && cursor.c === cell.index }]"
                  :style="cell.style" @mousedown="pick($event, line.index, cell.index)"
                  @mouseenter="extend($event, line.index, cell.index)" @dblclick="editCell($event, line.index, cell.index)">
                  <span v-if="cell.index === 0 && (props.treeField || slots.expand)" class="grid-actions"
                    :style="{ paddingLeft: line.entry.level * 14 + 'px' }" @mousedown.stop @dblclick.stop>
                    <template v-if="props.treeField">
                      <button v-if="children(line.entry).length" type="button" aria-label="展开子节点"
                        :aria-expanded="openTrees.has(line.entry.key)" @click="toggle(line.index, false)">
                        <SJFIcon :name="openTrees.has(line.entry.key) ? 'expand_more' : 'chevron_right'" size="sm" />
                      </button>
                      <span v-else></span>
                    </template>
                    <button v-if="slots.expand" type="button" aria-label="展开详情"
                      :aria-expanded="openDetails.has(line.entry.key)" @click="toggle(line.index, true)">
                      <SJFIcon :name="openDetails.has(line.entry.key) ? 'indeterminate_check_box' : 'add_box'" size="mn" />
                    </button>
                  </span>
                  <input v-if="editing?.r === line.index && editing.c === cell.index" class="sjf-table-editor"
                    :aria-label="cell.column.title" v-model="draft" @blur="blur" @mousedown.stop @dblclick.stop />
                  <span v-else class="cell-text" :data-measure-col="cell.column.width === 'auto' ? cell.index : undefined">
                    <slot :name="'cell-' + cell.column.field" :value="value(line.entry, cell.column.field)"
                      :row="line.entry.row" :index="line.root" :column="cell.column">
                      {{ value(line.entry, cell.column.field) ?? '—' }}
                    </slot>
                  </span>
                </div>
              </template>
            </template>
          </div>
        </div>
      </div>
      <div v-if="hasSummary" class="grid-summary-strip" @wheel="wheel">
        <div ref="footer" class="grid-head-scroll" :style="{ width: viewWidth + 'px' }">
          <div class="grid-summary" role="row" :style="{ width: layout.width + 'px' }"
            :aria-rowindex="complete ? count + levels.length + 1 : undefined">
            <template v-for="cell in visible" :key="cell.column.field">
              <div v-if="cell.gap > 0" aria-hidden="true" :style="{ flex: '0 0 ' + cell.gap + 'px' }"></div>
              <div class="grid-cell" role="gridcell"
                :data-field="cell.column.field" :class="cell.pinned" :style="cell.style" :aria-colindex="cell.index + 1">
                <slot :name="'summary-' + cell.column.field" :value="totals[cell.column.field]" :column="cell.column">
                  <span class="cell-text" :title="summaryText(cell.column, cell.index)">{{ summaryText(cell.column, cell.index) }}</span>
                </slot>
              </div>
            </template>
          </div>
        </div>
      </div>
    </div>
    <div v-if="filterColumn" class="filter-layer" @click.self="filterColumn = undefined" @keydown.esc="filterColumn = undefined">
      <form class="filter-box" :style="filterPosition" @submit.prevent="applyFilter">
        <strong>{{ filterColumn.title }}</strong>
        <SJFSelect aria-label="筛选条件" v-model="operator" :options="filterOptions" size="nm" />
        <input ref="filterInput" aria-label="筛选值" :placeholder="valuePlaceholder(operator, '输入筛选值')" v-model="filterText" />
        <input v-if="operator === 'between'" aria-label="范围上限" placeholder="上限" v-model="upperText" required />
        <small v-if="filterError" role="alert">{{ filterError }}</small>
        <div>
          <button type="button" @click="removeFilter(filterColumn.field)">清除</button>
          <button type="button" @click="filterColumn = undefined">取消</button>
          <button type="submit">应用</button>
        </div>
      </form>
    </div>
    <TableTools v-if="props.sidebar" :items="items" :total="all.length" :shown="shown.length"
      :name="props.name" :settings="settings" :query-columns="all" :condition="advanced" :filters="filters"
      :queryable="filterable && !legacy" @query="setAdvanced" :remote="!!props.datasource" :reorderable="props.reorderable"
      :rendered="lines.length" :rendered-columns="visible.length" :has-totals="canSummarize"
      @configure="configure" @column="applyColumn" @reset="resetSettings(); restore()" />
    <div v-if="filters.length || advanced" class="filter-tags">
      <button v-if="advanced" type="button" :title="advanced" @click="setAdvanced('')">高级查询 ×</button>
      <button v-for="filter in filters" :key="filter.field" type="button" @click="removeFilter(filter.field)">
        {{ all.find(c => c.field === filter.field)?.title }} {{ operators[filter.operator] }} {{ filter.value }} {{ filter.upper ? '至 ' + filter.upper : '' }} ×
      </button>
      <button type="button" @click="advanced = ''; setFilters([])">清空筛选</button>
    </div>
    <div v-if="settings.pagination" class="grid-pager">
      <span>{{ pageStart + (rootCount ? 1 : 0) }} – {{ pageStart + rootCount }} · 每页 {{ settings.pageSize }} 行</span>
      <SJFPagination v-if="complete" size="sm" :total="dataLength" :page-size="settings.pageSize"
        :model-value="page" @update:model-value="changePage" />
      <div v-else class="grid-sequential">
        <button type="button" :disabled="page === 1" @click="changePage(page - 1)">上一页</button>
        <span>第 {{ page }} 页</span>
        <button type="button" :disabled="page >= lastPage" @click="changePage(page + 1)">下一页</button>
      </div>
    </div>
    <div class="grid-status">
      <span>{{ complete ? (settings.pagination ? dataLength : count).toLocaleString() + ' 行' : '持续加载' }} · {{ shown.length }} 列</span>
      <span v-if="message" role="status">{{ message }}</span>
      <span v-else-if="selection">已选 {{ selection.bottom - selection.top + 1 }} 行 × {{ selection.right - selection.left + 1 }} 列</span>
      <span v-if="props.datasource && hasSummary && !props.summaryRow && shown[0]?.column.summary">仅统计可见行</span>
      <span>当前渲染 {{ lines.length }} 行</span>
    </div>
  </div>
</template>

<script setup vapor lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, triggerRef, useSlots, watch } from 'vue'
import { VirtualAxis, virtualScrollRange } from '../../core/virtual'
import { useSjfControl } from '../shared/control'
import SJFIcon from '../Icon/index.vue'
import SJFSelect from '../Select/index.vue'
import SJFPagination from '../Pagination/index.vue'
import type { ColumnAction } from './columnSettings'
import { useTableSettings } from './settings'
import TableTools from './Tools.vue'
import { matchesSjfQuery, parseSjfQuery, stringifySjfQuery, readField } from '../../core/query'
import { combineConditions, filterOperators, filterRule, operators, valuePlaceholder } from './query'
import { aggregate } from './model'
import { useHeaderDrag } from './drag'
import { GridBlocks } from './blocks'
import { useGridColumns } from './columns'
import { useGridSelection, type GridEntry } from './selection'
import type { SjfTableFilter, SjfTableKey, SjfTableRow, SjfTableProps, SjfTableChange, SjfTableLeaf } from './index'

const props = withDefaults(defineProps<SjfTableProps>(), { reorderable: true, sidebar: true, filterable: true })
const emit = defineEmits<{ change: [changes: SjfTableChange[]]; 'column-order-change': [fields: string[]]; 'page-change': [page: number, pageSize: number]; 'filter-change': [filters: SjfTableFilter[]]; 'condition-change': [condition: string] }>()
const slots = useSlots()
const { style } = useSjfControl(props)
const grid = ref<HTMLElement | null>(null)
const header = ref<HTMLElement | null>(null)
const footer = ref<HTMLElement | null>(null)
const viewport = ref<HTMLElement | null>(null)
const viewWidth = ref(0)
const bodyHeight = ref(0)
const left = ref(0)
const top = ref(0)
const nativeTop = ref(0)
const height = computed(() => typeof props.height === 'string' ? props.height : (props.height ?? 440) + 'px')
const { settings, configure, resetSettings } = useTableSettings(props)
const fixed = computed(() => settings.fixed)
const estimate = computed(() => settings.rowHeight)
const { visible, layout, headers, levels, all, shown, items, move, configureColumn, resetColumns,
  measure, reset: resetWidths, resize, startResize, moveResize, endResize } =
  useGridColumns(() => props.columns, () => viewWidth.value, () => left.value, () => settings.overscanColumns)

const { begin, track, release, cancel, dragging, drop } = useHeaderDrag(viewport, () => levels.value,
  (a, b) => layout.value.columns[a.start].pinned === layout.value.columns[b.start].pinned,
  (a, b, after) => {
    const order = move(a, b, after)
    if (order) emit('column-order-change', order)
  })
function applyColumn(action: ColumnAction) {
  const next = configureColumn(action)
  if (next) emit('column-order-change', next)
}
function restore() {
  resetColumns()
  emit('column-order-change', all.value.map(col => col.field))
}

const filters = shallowRef<SjfTableFilter[]>([])
const conditions = computed(() => new Map(filters.value.map(rule => [rule.field, rule])))
const advanced = ref('')
const legacy = computed(() => !!props.datasource && !props.datasource.query)
const filterable = computed(() => props.filterable && (!legacy.value || !!props.datasource?.filter))
const combined = computed(() => combineConditions(advanced.value, filters.value, all.value))
const upperText = ref('')
const filterError = ref('')
const filterColumn = shallowRef<SjfTableLeaf>()
const filterOptions = computed(() => filterColumn.value
  ? filterOperators(filterColumn.value, legacy.value).map(value => ({ value, label: operators[value] }))
  : [])
const filterPosition = ref({ left: '0px', top: '0px' })
const filterText = ref('')
const filterInput = ref<HTMLInputElement | null>(null)
const operator = ref<SjfTableFilter['operator']>('contains')
function openFilter(event: MouseEvent, column: SjfTableLeaf) {
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const bounds = grid.value!.parentElement!.getBoundingClientRect()
  filterPosition.value = {
    left: Math.max(0, Math.min(rect.right - bounds.left - 210, bounds.width - 232)) + 'px',
    top: Math.max(0, Math.min(rect.bottom - bounds.top + 6, bounds.height - 172)) + 'px',
  }
  const current = conditions.value.get(column.field)
  const supported = filterOperators(column, legacy.value)
  const preferred = column.defsQuerySymbol
  operator.value = current?.operator ?? (preferred && supported.includes(preferred) ? preferred : supported[0])
  upperText.value = current?.upper ?? ''
  filterError.value = ''
  filterText.value = current?.value ?? ''
  filterColumn.value = column
  void nextTick(() => filterInput.value?.focus({ preventScroll: true }))
}
function applyFilter() {
  const field = filterColumn.value!.field
  const next = filters.value.filter(f => f.field !== field)
  const text = String(filterText.value).trim()
  if (text) {
    const filter = { field, operator: operator.value, value: text,
      upper: operator.value === 'between' ? upperText.value.trim() : undefined }
    try {
      parseSjfQuery(stringifySjfQuery(filterRule(filter)), all.value)
    } catch (error) {
      filterError.value = (error as Error).message
      return
    }
    const index = filters.value.findIndex(f => f.field === field)
    if (index < 0) next.push(filter)
    else next.splice(index, 0, { ...filters.value[index], ...filter })
  }
  setFilters(next)
}
function removeFilter(field: string) {
  setFilters(filters.value.filter(rule => rule.field !== field))
}
function setAdvanced(text: string, next = filters.value) {
  advanced.value = text
  setFilters(next)
}
function setFilters(next: SjfTableFilter[]) {
  if (!advanced.value && next[0]?.join) {
    const [first, ...rest] = next
    const { join, ...filter } = first
    next = [filter, ...rest]
  }
  filterColumn.value = undefined
  filters.value = next
  page.value = 1
  loadSource()
  resetWindow()
  emit('filter-change', next)
  emit('condition-change', combined.value?.text ?? '')
}
const localMatches = computed(() => {
  const node = combined.value?.node
  if (props.datasource || !node) return
  const matches: number[] = []
  props.rows?.forEach((row, i) => {
    if (matchesSjfQuery(row, node)) matches.push(i)
  })
  return matches
})
const blocks = shallowRef<GridBlocks>()
const revision = ref(0)
const dataLength = computed(() => {
  void revision.value
  return blocks.value?.count ?? localMatches.value?.length ?? props.rows?.length ?? 0
})
const complete = computed(() => {
  void revision.value
  return blocks.value?.complete ?? true
})

const page = ref(1)
const lastPage = computed(() => Math.max(1, Math.ceil(dataLength.value / settings.pageSize)))
const pageStart = computed(() => settings.pagination ? (page.value - 1) * settings.pageSize : 0)
const rootCount = computed(() => settings.pagination
  ? Math.min(settings.pageSize, Math.max(0, dataLength.value - pageStart.value)) : dataLength.value)
function changePage(next: number) {
  page.value = Math.min(lastPage.value, Math.max(1, Math.trunc(next)))
}

// A second sparse axis maps each root to 1 + its visible descendants and details.
const openTrees = ref(new Set<SjfTableKey>())
const openDetails = ref(new Set<SjfTableKey>())
const branches = new Map<number, GridEntry[]>()
const projection = shallowRef(new VirtualAxis(0, 1))
const sizes = shallowRef(new VirtualAxis(0, estimate.value))
const count = computed(() => sizes.value.count)
const range = computed(() => {
  void geometry.value
  return virtualScrollRange(sizes.value.getTotalSize(), bodyHeight.value)
})
const geometry = ref(0)
const windowRows = computed<{ start: number; end: number }>(previous => {
  void geometry.value
  const next = sizes.value.window(top.value, bodyHeight.value, settings.overscanRows)
  return previous?.start === next.start && previous.end === next.end ? previous : next
})
function makeEntry(row: SjfTableRow, root: number, level = 0): GridEntry {
  const id = readField(row, props.rowKey ?? 'id')
  return { row, level, key: typeof id === 'string' || typeof id === 'number' ? id : root }
}
function entryAt(index: number): GridEntry | undefined {
  if (index < 0 || index >= count.value) return
  const root = projection.value.getIndex(index)
  const offset = index - projection.value.getOffset(root)
  const branch = branches.get(root)
  if (branch) return branch[offset]
  const absolute = localMatches.value?.[pageStart.value + root] ?? pageStart.value + root
  const row = blocks.value ? blocks.value.get(absolute) : props.rows?.[absolute]
  if (row) return makeEntry(row, absolute)
}
const lines = computed(() => {
  void revision.value
  void geometry.value
  const { start, end } = windowRows.value
  return Array.from({ length: end - start }, (_, n) => {
    const index = start + n
    const position = pageStart.value + projection.value.getIndex(index)
    const root = localMatches.value?.[position] ?? position
    return { index, root, entry: entryAt(index), failed: blocks.value?.failed(root),
      offset: sizes.value.getOffset(index) }
  })
})

function children(entry: GridEntry): SjfTableRow[] {
  const rows = props.treeField && entry.row[props.treeField]
  return Array.isArray(rows) ? rows : []
}
function toggle(index: number, detail: boolean) {
  const root = projection.value.getIndex(index)
  const first = projection.value.getOffset(root)
  const current = entryAt(index)!, parent = entryAt(first)!
  const opened = detail ? openDetails.value : openTrees.value
  if (!opened.delete(current.key)) opened.add(current.key)
  const entries: GridEntry[] = []
  function visit(item: GridEntry) {
    entries.push(item)
    if (openDetails.value.has(item.key)) entries.push({ ...item, detail: true })
    if (openTrees.value.has(item.key)) {
      for (const child of children(item)) visit(makeEntry(child, root, item.level + 1))
    }
  }
  visit(parent)
  if (entries.length === 1) branches.delete(root)
  else branches.set(root, entries)
  projection.value.setSize(root, entries.length)
  sizes.value = sizes.value.resized(projection.value.getTotalSize(), index + 1)
  clearSelection()
  go(top.value)
}

const { cursor, selection, editing, draft, message, select, start, finish, blur, keydown, copy, paste,
  clearSelection, reset, writable, value } = useGridSelection({
  viewport: () => viewport.value, rowCount: () => count.value, entry: entryAt,
  columns: () => layout.value.columns, reveal, editable: () => !!props.editable,
  change: changes => emit('change', changes),
})
watch(() => shown.value.map(item => item.column.field), (fields, old) => {
  if (fields.length !== old.length || fields.some((field, i) => field !== old[i])) clearSelection()
})

const canSummarize = computed(() => !!props.summaryRow || shown.value.some(item => item.column.summary))
const hasSummary = computed(() => settings.summary && canSummarize.value)
function* summaryEntries() {
  if (!props.datasource) {
    if (localMatches.value) {
      for (const index of localMatches.value) yield makeEntry(props.rows![index], index)
    } else {
      let i = 0
      for (const row of props.rows ?? []) yield makeEntry(row, i++)
    }
    return
  }
  for (const line of lines.value) {
    if (line.entry && !line.entry.detail && line.offset < top.value + bodyHeight.value
      && line.offset + sizes.value.getSize(line.index) > top.value) yield line.entry
  }
}
const totals = computed(() => props.summaryRow ?? aggregate(shown.value.map(p => p.column), summaryEntries(), value))
const summaryNames = { sum: '合计', avg: '平均', min: '最小', max: '最大', count: '计数' }
const numberFormat = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })
function summaryText(col: SjfTableLeaf, index: number) {
  const total = totals.value[col.field]
  if (total == null && !col.summary && index === 0) return props.datasource && !props.summaryRow ? '可见小计' : '合计'
  if (total == null) return col.summary ? '—' : ''
  const text = typeof total === 'number' ? numberFormat.format(total) : String(total)
  return col.summary && col.summary !== 'sum' ? summaryNames[col.summary] + ' ' + text : text
}

function selected(r: number, c: number) {
  const s = selection.value
  return !!s && r >= s.top && r <= s.bottom && c >= s.left && c <= s.right
}
function pick(event: MouseEvent, r: number, c: number) {
  if (event.button !== 0 || (event.target as Element).closest('button,input,select,textarea,a')) return
  event.preventDefault()
  if (finish()) select(r, c, event.shiftKey)
}
function editCell(event: MouseEvent, r: number, c: number) {
  if (!(event.target as Element).closest('button,input,select,textarea,a')) start(r, c)
}
function extend(event: MouseEvent, r: number, c: number) {
  if (event.buttons === 1 && cursor.value && !editing.value) select(r, c, true)
}

function loadSource() {
  blocks.value?.dispose()
  const source = combined.value && props.datasource?.query ? props.datasource.query(combined.value.text)
    : filters.value.length && props.datasource?.filter ? props.datasource.filter(filters.value) : props.datasource
  blocks.value = source
    ? new GridBlocks(source, () => { revision.value++ },
        settings.pagination ? settings.pageSize : settings.blockSize, settings.cacheBlocks, settings.pagination ? page.value : 1)
    : undefined
}
function resetWindow() {
  branches.clear()
  openTrees.value.clear()
  openDetails.value.clear()
  projection.value = new VirtualAxis(rootCount.value, 1)
  sizes.value = new VirtualAxis(rootCount.value, estimate.value)
  clearSelection()
  go(0)
}
function refresh() {
  filters.value = []
  filterColumn.value = undefined
  advanced.value = props.condition?.trim() ?? ''
  if (advanced.value && legacy.value) throw new TypeError('远程 condition 需要 datasource.query 或 SJFTableData')
  page.value = settings.pagination ? Math.max(1, Math.trunc(props.initialPage ?? 1) || 1) : 1
  loadSource()
  changePage(page.value)
  resetWindow()
  reset()
  resetWidths()
}
watch([() => props.datasource, () => props.rows, () => props.treeField, () => props.rowKey, () => props.condition, () => props.initialPage], refresh, { immediate: true })
watch([() => settings.pagination, () => settings.pagination ? settings.pageSize : settings.blockSize,
  () => settings.cacheBlocks], (_, [paged, size]) => {
  const first = (paged ? (page.value - 1) * size : 0) + projection.value.getIndex(sizes.value.getIndex(top.value))
  loadSource()
  changePage(settings.pagination && complete.value ? Math.floor(first / settings.pageSize) + 1 : 1)
  resetWindow()
  if (!settings.pagination && complete.value) go(sizes.value.getOffset(first))
})
watch(lastPage, last => { if (page.value > last) changePage(last) })
watch(pageStart, () => { if (settings.pagination) resetWindow() })
watch([page, () => settings.pageSize, () => settings.pagination], () => {
  if (settings.pagination) emit('page-change', page.value, settings.pageSize)
})
watch(rootCount, n => {
  if (projection.value.count === n) return
  if (n > projection.value.count) {
    projection.value.grow(n)
    sizes.value.grow(projection.value.getTotalSize())
    triggerRef(projection)
    triggerRef(sizes)
  } else {
    projection.value = projection.value.resized(n)
    sizes.value = sizes.value.resized(projection.value.getTotalSize())
  }
  go(top.value)
})
watch([windowRows, blocks, revision, pageStart], () => {
  const { start, end } = windowRows.value
  if (end > start) blocks.value?.ensure(pageStart.value + projection.value.getIndex(start),
    pageStart.value + projection.value.getIndex(end - 1) + 1)
})
watch(estimate, () => {
  const index = sizes.value.getIndex(top.value)
  sizes.value = new VirtualAxis(count.value, estimate.value)
  go(sizes.value.getOffset(index))
})

// Keep the active row at its local pixel position while the scrollbar tracks the
// full logical range. Never feed rounded scrollbar positions back into wheel deltas.
function go(offset: number) {
  top.value = Math.max(0, Math.min(range.value.logical, offset))
  nativeTop.value = Math.round(range.value.toPhysical(top.value))
  void nextTick(() => {
    const el = viewport.value
    if (el && Math.abs(el.scrollTop - nativeTop.value) > 0.5) el.scrollTop = nativeTop.value
  })
}
// Apply the offset after both virtual column windows and their widths have updated.
watch([left, viewWidth, hasSummary, () => layout.value.width], () => {
  if (header.value) header.value.scrollLeft = left.value
  if (footer.value) footer.value.scrollLeft = left.value
}, { flush: 'post' })
function scroll() {
  const el = viewport.value!
  if (left.value !== el.scrollLeft) {
    if (editing.value) blur()
    left.value = el.scrollLeft
  }
  if (Math.abs(el.scrollTop - nativeTop.value) > 0.5) {
    if (editing.value) blur()
    nativeTop.value = el.scrollTop
    top.value = range.value.toLogical(el.scrollTop)
  }
}
function wheel(event: WheelEvent) {
  if (event.ctrlKey) return
  const el = viewport.value!
  const overHeader = event.currentTarget !== el
  if (overHeader && (event.shiftKey || event.deltaX && !event.deltaY)) {
    const before = el.scrollLeft
    el.scrollLeft += event.deltaX || event.deltaY
    if (el.scrollLeft !== before) event.preventDefault()
    return
  }
  if (event.shiftKey || !event.deltaY || (!overHeader && range.value.scale === 1)) return
  const delta = event.deltaY * (event.deltaMode === 1 ? estimate.value : event.deltaMode === 2 ? bodyHeight.value : 1)
  if (delta < 0 ? top.value <= 0 : top.value >= range.value.logical) return
  event.preventDefault()
  if (editing.value) blur()
  go(top.value + delta)
  if (event.deltaX) el.scrollLeft += event.deltaX
}
function scrollToRow(index: number) {
  if (!Number.isFinite(index)) return
  if (editing.value) blur()
  if (settings.pagination) {
    changePage(Math.floor(index / settings.pageSize) + 1)
    void nextTick(() => go(sizes.value.getOffset(projection.value.getOffset(Math.max(0, index - pageStart.value)))))
  } else go(sizes.value.getOffset(index))
}
function reveal(r: number, c: number) {
  const y = sizes.value.getOffset(r)
  const bottom = y + sizes.value.getSize(r)
  if (y < top.value) go(y)
  else if (bottom > top.value + bodyHeight.value) go(bottom - bodyHeight.value)
  revealColumn(c)
}
function revealColumn(c: number) {
  const l = layout.value, el = viewport.value
  if (!el || (l.pin && l.columns[c].pinned)) return
  const x = l.axis.getOffset(c), end = x + l.axis.getSize(c)
  if (x < left.value + l.left) el.scrollLeft = x - l.left
  else if (end > left.value + viewWidth.value - l.right) el.scrollLeft = end - viewWidth.value + l.right
  left.value = el.scrollLeft
}

let observer: ResizeObserver | undefined
let frame = 0
function schedule() {
  if (!frame) frame = requestAnimationFrame(measureRows)
}
function measureRows() {
  frame = 0
  const el = viewport.value
  if (!el) return
  viewWidth.value = el.clientWidth
  bodyHeight.value = el.clientHeight
  measure(grid.value!)
  const axis = sizes.value
  const anchor = axis.getIndex(top.value)
  const atEnd = range.value.logical > 0 && top.value >= range.value.logical - 0.5
  const within = top.value - axis.getOffset(anchor)
  let changed = false
  el.querySelectorAll<HTMLElement>('[data-line]').forEach(node => {
    const i = Number(node.dataset.line)
    if (i >= axis.count) return
    const height = node.offsetHeight
    if (height && axis.setSize(i, height)) changed = true
  })
  if (changed) geometry.value++
  const target = atEnd ? range.value.logical : axis.getOffset(anchor) + Math.min(within, axis.getSize(anchor) - 1)
  if (changed || top.value > range.value.logical || Math.abs(range.value.toPhysical(top.value) - nativeTop.value) > 0.5)
    go(target)
}
watch([lines, visible, editing, fixed, estimate], () => {
  const el = viewport.value
  if (!observer || !el) return
  observer.disconnect()
  observer.observe(el)
  grid.value!.querySelectorAll<HTMLElement>('[data-line], [data-measure-col]').forEach(node => observer!.observe(node))
  schedule()
}, { flush: 'post' })
onMounted(() => {
  observer = new ResizeObserver(schedule)
  observer.observe(viewport.value!)
  schedule()
})
onBeforeUnmount(() => {
  observer?.disconnect()
  cancelAnimationFrame(frame)
  blocks.value?.dispose()
})
defineExpose({ scrollToRow, refresh, resetWidths, resetColumns: restore })
</script>
<style scoped src="./grid.css"></style>
