<template>
  <div style="width: 680px">
    <SJFTable :rows="rows" :columns="columns" :height="320" />
    <SJFTable :rows="rows.slice(0, 1)" :columns="flat" :height="180"
      :sidebar="false" :reorderable="false" :summary-row="{ name: '全部', amount: 4250 }" />
    <SJFTable :rows="[]" :columns="flat" :height="160" :sidebar="false" />
  </div>
</template>

<script setup vapor lang="ts">
import SJFTable from '@/components/Table/index.vue'
import type { SjfTableColumn } from '@/components/Table'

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
