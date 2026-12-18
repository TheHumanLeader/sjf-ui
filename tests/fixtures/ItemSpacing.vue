<template>
  <template v-for="size in SJF_BUILTIN_SIZE_ORDER" :key="size">
    <SJFList type="tabs" horizontal :size="size" v-model="active">
      <SJFItem v-for="tab in tabs" :key="tab.value" :value="tab.value" :title="tab.label" :icon="tab.icon" />
    </SJFList>
    <SJFList type="tabs" horizontal :size="size" :list="tabs" item-title="label" />
    <SJFList type="tabs" horizontal :size="size" item-height-mode="fixed">
      <SJFItem v-for="tab in tabs" :key="tab.value" :value="tab.value" :title="tab.label" :icon="tab.icon" />
    </SJFList>
  </template>
  <SJFList size="sm">
    <SJFItem title="普通列表" />
  </SJFList>
  <SJFList type="menu" size="sm" style="width: 200px">
    <SJFItem title="纯文字" />
    <SJFItem title="仅前置" icon="edit" />
    <SJFItem title="仅后置">
      <template #append><kbd>Ctrl+S</kbd></template>
    </SJFItem>
    <SJFItem title="前后都有" icon="share">
      <template #append><SJFIcon name="chevron_right" size="sm" /></template>
    </SJFItem>
  </SJFList>
</template>

<script setup vapor lang="ts">
import { SJF_BUILTIN_SIZE_ORDER } from '@/core/size'
import { ref } from 'vue'
import SJFList from '@/components/List/index.vue'
import SJFItem from '@/components/Item/index.vue'
import SJFIcon from '@/components/Icon/index.vue'

const active = ref<unknown>('对象')
const tabs: { label: string; value: string; icon?: string }[] = [
  ...['对象', 'SQL', '应用分配 (0)', '调用追踪'].map(label => ({ label, value: label })),
  { label: '设置', value: 'settings', icon: 'settings' },
]
</script>
