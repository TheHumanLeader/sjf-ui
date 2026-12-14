<template>
  <Transition :name="typeof transition === 'string' ? transition : 'sjf-route'" :css="transition !== false" mode="out-in">
    <KeepAlive :include="cachedNames">
      <component :is="page" />
    </KeepAlive>
  </Transition>
</template>

<script setup vapor lang="ts">
import type { VaporComponent } from 'vue'

defineProps<{
  page?: VaporComponent
  cachedNames: string[]
  transition: boolean | string
}>()
</script>

<style>
.sjf-route-enter-active {
  transition: opacity var(--sjf-motion-enter) var(--sjf-motion-ease-enter);
}

.sjf-route-leave-active {
  transition: opacity var(--sjf-motion-leave) var(--sjf-motion-ease-leave);
}

.sjf-route-enter-from,
.sjf-route-leave-to {
  opacity: 0;
}
</style>
