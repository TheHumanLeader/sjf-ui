<template>
  <div v-if="props.tree" class="sjf-list-tree-node" role="none">
    <slot />
    <div
      v-if="props.groupId"
      :id="props.groupId"
      class="sjf-item-branch"
      role="group"
      :inert="!props.expanded"
      :aria-hidden="props.expanded ? undefined : 'true'"
    >
      <div class="sjf-list-tree-group">
        <span class="sjf-list-tree-connector" aria-hidden="true" />
        <slot name="children" />
      </div>
    </div>
  </div>
  <slot v-else />
</template>

<script setup vapor lang="ts">
const props = defineProps<{ tree: boolean; groupId?: string; expanded: boolean }>()
defineSlots<{ default: () => unknown; children: () => unknown }>()
</script>

<style scoped>
.sjf-item-branch {
  display: grid;
  min-width: 0;
  grid-template-rows: 1fr;
  transition:
    grid-template-rows var(--sjf-motion-slow, 260ms) var(--sjf-motion-ease-standard, ease),
    grid-template-columns var(--sjf-motion-slow, 260ms) var(--sjf-motion-ease-standard, ease),
    opacity var(--sjf-motion-normal, 180ms) ease,
    visibility 0s;
}
.sjf-item-branch[inert] {
  grid-template-rows: 0fr;
  opacity: 0;
  visibility: hidden;
  transition-delay: 0s, 0s, 0s, var(--sjf-motion-slow, 260ms);
}
.sjf-list-tree-group {
  min-height: 0;
  min-width: 0;
  overflow: hidden;
}
</style>
