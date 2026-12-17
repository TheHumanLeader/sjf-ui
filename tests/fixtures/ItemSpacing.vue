<template>
  <SJFTabs size="sm" :items="tabs" />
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
import SJFTabs from '@/components/Tabs/index.vue'
import SJFList from '@/components/List/index.vue'
import SJFItem from '@/components/Item/index.vue'
import SJFIcon from '@/components/Icon/index.vue'

const tabs = ['对象', 'SQL', '应用分配 (0)', '调用追踪'].map(label => ({ label, value: label }))
</script>
