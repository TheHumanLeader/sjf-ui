<template>
  <span ref="marker" hidden aria-hidden="true"></span>
</template>

<script setup vapor lang="ts">
import { onMounted, ref, watch } from 'vue'
import { bindScrollbar } from './controller'
import type { SjfScrollbarInstance, SjfScrollbarProps } from './index'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<SjfScrollbarProps & { controller: SjfScrollbarInstance }>(), {
  reserve: undefined,
  animation: undefined,
})
const marker = ref<HTMLElement | null>(null)
onMounted(() => {
  watch(() => props.target, (target, _, cleanup) => {
    const host = target ?? marker.value?.parentElement
    if (host) cleanup(bindScrollbar(host, props.controller, props))
  }, { immediate: true, flush: 'post' })
})
</script>
