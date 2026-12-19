<template>
  <SJFSelect v-model="connection" label="主数据源" placeholder="选择连接" :options="options" clearable />
  <SJFSelect label="协作者" size="sm" :options="options" searchable multiple clearable />
  <SJFSelect label="不可用" size="lg" disabled />
  <SJFSelect aria-label="无可见标签" />
  <SJFSelect label="嵌入" :label-option="{ bare: true }" />
  <SJFForm label-mode="vertical">
    <SJFSelect label="垂直" />
    <SJFSelect label="浮动" mode="m3" />
  </SJFForm>
  <SJFForm cell><SJFSelect label="表格编辑" /></SJFForm>
  <SJFTextarea label="备注" placeholder="输入备注" />
  <SJFInputNumber label="数量" placeholder="输入数量" />
</template>

<script setup vapor lang="ts">
import { ref } from 'vue'
import SJFForm from '@/components/Form/index.vue'
import SJFSelect from '@/components/Select/index.vue'
import SJFTextarea from '@/components/Textarea/index.vue'
import SJFInputNumber from '@/components/InputNumber/index.vue'

const connection = ref<string | number | (string | number)[] | null>(null)
const options = [{ value: 'sqlite', label: '系统默认 SQLite · sqlite' }]
</script>
