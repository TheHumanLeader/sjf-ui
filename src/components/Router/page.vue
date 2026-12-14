<template>
  <div class="sjf-route-page">
    <component :is="component" />
  </div>
</template>

<script setup vapor lang="ts">
import { onActivated, onDeactivated, onErrorCaptured, onMounted } from 'vue'
import type { RouteRegistry } from './index'

const props = defineProps<{
  component: RouteRegistry['component']
  enter: () => void
  report: (error: unknown) => false | undefined
}>()

let entered = false
let mountFailed = false

function enter() {
  if (entered || mountFailed) return
  entered = true
  props.enter()
}

onMounted(enter)
onActivated(enter)
onDeactivated(() => { entered = false })
onErrorCaptured((error) => {
  if (!entered) mountFailed = true
  return props.report(error)
})
</script>
