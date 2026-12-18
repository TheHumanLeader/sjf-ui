<template>
  <div style="width: 360px; position: relative">
    <div v-if="open" ref="files" class="file-host" v-sjf-scrollbar style="max-height: 180px"
      :thickness="size" @reach-bottom="reached++">
      <div class="files" style="height: 180px"></div>
    </div>
    <div class="log-host" style="height: 200px">
      <LogScrollbar />
      <div class="sjf-scrollbar__plane" :style="planeStyle">
        <div class="sjf-scrollbar__window" :style="windowStyle">
          <div v-for="index in indices" :key="index" :data-index="index" :style="rowStyle">{{ index + 1 }}</div>
        </div>
      </div>
    </div>
    <div v-if="open" class="controlled" v-sjf-scrollbar="external" style="height: 80px" thickness="8" :reserve="false">
      <div style="height: 300px"></div>
    </div>
    <div v-if="open" class="plain" style="height: 72px">
      <SJFScrollbar :thickness="size ?? 4" :reserve="false" />
      <div style="height: 200px"></div>
    </div>
  </div>
</template>
<script setup vapor lang="ts">
import { ref, useTemplateRef } from 'vue'
import { SJFScrollbar, useVirtualScroll } from '@/index'

const files = useTemplateRef<HTMLDivElement>('files')
const open = ref(true)
const size = ref<number>()
const reached = ref(0)
const external = new SJFScrollbar({ thickness: 3 })
const LogScrollbar = new SJFScrollbar({
  reserve: false, thickness: 5, virtual: { count: 10_000_000, itemHeight: 40, overscan: 2 },
})
const { indices, planeStyle, windowStyle, rowStyle } = useVirtualScroll(LogScrollbar)
defineExpose({
  jump: (index: number) => LogScrollbar.scrollToIndex(index),
  getLog: () => LogScrollbar, getFiles: () => files.value?.$sjf?.scrollbar, getExternal: () => external,
  toggle: () => { open.value = !open.value }, resize: (n: number) => { size.value = n },
  hits: () => reached.value,
})
</script>
