<template>
  <div style="width: 680px">
    <SJFTable :rows="rows" :columns="columns" :height="320" />
    <SJFTable :rows="rows.slice(0, 1)" :columns="flat" :height="180"
      :sidebar="false" :reorderable="false" :summary-row="{ name: '全部', amount: 4250 }" />
    <SJFTable :rows="[]" :columns="flat" :height="160" :sidebar="false" />
    <SJFTable v-for="size in sizes" :key="size" editable :size="size" :sidebar="false"
      :rows="editRows" :columns="editColumns" :height="180" :row-height="size === 'mn' ? 20 : 'auto'">
      <template #cell-text><SJFInput label="Direct text" /></template>
      <template #cell-description><SJFTextarea label="Direct textarea" /></template>
      <template #cell-statusSlot><SJFSelect label="Direct select" :options="statuses" /></template>
      <template #edit-status="{ value, update }">
        <SJFSelect aria-label="Status" :model-value="value" :options="statuses" @change="update" />
      </template>
    </SJFTable>
    <SJFTable ref="reuseTable" class="reuse-grid" editable :rows="records" :columns="reuseColumns" :height="246"
      :sidebar="false" row-key="id" :row-height="36">
      <template #cell-state="{ row, value }">
        <span class="state" :class="{ odd: row.odd }" :style="{ color: row.odd ? 'red' : 'blue' }">{{ value }}</span>
      </template>
      <template #cell-local><SJFInput label="Local draft" /></template>
    </SJFTable>
  </div>
</template>

<script setup vapor lang="ts">
import { ref } from 'vue'
import SJFInput from '@/components/Input/index.vue'
import SJFTextarea from '@/components/Textarea/index.vue'
import SJFSelect from '@/components/Select/index.vue'
import SJFTable from '@/components/Table/index.vue'
import type { SjfTableColumn } from '@/components/Table'

const records = ref(Array.from({length: 500}, (_, id) => ({
  id, name: 'Name ' + id, state: 'State ' + id, odd: id % 2 === 1,
})))
const reuseTable = ref<{ refresh: () => void }>()
const reuseColumns = ref<SjfTableColumn[]>([
  { field: 'name', title: 'Name', pinned: 'left' },
  { field: 'state', title: 'State' },
  { field: 'local', title: 'Local' },
  ...Array.from({length: 20}, (_, n) => ({ field: 'other' + n, title: 'Column ' + n })),
  { field: 'id', title: 'ID', pinned: 'right' },
])
defineExpose({
  restyle() {
    reuseColumns.value[1] = { field: 'state', title: 'State', width: 178, align: 'right', wrap: true }
  },
  refresh() { reuseTable.value?.refresh() },
  rename() {
    Object.assign(records.value[0], { name: 'Updated', state: 'Updated state', odd: true })
  },
  replace() {
    records.value[0] = { id: 700, name: 'New', state: 'New state', odd: false }
  },
})
const sizes = ['mn', 'nm', 'lg'] as const
const statuses = [{ label: 'Ready', value: 'ready' }, { label: 'Sent', value: 'sent' }]
const editRows = [{ id: 1, name: 'Wrapped text on several lines', amount: 12, flag: false, status: 'ready' }]
const editColumns: SjfTableColumn[] = [
  { field: 'name', title: 'Name', wrap: true, width: 90 },
  { field: 'amount', title: 'Amount', align: 'right', width: 65 },
  { field: 'flag', title: 'Flag', width: 60 },
  { field: 'status', title: 'Status', width: 96 },
  { field: 'text', title: 'Text', width: 80 },
  { field: 'description', title: 'Description', width: 90, wrap: true },
  { field: 'statusSlot', title: 'Select', width: 'auto', maxWidth: 160 },
]
const rows = Array.from({ length: 50 }, (_, id) => ({ id, name: 'Row ' + id, amount: id }))
const flat = [{ field: 'name', title: 'Name' }, { field: 'amount', title: 'Amount' }]
const columns: SjfTableColumn[] = [
  { field: 'id', title: 'ID', pinned: 'left' },
  { title: 'Detail', children: [
    flat[0],
    { title: 'Measures', children: Array.from({ length: 32 }, (_, n) => ({
      field: 'metric' + n, title: 'Metric ' + n,
    })) },
  ] },
  { ...flat[1], summary: 'sum', pinned: 'right' },
]
</script>
