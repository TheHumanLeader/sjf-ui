<template>
  <SJFItem
    v-for="node in props.nodes"
    :key="node.key"
    :value="node.value"
    :title="node.title"
    :subtitle="node.subtitle"
    :icon="node.icon"
    :disabled="node.disabled"
  >
    <template v-if="node.children" #children>
      <TreeItems :nodes="node.children" />
    </template>
  </SJFItem>
</template>

<script setup vapor lang="ts">
import SJFItem from '../Item/index.vue'

export interface TreeItem {
  key: string | number | symbol
  value: unknown
  title?: string
  subtitle?: string
  icon?: string
  disabled: boolean
  children?: TreeItem[]
}
const props = defineProps<{ nodes: TreeItem[] }>()
</script>
