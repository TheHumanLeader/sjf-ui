<template>
  <form class="query-editor" @submit.prevent="apply">
    <div class="body">
      <QueryGroup :group="draft.group" :columns="available" :depth="0" />
      <QueryGroup v-if="draft.headers.length" :group="{ items: draft.headers }"
        :columns="available" :depth="0" :has-previous="!!draft.group.items.length" header />
      <p v-if="!available.length">当前没有可查询的列</p>
      <details @toggle="reveal">
        <summary>SJF-Query 请求预览</summary>
        <pre v-if="result.preview" aria-label="SJF-Query">{{ result.preview }}</pre>
        <p v-else>{{ result.error ? '请先完善查询条件' : '未设置条件，将提交空字符串。' }}</p>
      </details>
    </div>
    <p v-if="result.error" class="error" role="alert">{{ result.error }}</p>
    <div class="actions">
      <button type="button" :disabled="!draft.headers.length && !draft.group.items.length" @click="clear">清空全部</button>
      <button type="submit" class="primary" :disabled="!!result.error">应用查询</button>
    </div>
  </form>
</template>
<script setup vapor lang="ts">
import { computed, ref, watch } from 'vue'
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
function reveal(event: Event) {
  const details = event.currentTarget as HTMLDetailsElement
  if (details.open && details.parentElement) {
    const body = details.parentElement
    body.scrollTop += details.getBoundingClientRect().top - body.getBoundingClientRect().top
  }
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
details { margin-top: auto; border-top: 1px solid var(--line); }
summary { cursor: pointer; padding-block: 12px; color: var(--md-sys-color-on-surface-variant); font-weight: 600; }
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
