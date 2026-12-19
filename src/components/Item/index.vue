<template>
  <TreeFrame :tree="itemRole === 'treeitem'" :group-id="hasChildren ? groupId : undefined" :expanded="expanded">
    <!-- Item 自身承载 option/tab/treeitem/menuitem 的焦点，按钮无法容纳插槽内的操作。
         回归时验证方向键、Enter/空格和内嵌控件的独立激活。 -->
    <div
      ref="row"
      v-bind="{ ...branchAttrs, ...$attrs }"
      class="sjf-item"
      :class="{
        'is-active': resolvedActive,
        'has-subtitle': hasSubtitle,
        'is-title-only': isTitleOnly,
        'is-fixed-height': list?.itemHeightMode.value === 'fixed',
      }"
      :style="rootStyle"
      :data-active="resolvedActive || undefined"
      :data-size="effectiveSize"
      :role="itemRole"
      :tabindex="!interactive || props.disabled ? undefined : list ? -1 : 0"
      :aria-disabled="props.disabled || undefined"
      :aria-selected="ariaSelected"
      :aria-current="ariaCurrent"
      @mousedown="props.disabled && $event.preventDefault()"
      @click="handleClick"
      @keydown="handleKeydown"
    >
      <span
        v-if="hasPrepend"
        class="sjf-item__prepend"
        :class="{ 'is-icon-box': Boolean(props.icon) && !slots.prepend }"
        :aria-hidden="slots.prepend ? undefined : true"
      >
        <slot name="prepend">
          <SJFIcon v-if="props.icon" :name="props.icon" :size="effectiveSize" />
        </slot>
      </span>

      <span class="sjf-item__content">
        <slot name="content">
          <slot>
            <span v-if="props.title" class="sjf-item__title">{{ props.title }}</span>
            <span v-if="props.subtitle" class="sjf-item__subtitle">{{ props.subtitle }}</span>
          </slot>
        </slot>
      </span>

      <span v-if="slots.append" class="sjf-item__append">
        <slot name="append" />
      </span>
      <SJFButton
        v-if="hasChildren"
        class="sjf-item__toggle"
        variant="plain"
        tabindex="-1"
        :size="effectiveSize"
        :disabled="props.disabled"
        :aria-label="(expanded ? '收起' : '展开') + (props.title ? ' ' + props.title : '')"
        :aria-controls="groupId"
        :aria-expanded="expanded"
        @mousedown.prevent
        @click.stop="toggleBranch"
      >
        <SJFIcon name="chevron_right" :size="effectiveSize" />
      </SJFButton>
    </div>
    <template #children><slot name="children" /></template>
  </TreeFrame>
</template>

<script setup vapor lang="ts">
import { computed, useId, useTemplateRef, type CSSProperties } from 'vue'
import { resolveSjfSizeRecipe, useSjfBaseSize } from '../../core/size'
import SJFButton from '../Button/index.vue'
import TreeFrame from './TreeFrame.vue'
import { useSjfValue } from '../shared/control'
import SJFIcon from '../Icon/index.vue'
import { useSjfListContext } from '../List/context'
import { SJF_ITEM_SIZE_RECIPE, type SjfItemProps } from './index'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<SjfItemProps>(), {
  active: null,
  expanded: undefined,
})
const emit = defineEmits<{
  'update:expanded': [expanded: boolean]
  'update:active': [active: boolean]
  click: [event: MouseEvent]
  select: [active: boolean, event: MouseEvent]
  toggle: [expanded: boolean]
}>()
const slots = defineSlots<{
  default?: () => unknown
  prepend?: () => unknown
  content?: () => unknown
  children?: () => unknown
  append?: () => unknown
}>()

const list = useSjfListContext()
const globalBaseSize = useSjfBaseSize()

const effectiveSize = computed(() => props.size ?? list?.size.value ?? globalBaseSize.value)
const resolvedActive = computed(() =>
  props.active !== null
    ? props.active
    : (props.value !== undefined && list ? list.isActive(props.value) : false),
)
const interactive = computed(() => Boolean(list || props.onClick || props.onSelect || props.active !== null))
const itemRole = computed(() => list?.itemRole.value ?? (interactive.value ? 'button' : undefined))
const row = useTemplateRef<HTMLElement>('row')
const groupId = 'sjf-item-group-' + useId()
const hasChildren = computed(() => itemRole.value === 'treeitem' && Boolean(slots.children))
const expanded = useSjfValue(() => props.expanded, value => emit('update:expanded', value), Boolean(props.defaultExpanded))
const branchAttrs = computed(() => hasChildren.value ? {
  'aria-label': !slots.content && !slots.default ? [props.title, props.subtitle].filter(Boolean).join(' ') || undefined : undefined,
  'aria-controls': groupId,
  'aria-owns': groupId,
  'aria-expanded': expanded.value,
} : {})
const hasPrepend = computed(() => Boolean(slots.prepend || props.icon))
const hasSubtitle = computed(() => Boolean(props.subtitle))
const isTitleOnly = computed(() =>
  Boolean(props.title) && !hasSubtitle.value && !hasPrepend.value &&
  !slots.append && !slots.content && !slots.default,
)
const resolvedSize = computed(() =>
  resolveSjfSizeRecipe(effectiveSize.value, SJF_ITEM_SIZE_RECIPE),
)
const ariaSelected = computed(() =>
  itemRole.value === 'option' || itemRole.value === 'tab' || itemRole.value === 'treeitem'
    ? resolvedActive.value
    : undefined,
)
const ariaCurrent = computed(() =>
  itemRole.value === 'menuitem' && resolvedActive.value ? 'page' : undefined,
)

const rootStyle = computed<CSSProperties>(() => ({
  '--sjf-item-min-height': resolvedSize.value.minHeight,
  '--sjf-item-padding-x': resolvedSize.value.paddingX,
  '--sjf-item-padding-y': resolvedSize.value.paddingY,
  '--sjf-item-gap': resolvedSize.value.gap,
  '--sjf-item-radius': resolvedSize.value.radius,
  '--sjf-item-title-font-size': hasSubtitle.value
    ? resolvedSize.value.compactTitleFontSize
    : resolvedSize.value.titleFontSize,
  '--sjf-item-subtitle-font-size': resolvedSize.value.subtitleFontSize,
  '--sjf-icon-size': resolvedSize.value.iconSize,
  ...(props.activeColor?.trim()
    ? { '--sjf-list-active-color': props.activeColor.trim() }
    : {}),
}))

function handleClick(event: MouseEvent): void {
  if (props.disabled) {
    event.stopPropagation()
    return
  }
  if (!interactive.value) return
  if (event.target instanceof Element && event.target !== event.currentTarget) {
    const control = event.target.closest('button, a[href], input, select, textarea, label, [contenteditable], [tabindex], .sjf-item')
    if (control && control !== event.currentTarget) return
  }
  emit('click', event)

  const active = props.value !== undefined && list
    ? list.select(props.value)
    : !resolvedActive.value

  emit('update:active', active)
  emit('select', active, event)
}

function toggleBranch(): void {
  if (props.disabled) return
  row.value?.focus({ preventScroll: true })
  const next = !expanded.value
  expanded.value = next
  emit('toggle', next)
}

function handleKeydown(event: KeyboardEvent): void {
  if (
    !interactive.value || props.disabled || event.defaultPrevented || event.target !== event.currentTarget
    || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
  ) return

  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    if (!event.repeat) row.value?.click()
    return
  }
  if (itemRole.value !== 'treeitem' || (!hasChildren.value && !props.onToggle)) return
  const state = row.value?.getAttribute('aria-expanded')
  const expand = event.key === 'ArrowRight' && state === 'false'
  const collapse = event.key === 'ArrowLeft' && state === 'true'
  if (!expand && !collapse) return

  event.preventDefault()
  if (hasChildren.value) toggleBranch()
  else emit('toggle', expand)
}
</script>

<style scoped>
.sjf-item {
  --sjf-item-line-height: 1.35;
  box-sizing: border-box;
  width: var(--sjf-item-inline-size, 100%);
  min-width: 0;
  min-height: var(--sjf-item-min-height, 32px);
  display: flex;
  align-items: center;
  gap: var(--sjf-item-gap, 8px);
  padding: var(--sjf-item-padding-y, 4px) var(--sjf-item-padding-x, 8px);
  border-radius: var(--sjf-item-radius, 6px);
  color: inherit;
  text-align: left;
  transition:
    color var(--sjf-motion-duration-short, 120ms) var(--sjf-motion-easing-standard, ease),
    background-color var(--sjf-motion-duration-short, 120ms) var(--sjf-motion-easing-standard, ease);
}

.sjf-item:has(> .sjf-item__prepend.is-icon-box) {
  --sjf-item-icon-inset: max(
    0px,
    calc((var(--sjf-item-min-height, 32px) - var(--sjf-icon-size, 20px)) / 2)
  );
  padding-inline: var(--sjf-item-icon-inset);
  column-gap: var(--sjf-item-icon-inset);
}

.sjf-item.is-fixed-height {
  --sjf-item-line-height: 1.2;
  box-sizing: border-box;
  height: var(--sjf-item-min-height, 32px);
  padding-block: 0;
  overflow: hidden;
}

.sjf-item[role] {
  outline: none;
  cursor: pointer;
  user-select: none;
}

.sjf-item[role]:hover:not([aria-disabled="true"]) {
  background: color-mix(in srgb, currentColor 7%, transparent);
}

.sjf-item:focus-visible {
  box-shadow: inset 0 0 0 2px var(--sjf-list-active-color, var(--md-sys-color-primary));
}

.sjf-item.is-active {
  color: var(--sjf-list-active-color, var(--md-sys-color-primary));
  background: color-mix(
    in srgb,
    var(--sjf-list-active-color, var(--md-sys-color-primary)) 14%,
    transparent
  );
}

.sjf-item[aria-disabled="true"] {
  cursor: not-allowed;
  opacity: 0.38;
}

.sjf-item__prepend,
.sjf-item__append {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.sjf-item__prepend.is-icon-box {
  inline-size: var(--sjf-icon-size, 20px);
  block-size: var(--sjf-icon-size, 20px);
}

.sjf-item__content {
  flex: 1 1 auto;
  min-width: 0;
  display: grid;
  align-content: center;
  gap: 2px;
}

.sjf-item.is-fixed-height .sjf-item__content {
  max-block-size: 100%;
  align-content: safe center;
  overflow: hidden;
}

.sjf-item.is-fixed-height.has-subtitle .sjf-item__content {
  row-gap: 0;
}

.sjf-item__title,
.sjf-item__subtitle {
  line-height: var(--sjf-item-line-height);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sjf-item__title {
  font-size: var(--sjf-item-title-font-size, 12px);
  font-weight: 650;
}

.sjf-item__subtitle {
  color: color-mix(in srgb, currentColor 72%, transparent);
  font-size: var(--sjf-item-subtitle-font-size, 10px);
}

.sjf-item__append {
  color: color-mix(in srgb, currentColor 72%, transparent);
}

.sjf-item__toggle {
  flex: none;
  display: grid;
  place-items: center;
  inline-size: var(--sjf-icon-size);
  block-size: var(--sjf-icon-size);
  border-radius: var(--sjf-item-radius);
}

.sjf-item__toggle :deep(.sjf-icon) {
  transition: transform var(--sjf-motion-normal, 180ms) var(--sjf-motion-ease-standard, ease);
}

.sjf-item__toggle[aria-expanded="true"] :deep(.sjf-icon) {
  transform: rotate(90deg);
}
</style>
