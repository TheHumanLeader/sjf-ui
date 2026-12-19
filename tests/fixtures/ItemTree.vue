<template>
  <SJFList type="tree" size="sm" :list="nodes" item-value="id" @select="record" />
  <SJFList type="tree" size="lg" horizontal :list="custom" item-children="items" />
  <SJFList type="tree" v-model="active" show-tree-lines>
    <SJFItem v-model:expanded="open" title="Parent" value="parent" @toggle="toggles++">
      <template #append>
        <SJFButton @click="actions++">Action</SJFButton>
      </template>
      <template #children>
        <SJFItem title="Disabled" value="disabled" disabled />
        <SJFItem title="Child" value="child" />
      </template>
    </SJFItem>
    <SJFItem title="Sibling" value="sibling" />
  </SJFList>
  <SJFItem title="Static" />
  <SJFItem title="Action" @click="actions++" />
  <div id="state">{{ active }}|{{ open }}|{{ toggles }}|{{ actions }}|{{ selection }}</div>
</template>

<script setup vapor lang="ts">
import { ref } from 'vue'
import SJFButton from '@/components/Button/index.vue'
import SJFItem from '@/components/Item/index.vue'
import SJFList from '@/components/List/index.vue'
import type { SjfListSelectPayload } from '@/components/List'

const nodes = [{ id: 1, title: 'Root', children: [
  { id: 2, title: 'Folder', children: [{ id: 3, title: 'File', children: [] }] },
] }]
const custom = [{ title: 'First', items: [{ title: 'Second' }] }]
const active = ref<unknown>('sibling')
const open = ref(true)
const toggles = ref(0)
const actions = ref(0)
const selection = ref('')
function record({ item, value, index }: SjfListSelectPayload) {
  selection.value = [value, index, (item as { title: string }).title].join('/')
}
</script>
