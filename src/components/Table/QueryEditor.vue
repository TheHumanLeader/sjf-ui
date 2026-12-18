<template>
  <SJFForm native class="query-editor" @submit.prevent="apply">
    <div ref="body" class="body">
      <QueryGroup :group="draft.group" :columns="available" :depth="0" />
      <QueryGroup v-if="draft.headers.length" :group="{ items: draft.headers }"
        :columns="available" :depth="0" :has-previous="!!draft.group.items.length" header />
      <p v-if="!available.length">当前没有可查询的列</p>
      <SJFCollapse class="preview" label="SJF-Query 请求预览" @update:model-value="reveal">
        <template #content>
        <pre v-if="result.preview" aria-label="SJF-Query">{{ result.preview }}</pre>
        <p v-else>{{ result.error ? '请先完善查询条件' : '未设置条件，将提交空字符串。' }}</p>
      </template>
      </SJFCollapse>
    </div>
    <p v-if="result.error" class="error" role="alert">{{ result.error }}</p>
    <div class="actions">
      <SJFButton variant="plain" type="button" :disabled="!draft.headers.length && !draft.group.items.length" @click="clear">清空全部</SJFButton>
      <SJFButton variant="filled" type="submit" class="primary" :disabled="!!result.error">应用查询</SJFButton>
    </div>
  </SJFForm>
</template>
<script setup vapor lang="ts">
import SJFCollapse from '../Collapse/index.vue'
import SJFForm from '../Form/index.vue'
import SJFButton from '../Button/index.vue'
import { computed, nextTick, ref, watch } from 'vue'
import { queryOperators } from '../../core/query'
import QueryGroup from './QueryGroup.vue'
import { prepareQuery, queryDraft } from './query'
import type { SjfTableFilter, SjfTableLeaf } from './index'

const props = defineProps<{ columns: SjfTableLeaf[]; condition: string; filters: SjfTableFilter[] }>()
const emit = defineEmits<{ apply: [condition: string, filters: SjfTableFilter[]] }>()
const available = computed(() => props.columns.filter(col => queryOperators(col).length))
const snapshot = () => queryDraft(props.condition, props.filters, props.columns)
const draft = ref(snapshot())
watch([() => props.condition, () => props.filters], () => { draft.value = snapshot() })
const result = computed(() => {
  try { return { ...prepareQuery(draft.value, props.columns), error: undefined } }
  catch (e) { return { error: (e as Error).message, preview: '', condition: undefined } }
})
function apply() {
  const current = result.value
  if (current.condition !== undefined) emit('apply', current.condition, current.filters)
}
const body = ref<HTMLElement | null>(null)
function reveal(open: boolean) {
  if (open) void nextTick(() => body.value?.querySelector('.preview')?.scrollIntoView({ block: 'nearest' }))
}
function clear() {
  draft.value = queryDraft('', [], props.columns)
}
</script>
<style scoped>
.query-editor, .body { display: flex; flex-direction: column; min-height: 0; }
.query-editor { flex: 1; }
.body { flex: 1; overflow: auto; scrollbar-width: thin; padding: 0 4px 12px 2px; gap: 12px; }
p { margin: 0; color: var(--md-sys-color-on-surface-variant); line-height: 1.55; }
.preview { margin-top: auto; border-top: 1px solid var(--line); padding-block: 5px; }
pre {
  margin: 0; padding: 12px; font: 13px/1.6 Consolas, monospace; white-space: pre-wrap;
  overflow-wrap: anywhere; user-select: text; background: var(--md-sys-color-surface-container-low); border-radius: 6px;
}
.actions { display: flex; justify-content: space-between; border-top: 1px solid var(--line); padding: 10px 0; }
button { padding: 8px 12px; color: var(--accent); border-radius: 5px; }
button:disabled { opacity: .5; }
.primary { background: var(--accent); color: var(--md-sys-color-on-primary); font-weight: 600; }
.error { color: var(--md-sys-color-error); padding-block: 5px; }
</style>
