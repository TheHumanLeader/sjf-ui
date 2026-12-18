<template>
  <div class="column-editor">
    <SJFInput type="search" v-model="query" placeholder="搜索列名、字段或分组" aria-label="搜索列与分组" />
    <div class="filters">
      <SJFButton variant="plain" v-for="option in options" :key="option" type="button" :aria-pressed="filter === option"
        @click="filter = option">{{ option }}</SJFButton>
    </div>
    <div v-if="query.trim() || filter !== '全部'" class="matches">
      <span>匹配 {{ matches.size }} 列</span>
      <SJFButton variant="plain" type="button" :disabled="!matches.size" @click="only">仅显示匹配列</SJFButton>
      <SJFButton variant="plain" type="button" @click="clear">清除筛选</SJFButton>
    </div>
    <p v-else-if="props.reorderable" class="hint">拖动左侧手柄排序，拖到组名中间可加入分组。</p>
    <div class="fields" ref="fields" @pointermove="track" @pointerup="release"
      @lostpointercapture="cancel" @keydown.esc="cancel">
      <template v-for="item in filtered" :key="item.id">
        <div class="item" :data-node="item.id" :class="[{ group: !item.leaf, moving: source?.id === item.id },
            target?.id === item.id ? placement : '']">
          <span v-if="props.reorderable" class="handle" title="拖动调整顺序" @pointerdown.prevent="begin($event, item)">
            <SJFIcon name="drag_indicator" size="sm" />
          </span>
          <SJFCheckbox text="" :label-option="{ bare: true }" :aria-label="'显示' + item.title" :model-value="item.checked"
            :indeterminate="item.partial" :disabled="item.checked && item.end - item.start === props.shown"
            @change="emit('change', { type: 'toggle', item })" />
          <SJFButton variant="plain" type="button" class="title"
            :title="item.title" :aria-expanded="item.leaf ? undefined : expanded(item)"
            @click="item.leaf ? details(item) : fold(item.id)">
            <i v-for="(kind, depth) in guides.get(item.id)" :key="depth" aria-hidden="true" class="guide" :class="kind"></i>
            <i v-if="!item.leaf" class="branch" :class="{ open: expanded(item) }">
              <SJFIcon :name="expanded(item) ? 'expand_more' : 'chevron_right'" size="mn" />
            </i>
            <span>{{ item.title }}</span>
          </SJFButton>
          <div v-if="item.leaf" class="width"><SJFInputNumber size="sm" :controls="false" :allow-empty="false" :aria-label="item.title + '列宽'" title="列宽 (px)"
            :min="item.leaf.minWidth ?? 64" :max="item.leaf.maxWidth ?? 1200"
            :model-value="item.width" @change="width(item, $event)" /></div>
          <small v-else>{{ item.end - item.start }} 列</small>
          <div class="pin">
            <SJFSelect :aria-label="item.title + '固定位置'" :model-value="item.pin ?? ''" :options="pins"
              size="sm" @change="pin(item, $event)" />
          </div>
          <SJFButton variant="plain" type="button" class="more" :aria-label="item.title + '更多设置'" :aria-expanded="active === item.id" @click="details(item)">
            <SJFIcon name="more_horiz" size="sm" />
          </SJFButton>
        </div>
        <div v-if="active === item.id" class="details">
          <SJFForm native @submit.prevent="save(item)">
            <SJFInput type="text" aria-label="分组名称" v-model="title" placeholder="输入新组名" />
            <SJFButton variant="plain" type="submit" :disabled="!title.trim()">{{ renaming ? '重命名' : '新建分组' }}</SJFButton>
          </SJFForm>
          <div class="commands">
            <SJFButton variant="plain" v-if="item.leaf" type="button" @click="apply({ type: 'width', item })">重置列宽</SJFButton>
            <SJFButton variant="plain" v-else type="button" @click="renaming = !renaming; title = renaming ? item.title : ''">{{ renaming ? '新建外层分组' : '重命名分组' }}</SJFButton>
            <SJFButton variant="plain" v-if="item.level" type="button" @click="apply({ type: 'lift', item })">移出分组</SJFButton>
            <SJFButton variant="plain" v-if="!item.leaf" type="button" @click="apply({ type: 'ungroup', item })">解散分组</SJFButton>
          </div>
        </div>
      </template>
      <p v-if="!filtered.length" class="hint">没有匹配的列或分组</p>
    </div>
  </div>
</template>
<script setup vapor lang="ts">
import SJFForm from '../Form/index.vue'
import SJFInputNumber from '../InputNumber/index.vue'
import SJFCheckbox from '../Checkbox/index.vue'
import SJFInput from '../Input/index.vue'
import SJFButton from '../Button/index.vue'
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import SJFSelect from '../Select/index.vue'
import SJFIcon from '../Icon/index.vue'
import { bounded } from './settings'
import { treeGuides } from './columnSettings'
import type { ColumnAction, ColumnItem, Placement } from './columnSettings'

const props = defineProps<{ items: ColumnItem[]; shown: number; reorderable: boolean }>()
const emit = defineEmits<{ change: [action: ColumnAction] }>()
const fields = ref<HTMLElement | null>(null)
const query = ref('')
const collapsed = ref(new Set<string>())
const active = ref('')
const title = ref('')
const renaming = ref(false)
const options = ['全部', '已显示', '已隐藏', '左固定', '右固定'] as const
const filter = ref<typeof options[number]>('全部')
const matches = computed(() => {
  const q = query.value.trim().toLowerCase()
  const result = new Set<string>()
  let matchEnd = 0
  for (const item of props.items) {
    if (!item.leaf) {
      if (q && item.title.toLowerCase().includes(q)) matchEnd = Math.max(matchEnd, item.end)
      continue
    }
    if (q && item.start >= matchEnd && !item.title.toLowerCase().includes(q) && !item.leaf.field.toLowerCase().includes(q)) continue
    if (filter.value === '已显示' && !item.checked || filter.value === '已隐藏' && item.checked ||
      filter.value === '左固定' && item.pin !== 'left' || filter.value === '右固定' && item.pin !== 'right') continue
    result.add(item.leaf.field)
  }
  return result
})
function clear() {
  filter.value = '全部'
  query.value = ''
}
function only() {
  emit('change', { type: 'only', fields: matches.value })
  clear()
  collapsed.value.clear()
}
watch([query, filter], () => {
  collapsed.value.clear()
  if (fields.value) fields.value.scrollTop = 0
})
const filtered = computed(() => {
  if (query.value.trim() || filter.value !== '全部') {
    const leaves = props.items.filter(item => item.leaf)
    let skip = 0
    return props.items.filter(item => {
      if (item.start < skip) return false
      if (collapsed.value.has(item.id)) skip = item.end
      for (let i = item.start; i < item.end; i++) {
        if (matches.value.has(leaves[i].leaf!.field)) return true
      }
      return false
    })
  }
  let skip = 0
  return props.items.filter(item => {
    if (item.start < skip) return false
    if (collapsed.value.has(item.id)) skip = item.end
    return true
  })
})
function expanded(item: ColumnItem) {
  return !collapsed.value.has(item.id)
}
const guides = computed(() => treeGuides(filtered.value))
function fold(id: string) {
  if (!collapsed.value.delete(id)) collapsed.value.add(id)
}
function details(item: ColumnItem) {
  active.value = active.value === item.id ? '' : item.id
  renaming.value = !item.leaf
  title.value = renaming.value ? item.title : ''
}
function apply(action: ColumnAction) {
  active.value = ''
  emit('change', action)
}
function save(item: ColumnItem) {
  if (!title.value.trim()) return
  apply({ type: renaming.value ? 'rename' : 'create', item, title: title.value })
}
const pins = [
  { label: '不固定', value: '' }, { label: '左固定', value: 'left' }, { label: '右固定', value: 'right' },
]
function pin(item: ColumnItem, value: unknown) {
  apply({ type: 'pin', item, pin: value === 'left' || value === 'right' ? value : undefined })
}
function width(item: ColumnItem, value: number | null) {
  if (value == null || value === item.width) return
  const width = bounded(value, item.width, item.leaf?.minWidth ?? 64, item.leaf?.maxWidth ?? 1200)
  emit('change', { type: 'width', item, width })
}

const source = shallowRef<ColumnItem>()
const target = shallowRef<ColumnItem>()
const placement = ref<Placement>('before')
let pointer = -1, frame = 0, x = 0, y = 0
function begin(event: PointerEvent, item: ColumnItem) {
  if (!event.isPrimary || event.button !== 0) return
  pointer = event.pointerId
  fields.value!.setPointerCapture(pointer)
  source.value = item
}
function track(event: PointerEvent) {
  if (pointer !== event.pointerId) return
  x = event.clientX
  y = event.clientY
  if (!frame) locate()
}
function locate() {
  frame = 0
  const area = fields.value, from = source.value
  const node = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-node]')
  target.value = undefined
  if (!area || !from || !node || !area.contains(node)) return
  const item = filtered.value.find(item => item.id === node.dataset.node)
  if (item && !(item.start >= from.start && item.end <= from.end && item.level >= from.level)) {
    const box = node.getBoundingClientRect()
    const ratio = (y - box.top) / box.height
    placement.value = !item.leaf && ratio > .25 && ratio < .75 ? 'inside'
      : Math.abs(ratio - .5) < .06 ? (item.start > from.start ? 'after' : 'before')
      : ratio < .5 ? 'before' : 'after'
    target.value = item
  }
  const rect = area.getBoundingClientRect()
  const old = area.scrollTop
  if (y < rect.top + 16) area.scrollTop -= 8
  else if (y > rect.bottom - 16) area.scrollTop += 8
  if (old !== area.scrollTop) frame = requestAnimationFrame(locate)
}
function cancel() {
  if (frame) cancelAnimationFrame(frame)
  frame = 0
  pointer = -1
  source.value = target.value = undefined
}
function release(event: PointerEvent) {
  if (event.pointerId !== pointer) return
  if (source.value && target.value) {
    collapsed.value.delete(target.value.id)
    apply({ type: 'move', item: source.value, target: target.value, placement: placement.value })
  }
  cancel()
}
onBeforeUnmount(cancel)
</script>
<style scoped>
.column-editor { display: flex; flex-direction: column; gap: 8px; min-height: 0; }
.filters, .matches { display: flex; gap: 5px; align-items: center; flex-wrap: wrap; }
.filters button { border-radius: 5px; padding: 5px 9px; color: var(--md-sys-color-on-surface-variant); }
.filters button[aria-pressed="true"] { background: var(--md-sys-color-primary-container); color: var(--md-sys-color-on-primary-container); }
.matches span { margin-right: auto; }
.matches button { color: var(--accent); margin-left: 6px; }
.matches button:disabled { opacity: .5; }
.hint, small { color: var(--md-sys-color-on-surface-variant); }
.hint { margin: 0; font-size: .94em; }
.fields { min-height: 0; overflow: auto; scrollbar-width: thin; overscroll-behavior: contain; padding-bottom: 8px; }
.item { display: flex; align-items: center; gap: 6px; padding: 4px 3px; min-height: 36px; border-bottom: 1px solid var(--line); }
.group { background: var(--md-sys-color-surface-container-low); }
.group .title { font-weight: 650; }
.title {
  --guide-color: color-mix(in srgb, var(--md-sys-color-on-surface-variant) 52%, transparent);
  display: flex; align-items: center; flex: 1; min-width: 52px; align-self: stretch;
}
.guide, .branch { position: relative; flex: 0 0 16px; align-self: stretch; display: grid; place-items: center; }
.guide:not(.blank)::before, .branch.open::after {
  content: ''; position: absolute; left: 8px; top: -5px; bottom: -5px; border-left: 1px solid var(--guide-color);
}
.guide.end::before { bottom: 50%; }
.guide.fork::after, .guide.end::after {
  content: ''; position: absolute; left: 8px; top: 50%; width: 7px; border-top: 1px solid var(--guide-color);
}
.branch.open::after { top: calc(50% + 6px); }
.title > span { margin-left: 3px; }
.title span { text-overflow: ellipsis; overflow: hidden; white-space: nowrap; }
.handle, .more { display: grid; place-items: center; color: var(--md-sys-color-on-surface-variant); }
.handle { cursor: grab; touch-action: none; user-select: none; }
.moving { opacity: .48; }
.before { box-shadow: inset 0 2px var(--accent); }
.after { box-shadow: inset 0 -2px var(--accent); }
.item.inside, .item:hover { background: color-mix(in srgb, var(--accent) 7%, var(--paper)); }
.item.inside { outline: 1px solid var(--accent); outline-offset: -1px; }
.width, small { flex: 0 0 56px; text-align: right; }
.pin { flex: none; width: 76px; }
.details { background: var(--md-sys-color-surface-container-low); padding: 8px 10px; }
form, .commands { display: flex; align-items: center; gap: 12px; }
form > :first-child { flex: 1; }
.commands { flex-wrap: wrap; margin-top: 8px; }
.details button, .more:hover { color: var(--accent); }
.details button:disabled { opacity: .5; }
</style>
