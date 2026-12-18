<template>
  <section class="query-group" :class="{ nested: props.depth, headers: props.header }">
    <div class="heading">
      <strong>{{ props.header ? '表头筛选' : props.depth ? '条件分组' : '查询条件' }}</strong>
      <SJFButton variant="plain" v-if="props.depth" type="button" class="remove" aria-label="删除分组" @click="emit('remove')">
        <SJFIcon name="close" size="sm" />
      </SJFButton>
    </div>
    <div v-for="(item, i) in props.group.items" :key="i" class="entry" :class="{ aligned: props.hasPrevious || props.group.items.length > 1 }">
      <div v-if="i > 0 || props.hasPrevious" class="join">
        <SJFSelect v-model="item.join" aria-label="条件关系" :options="relations" size="sm" />
      </div>
      <QueryGroup v-if="'items' in item" :group="item" :columns="props.columns" :depth="props.depth + 1"
        @remove="remove(i)" />
      <div v-else class="rule" :class="{ wide: ['between', 'in', 'not in'].includes(item.operator) }">
        <span v-if="props.header" class="field" :title="item.field">{{ column(item.field)?.title ?? item.field }}</span>
        <SJFSelect v-else aria-label="查询字段" :title="item.field" :model-value="item.field" size="nm"
          :options="fields" searchable placeholder="搜索列名" @change="changeField(item, $event)" />
        <SJFSelect v-model="item.operator" aria-label="查询运算符" :options="supported(item.field)" size="nm" />
        <div class="values">
          <SJFInput size="nm" v-model="item.value" aria-label="查询值" :placeholder="valuePlaceholder(item.operator, '输入值')" />
          <template v-if="item.operator === 'between'">
            <span>至</span>
            <SJFInput size="nm" v-model="item.upper" aria-label="查询上限" placeholder="上限" />
          </template>
        </div>
        <SJFButton variant="plain" type="button" class="remove" :aria-label="props.header ? '删除表头筛选' : '删除查询'" @click="remove(i)">
          <SJFIcon name="close" size="sm" />
        </SJFButton>
      </div>
    </div>
    <div v-if="!props.header" class="add">
      <SJFButton variant="plain" type="button" class="add-query" :disabled="!props.columns.length" @click="add(false)">
        <SJFIcon name="add" size="sm" />添加查询
      </SJFButton>
      <SJFButton variant="plain" type="button" :disabled="!props.columns.length || props.depth >= 31" @click="add(true)">
        <SJFIcon name="account_tree" size="sm" />添加分组
      </SJFButton>
    </div>
  </section>
</template>
<script setup vapor lang="ts">
import SJFInput from '../Input/index.vue'
import SJFButton from '../Button/index.vue'
import { computed } from 'vue'
import SJFSelect from '../Select/index.vue'
import SJFIcon from '../Icon/index.vue'
import { queryLabels, queryOperators } from '../../core/query'
import { valuePlaceholder, type DraftGroup } from './query'
import type { SjfTableFilter, SjfTableLeaf } from './index'

const props = defineProps<{ group: DraftGroup; columns: SjfTableLeaf[]; depth: number; header?: boolean; hasPrevious?: boolean }>()
const emit = defineEmits<{ remove: [] }>()
const relations = [{ label: '且', value: 'and' }, { label: '或', value: 'or' }]
const fields = computed(() => props.columns.map(col => ({ value: col.field, label: col.title, keywords: col.field })))
function column(field: string) {
  return props.columns.find(col => col.field === field)
}
function supported(field: string) {
  const col = column(field)
  return col ? queryOperators(col).map(value => ({ value, label: queryLabels[value] })) : []
}
function blank(col: SjfTableLeaf): SjfTableFilter {
  return { join: 'and', field: col.field, operator: col.defsQuerySymbol ?? queryOperators(col)[0], value: '' }
}
function changeField(item: SjfTableFilter, value: unknown) {
  if (value === item.field || typeof value !== 'string') return
  const col = column(value)
  if (col) Object.assign(item, blank(col), { join: item.join, upper: undefined })
}
function add(group: boolean) {
  const item = blank(props.columns[0])
  props.group.items.push(group ? { join: 'and', items: [item] } : item)
}
function remove(index: number) {
  props.group.items.splice(index, 1)
}
</script>
<style scoped>
.query-group { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; container-type: inline-size; }
.headers { border-top: 1px solid var(--line); padding-top: 12px; }
.nested { border-left: 2px solid color-mix(in srgb, var(--accent) 38%, var(--paper)); padding: 2px 0 2px 10px; }
.heading, .add, .values, button { display: flex; gap: 6px; align-items: center; min-width: 0; }
.heading { min-height: 26px; }
strong { font-weight: 600; margin-right: auto; }
.nested strong, .remove, .values span { color: var(--md-sys-color-on-surface-variant); }
.entry { position: relative; min-width: 0; --indent: 50px; }
.entry > .join { position: absolute; left: 0; top: 1px; width: 46px; }
.join :deep(.sjf-label) {
  --sjf-label-surface: color-mix(in srgb, var(--accent) 9%, var(--paper));
  --sjf-label-border-color: transparent;
}
.join :deep(.sjf-select) { color: var(--accent); font-weight: 600; }
.join + .nested { border-image: linear-gradient(transparent 34px, color-mix(in srgb, var(--accent) 38%, var(--paper)) 34px) 1; }
.entry.aligned > .rule { margin-left: var(--indent); }
.entry.aligned > .nested > .heading { padding-left: calc(var(--indent) - 12px); }
.rule { display: grid; align-items: center; grid-template-columns: 1.15fr 1fr 1.3fr 24px; gap: 6px; }
.rule > *, .field { min-width: 0; }
.field { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.values > *:not(span) { flex: 1; min-width: 0; }
.remove { grid-row: 1; grid-column: -2; justify-content: center; width: 24px; height: 26px; border-radius: 4px; }
.remove:hover { color: var(--md-sys-color-error); background: var(--md-sys-color-error-container); }
.add button { padding: 7px 10px; border-radius: 5px; color: var(--accent); }
.add-query, .add button:hover { background: color-mix(in srgb, var(--accent) 9%, var(--paper)); }
.add-query:hover { filter: brightness(.97); }
button:disabled { opacity: .45; }
.wide { grid-template-columns: 1.3fr 1fr 24px; }
.wide .values { grid-column: 1 / -2; }
@container (width < 356px) {
  .rule { grid-template-columns: 1.3fr 1fr 24px; }
  .values { grid-column: 1 / -2; }
}
</style>
