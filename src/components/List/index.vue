<template>
  <div
    class="sjf-list-frame"
    :class="{
      'has-height': hasBoundedHeight,
      'is-horizontal': props.horizontal,
      'is-vertical': !props.horizontal,
    }"
    :style="rootStyle"
  >
    <SJFButton variant="plain"
      v-if="hasBoundedHeight"
      class="sjf-list__pager is-previous"
      type="button"
      :disabled="!canPageBackward"
      :aria-label="props.horizontal ? '向左翻一页' : '向上翻一页'"
      @click="scrollPage(-1)"
    >
      <SJFIcon
        :name="props.horizontal ? 'chevron_left' : 'keyboard_arrow_up'"
        size="sm"
      />
    </SJFButton>

    <div
      v-bind="$attrs"
      ref="listViewport"
      class="sjf-list"
      :class="{
        'is-bounded': hasBoundedHeight,
        'is-horizontal': props.horizontal,
        'is-multiple': props.multiple,
        'show-tree-lines': resolvedType === 'tree' && props.showTreeLines,
      }"
      :data-size="effectiveSize"
      :data-type="resolvedType"
      :data-indicator="props.horizontal && !props.multiple ? props.indicator : undefined"
      :data-orientation="props.horizontal ? 'horizontal' : 'vertical'"
      :role="resolvedRole"
      :aria-label="props.ariaLabel"
      :aria-orientation="orientation"
      :aria-multiselectable="supportsMultiSelect ? Boolean(props.multiple) : undefined"
      @scroll.passive="updatePagingState"
      @wheel="handleWheel"
      @pointerdown="cancelScroll"
      @touchstart.passive="cancelScroll"
      @keydown="handleKeydown"
      @focusin="navigation.focusin"
    >
      <span
        v-if="!props.multiple"
        ref="activeIndicatorOrigin"
        class="sjf-list__indicator-origin"
        aria-hidden="true"
      ></span>
      <div
        v-if="!props.multiple"
        class="sjf-list__active-indicator"
        :class="{
          'is-visible': activeIndicatorVisible,
          'is-ready': activeIndicatorReady,
        }"
        :style="activeIndicatorStyle"
        aria-hidden="true"
      ></div>

      <slot v-if="slots.default" />
      <TreeItems v-else-if="mappedTree" :nodes="mappedTree.nodes" />

      <template v-else>
        <template
          v-for="(item, index) in resolvedList"
          :key="renderKey(getItemValue(item, index), index)"
        >
          <slot
            name="item"
            :item="item"
            :index="index"
            :value="getItemValue(item, index)"
            :active="isActive(getItemValue(item, index))"
            :select="() => select(getItemValue(item, index))"
          >
            <SJFItem
              :title="getItemText(item, itemTitleField, index)"
              :subtitle="getItemText(item, itemSubtitleField, index)"
              :icon="getItemText(item, itemIconField, index)"
              :value="getItemValue(item, index)"
              :active="isActive(getItemValue(item, index))"
              :disabled="getItemDisabled(item, index)"
            />
          </slot>
        </template>
      </template>
    </div>

    <SJFButton variant="plain"
      v-if="hasBoundedHeight"
      class="sjf-list__pager is-next"
      type="button"
      :disabled="!canPageForward"
      :aria-label="props.horizontal ? '向右翻一页' : '向下翻一页'"
      @click="scrollPage(1)"
    >
      <SJFIcon
        :name="props.horizontal ? 'chevron_right' : 'keyboard_arrow_down'"
        size="sm"
      />
    </SJFButton>
  </div>
</template>

<script setup vapor lang="ts">
import SJFButton from '../Button/index.vue'
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  shallowRef,
  watch,
  type CSSProperties,
} from 'vue'
import { getSjfSizeValue, useSjfBaseSize } from '../../core/size'
import { prefersSjfReducedMotion } from '../../core/motion'
import SJFIcon from '../Icon/index.vue'
import SJFItem from '../Item/index.vue'
import TreeItems, { type TreeItem } from './TreeItems.vue'
import { SJF_LIST_CONTEXT_KEY } from './context'
import { getSjfListIndicatorGeometry } from './indicator'
import { createSjfListNavigation } from './navigation'
import { createSjfListScroll, getSjfListWheelDelta } from './scroll'
import {
  getSjfListItemRole,
  getSjfListRole,
  resolveSjfListItemField,
  type SjfListItemField,
  type SjfListModelValue,
  type SjfListProps,
  type SjfListRole,
  type SjfListSelectPayload,
  type SjfListType,
} from './index'

defineOptions({ inheritAttrs: false })

const props = defineProps<SjfListProps>()
const emit = defineEmits<{
  'update:modelValue': [value: SjfListModelValue]
  select: [payload: SjfListSelectPayload]
}>()
const slots = defineSlots<{
  default?: () => unknown
  item?: (props: {
    item: unknown
    index: number
    value: unknown
    active: boolean
    select: () => boolean
  }) => unknown
}>()

const globalBaseSize = useSjfBaseSize()
const uncontrolledValue = shallowRef<SjfListModelValue>(props.multiple ? [] : null)
const listViewport = ref<HTMLElement | null>(null)
const activeIndicatorOrigin = ref<HTMLElement | null>(null)
const canPageBackward = ref(false)
const canPageForward = ref(false)
const activeIndicatorVisible = ref(false)
const activeIndicatorReady = ref(false)
const activeIndicatorStyle = shallowRef<Record<string, string>>({})
let activeIndicatorWasPositioned = false
let activeIndicatorReadyFrame: number | undefined
let resizeObserver: ResizeObserver | undefined
let mutationObserver: MutationObserver | undefined

const resolvedList = computed(() => props.list ?? [])
const resolvedType = computed<SjfListType>(() => props.type ?? 'list')
const resolvedRole = computed<SjfListRole>(() => getSjfListRole(resolvedType.value))
const effectiveSize = computed(() => props.size ?? globalBaseSize.value)
const itemHeightMode = computed(() => props.itemHeightMode ?? 'auto')
const resolvedActiveColor = computed(() =>
  props.activeColor?.trim() || 'var(--md-sys-color-primary)',
)
const itemRole = computed(() => getSjfListItemRole(resolvedType.value))
const orientation = computed(() => props.horizontal ? 'horizontal' : 'vertical')
const supportsMultiSelect = computed(() =>
  resolvedRole.value === 'listbox' || resolvedRole.value === 'tree',
)
const resolvedHeight = computed(() => {
  if (typeof props.height === 'number') {
    return Number.isFinite(props.height) && props.height > 0 ? `${props.height}px` : undefined
  }
  return props.height?.trim() || undefined
})
const hasBoundedHeight = computed(() => Boolean(resolvedHeight.value))
const currentValue = computed(() =>
  props.modelValue === undefined ? uncontrolledValue.value : props.modelValue,
)

const itemTitleField = computed<SjfListItemField>(() => props.itemTitle ?? 'title')
const itemSubtitleField = computed<SjfListItemField>(() => props.itemSubtitle ?? 'subtitle')
const itemIconField = computed<SjfListItemField>(() => props.itemIcon ?? 'icon')
const itemValueField = computed<SjfListItemField>(() => props.itemValue ?? 'value')
const itemDisabledField = computed<SjfListItemField>(() => props.itemDisabled ?? 'disabled')

const navigation = createSjfListNavigation(() => ({
  root: listViewport.value,
  type: resolvedType.value,
  horizontal: Boolean(props.horizontal),
  indicator: props.indicator,
  multiple: props.multiple,
}))

const rootStyle = computed<CSSProperties>(() => ({
  '--sjf-list-active-color': resolvedActiveColor.value,
  ...(resolvedHeight.value ? { '--sjf-list-height': resolvedHeight.value } : {}),
  ...(resolvedType.value === 'tree' && !props.horizontal
    ? {
        '--sjf-list-tree-indent': `calc(${getSjfSizeValue('padding', effectiveSize.value)} + ${getSjfSizeValue('icon', effectiveSize.value)})`,
        '--sjf-list-tree-line-start': `calc(${getSjfSizeValue('controlHeight', effectiveSize.value)} / 2)`,
      }
    : {}),
}))

function updatePagingState(): void {
  const viewport = listViewport.value
  if (!viewport || !hasBoundedHeight.value) {
    canPageBackward.value = false
    canPageForward.value = false
    return
  }

  const position = props.horizontal ? viewport.scrollLeft : viewport.scrollTop
  const viewportSize = props.horizontal ? viewport.clientWidth : viewport.clientHeight
  const scrollSize = props.horizontal ? viewport.scrollWidth : viewport.scrollHeight

  canPageBackward.value = position > 1
  canPageForward.value = position + viewportSize < scrollSize - 1
}

function updateActiveIndicator(item: HTMLElement | undefined): void {
  const viewport = listViewport.value
  const origin = activeIndicatorOrigin.value
  if (!viewport || !origin || props.multiple || !item) {
    resetActiveIndicator()
    return
  }

  const geometry = getSjfListIndicatorGeometry(origin.getBoundingClientRect(), item.getBoundingClientRect())
  if (!geometry) {
    resetActiveIndicator()
    return
  }
  const radius = typeof getComputedStyle === 'undefined'
    ? 'var(--sjf-rd-sm, 6px)'
    : getComputedStyle(item).borderRadius

  const nextStyle = {
    '--sjf-list-active-x': `${geometry.x}px`,
    '--sjf-list-active-y': `${geometry.y}px`,
    '--sjf-list-active-width': `${geometry.width}px`,
    '--sjf-list-active-height': `${geometry.height}px`,
    '--sjf-list-active-radius': radius || 'var(--sjf-rd-sm, 6px)',
  }

  if (!sameStyleRecord(activeIndicatorStyle.value, nextStyle)) {
    activeIndicatorStyle.value = nextStyle
  }
  activeIndicatorVisible.value = true

  if (!activeIndicatorWasPositioned) {
    activeIndicatorWasPositioned = true
    activeIndicatorReady.value = false
    if (activeIndicatorReadyFrame !== undefined) cancelAnimationFrame(activeIndicatorReadyFrame)
    activeIndicatorReadyFrame = requestAnimationFrame(() => {
      activeIndicatorReadyFrame = undefined
      activeIndicatorReady.value = true
    })
  }
}

function sameStyleRecord(
  current: Record<string, string>,
  next: Record<string, string>,
): boolean {
  const keys = Object.keys(next)
  return keys.length === Object.keys(current).length
    && keys.every((key) => current[key] === next[key])
}

function resetActiveIndicator(): void {
  activeIndicatorVisible.value = false
  activeIndicatorReady.value = false
  activeIndicatorWasPositioned = false
  if (activeIndicatorReadyFrame !== undefined) {
    cancelAnimationFrame(activeIndicatorReadyFrame)
    activeIndicatorReadyFrame = undefined
  }
}

function updateLayoutState(): void {
  updatePagingState()
  updateActiveIndicator(navigation.sync())
}

function scrollPage(direction: -1 | 1): void {
  const viewport = listViewport.value
  if (!viewport) return

  const distance = props.horizontal ? viewport.clientWidth : viewport.clientHeight
  smoothScroll.moveBy(direction * distance, scrollDuration('page'))
}

const smoothScroll = createSjfListScroll({
  read: () => {
    const viewport = listViewport.value
    return (props.horizontal ? viewport?.scrollLeft : viewport?.scrollTop) ?? 0
  },
  write: (position) => {
    const viewport = listViewport.value
    if (!viewport) return
    // Each frame is already eased; avoid a second, browser-controlled animation.
    viewport.scrollTo({
      ...(props.horizontal ? { left: position } : { top: position }),
      behavior: 'instant',
    })
    updatePagingState()
  },
  max: () => {
    const viewport = listViewport.value
    if (!viewport) return 0
    return props.horizontal
      ? viewport.scrollWidth - viewport.clientWidth
      : viewport.scrollHeight - viewport.clientHeight
  },
  now: () => performance.now(),
  requestFrame: (callback) => requestAnimationFrame(callback),
  cancelFrame: (id) => cancelAnimationFrame(id),
})

function cancelScroll(): void {
  smoothScroll.cancel()
}

function handleKeydown(event: KeyboardEvent): void {
  cancelScroll()
  navigation.keydown(event)
}

function scrollDuration(input: 'page' | 'wheel'): number {
  // Keep a short, functional transition in reduced-motion mode, without effects.
  const reduced = prefersSjfReducedMotion()
  return input === 'page' ? (reduced ? 180 : 320) : (reduced ? 120 : 160)
}

function handleWheel(event: WheelEvent): void {
  if (event.defaultPrevented) return
  const viewport = listViewport.value
  if (!viewport || (!hasBoundedHeight.value && !props.horizontal)) return
  if (event.ctrlKey || !event.cancelable) {
    cancelScroll()
    return
  }

  const pageSize = props.horizontal ? viewport.clientWidth : viewport.clientHeight
  const delta = getSjfListWheelDelta(event, Boolean(props.horizontal), pageSize)
  if (delta === 0) {
    cancelScroll()
    return
  }
  if (smoothScroll.moveBy(delta, scrollDuration('wheel'))) event.preventDefault()
}

watch(
  () => [props.horizontal, props.height, props.multiple, props.type, props.indicator, effectiveSize.value, itemHeightMode.value],
  () => {
    cancelScroll()
    void nextTick(updateLayoutState)
  },
)

watch(
  currentValue,
  () => {
    void nextTick(updateLayoutState)
  },
  { deep: true },
)

watch(
  resolvedList,
  () => {
    void nextTick(updateLayoutState)
  },
  { deep: true },
)

function isActive(value: unknown): boolean {
  const current = currentValue.value
  return Array.isArray(current)
    ? current.some((selected) => Object.is(selected, value))
    : Object.is(current, value)
}

function select(value: unknown): boolean {
  const wasActive = isActive(value)
  let next: SjfListModelValue
  let active: boolean

  if (props.multiple) {
    const values = Array.isArray(currentValue.value)
      ? [...currentValue.value]
      : currentValue.value == null
        ? []
        : [currentValue.value]

    next = wasActive
      ? values.filter((selected) => !Object.is(selected, value))
      : [...values, value]
    active = !wasActive
  } else {
    next = value
    active = true
  }

  if (props.modelValue === undefined) uncontrolledValue.value = next
  emit('update:modelValue', next)

  if (mappedTree.value) {
    emit('select', { value, active, ...mappedTree.value.positions.get(value) })
    return active
  }

  const index = resolvedList.value.findIndex((item, itemIndex) =>
    Object.is(getItemValue(item, itemIndex), value),
  )
  emit('select', {
    value,
    active,
    ...(index >= 0 ? { item: resolvedList.value[index], index } : {}),
  })
  return active
}

// A custom #item slot owns its complete row, including any #children.
const mappedTree = computed(() => {
  if (resolvedType.value !== 'tree' || slots.default || slots.item) return
  const positions = new Map<unknown, { item: unknown; index: number }>()
  function mapLevel(items: readonly unknown[], parent = ''): TreeItem[] {
    return items.map((item, index) => {
      const path = parent ? parent + '.' + index : String(index)
      const value = getItemValue(item, index, parent ? path : index)
      const children = resolveSjfListItemField(item, props.itemChildren ?? 'children', index)
      positions.set(value, { item, index })
      return {
        key: renderKey(value, index),
        value,
        title: getItemText(item, itemTitleField.value, index),
        subtitle: getItemText(item, itemSubtitleField.value, index),
        icon: getItemText(item, itemIconField.value, index),
        disabled: getItemDisabled(item, index),
        children: Array.isArray(children) && children.length ? mapLevel(children, path) : undefined,
      }
    })
  }
  return { nodes: mapLevel(resolvedList.value), positions }
})

function getItemValue(item: unknown, index: number, fallback: number | string = index): unknown {
  return resolveSjfListItemField(item, itemValueField.value, index) ?? fallback
}

function getItemText(item: unknown, field: SjfListItemField, index: number): string | undefined {
  const value = resolveSjfListItemField(item, field, index)
  return value === null || value === undefined ? undefined : String(value)
}

function getItemDisabled(item: unknown, index: number): boolean {
  return Boolean(resolveSjfListItemField(item, itemDisabledField.value, index))
}

function renderKey(value: unknown, index: number): string | number | symbol {
  return typeof value === 'string' || typeof value === 'number' || typeof value === 'symbol'
    ? value
    : index
}

provide(SJF_LIST_CONTEXT_KEY, {
  size: effectiveSize,
  itemHeightMode,
  activeColor: resolvedActiveColor,
  itemRole,
  isActive,
  select,
})

onMounted(() => {
  void nextTick(updateLayoutState)

  if (listViewport.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(updateLayoutState)
    resizeObserver.observe(listViewport.value)
  }

  if (listViewport.value && typeof MutationObserver !== 'undefined') {
    mutationObserver = new MutationObserver(updateLayoutState)
    mutationObserver.observe(listViewport.value, {
      attributes: true,
      attributeFilter: [
        'data-active', 'data-size', 'aria-expanded', 'aria-hidden', 'aria-disabled',
        'inert', 'hidden', 'disabled',
      ],
      childList: true,
      characterData: true,
      subtree: true,
    })
  }
})

onBeforeUnmount(() => {
  cancelScroll()
  resetActiveIndicator()
  resizeObserver?.disconnect()
  mutationObserver?.disconnect()
})
</script>

<style scoped>
.sjf-list-frame {
  min-width: 0;
  max-width: 100%;
}

.sjf-list-frame.has-height {
  block-size: var(--sjf-list-height);
  overflow: hidden;
}

.sjf-list-frame.has-height.is-vertical {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
}

.sjf-list-frame.has-height.is-horizontal {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: stretch;
}

.sjf-list {
  --sjf-item-inline-size: 100%;
  --sjf-list-tree-line: transparent;

  position: relative;
  min-width: 0;
  display: grid;
  align-content: start;
  gap: 2px;
  color: var(--md-sys-color-on-surface);
}

.sjf-list :deep(.sjf-item) {
  position: relative;
  z-index: 1;
}

.sjf-list.show-tree-lines {
  --sjf-list-tree-line: var(--md-sys-color-outline);
}

.sjf-list[data-type='tree']:not(.is-horizontal) :deep(.sjf-list-tree-group) {
  display: grid;
  gap: 2px;
}

.sjf-list[data-type='tree']:not(.is-horizontal) :deep(.sjf-list-tree-group > .sjf-list-tree-node) {
  --sjf-list-tree-branch-start: min(
    var(--sjf-list-tree-line-start),
    calc(var(--sjf-list-tree-indent) - 4px)
  );
  position: relative;
  display: grid;
  grid-template-columns: var(--sjf-list-tree-indent) minmax(0, 1fr);
}

.sjf-list[data-type='tree']:not(.is-horizontal) :deep(.sjf-list-tree-group > .sjf-list-tree-node > *) {
  grid-column: 2;
}

.sjf-list[data-type='tree']:not(.is-horizontal) :deep(.sjf-list-tree-group > .sjf-list-tree-node::before) {
  content: '';
  grid-area: 1 / 1;
  align-self: start;
  box-sizing: border-box;
  block-size: 50%;
  margin-inline-start: var(--sjf-list-tree-branch-start);
  border-block-end: 1px solid var(--sjf-list-tree-line);
  pointer-events: none;
}

.sjf-list[data-type='tree']:not(.is-horizontal) :deep(.sjf-list-tree-group > .sjf-list-tree-node:last-child::before) {
  border-inline-start: 1px solid var(--sjf-list-tree-line);
  border-end-start-radius: 4px;
}

.sjf-list[data-type='tree']:not(.is-horizontal) :deep(.sjf-list-tree-group > .sjf-list-tree-node:not(:last-child)::after) {
  content: '';
  position: absolute;
  inset-block: 0 -2px;
  inset-inline-start: var(--sjf-list-tree-branch-start);
  border-inline-start: 1px solid var(--sjf-list-tree-line);
  pointer-events: none;
}

.sjf-list[data-type='tree']:not(.is-horizontal) :deep(.sjf-list-tree-connector) {
  display: none;
}

.sjf-list[data-type='tree'].is-horizontal :deep(.sjf-list-tree-node),
.sjf-list[data-type='tree'].is-horizontal :deep(.sjf-list-tree-group) {
  display: flex;
  align-items: center;
  gap: 2px;
}

.sjf-list[data-type='tree'].is-horizontal :deep(.sjf-item-branch) {
  grid-template-rows: auto;
  grid-template-columns: 1fr;
}

.sjf-list[data-type='tree'].is-horizontal :deep(.sjf-item-branch[inert]) {
  grid-template-columns: 0fr;
}

.sjf-list[data-type='tree'].is-horizontal :deep(.sjf-list-tree-connector) {
  inline-size: 22px;
  block-size: 1px;
  flex: none;
  margin-inline: 2px;
  background: var(--sjf-list-tree-line);
}

.sjf-list__indicator-origin,
.sjf-list__active-indicator {
  position: absolute;
  inset: 0 auto auto 0;
  pointer-events: none;
}

.sjf-list__indicator-origin {
  width: 1px;
  height: 1px;
  visibility: hidden;
}

.sjf-list__active-indicator {
  z-index: 0;
  width: var(--sjf-list-active-width, 0px);
  height: var(--sjf-list-active-height, 0px);
  border-radius: var(--sjf-list-active-radius, var(--sjf-rd-sm, 6px));
  background: color-mix(
    in srgb,
    var(--sjf-list-active-color, var(--md-sys-color-primary)) 14%,
    transparent
  );
  opacity: 0;
  transform: translate3d(
    var(--sjf-list-active-x, 0px),
    var(--sjf-list-active-y, 0px),
    0
  );
  transition: opacity var(--sjf-motion-fast, 120ms) var(--sjf-motion-ease-standard, ease);
}

.sjf-list__active-indicator.is-visible {
  opacity: 1;
}

.sjf-list__active-indicator.is-ready {
  transition:
    transform var(--sjf-motion-slow, 260ms) var(--sjf-motion-ease-standard, ease),
    width var(--sjf-motion-normal, 180ms) var(--sjf-motion-ease-standard, ease),
    height var(--sjf-motion-normal, 180ms) var(--sjf-motion-ease-standard, ease),
    border-radius var(--sjf-motion-normal, 180ms) var(--sjf-motion-ease-standard, ease),
    opacity var(--sjf-motion-fast, 120ms) var(--sjf-motion-ease-standard, ease);
}

.sjf-list:not(.is-multiple) :deep(.sjf-item.is-active) {
  background: transparent;
}

.sjf-list.is-multiple :deep(.sjf-item) {
  overflow: hidden;
  isolation: isolate;
}

.sjf-list.is-multiple :deep(.sjf-item)::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 0;
  border-radius: inherit;
  background: color-mix(
    in srgb,
    var(--sjf-list-active-color, var(--md-sys-color-primary)) 14%,
    transparent
  );
  opacity: 0;
  pointer-events: none;
  transform: scale(0.08);
  transform-origin: center;
  transition:
    transform var(--sjf-motion-leave, 160ms) var(--sjf-motion-ease-leave, ease),
    opacity var(--sjf-motion-leave, 160ms) var(--sjf-motion-ease-leave, ease);
}

.sjf-list.is-multiple :deep(.sjf-item > *) {
  position: relative;
  z-index: 1;
}

.sjf-list.is-multiple :deep(.sjf-item.is-active) {
  background: transparent;
}

.sjf-list.is-multiple :deep(.sjf-item.is-active)::before {
  opacity: 1;
  transform: scale(1);
  transition:
    transform var(--sjf-motion-enter, 220ms) var(--sjf-motion-ease-enter, ease),
    opacity var(--sjf-motion-enter, 220ms) var(--sjf-motion-ease-enter, ease);
}

.sjf-list.is-bounded {
  min-width: 0;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

.sjf-list.is-bounded::-webkit-scrollbar {
  display: none;
}

.sjf-list.is-horizontal {
  --sjf-item-inline-size: max-content;

  display: flex;
  align-items: stretch;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: thin;
}

.sjf-list.is-horizontal :deep(.sjf-item) {
  align-self: safe center;
  flex: none;
}

.sjf-list.is-horizontal[data-type='tabs'] > :deep(.sjf-item.is-title-only) {
  /* Match the space above and below the centered title line. */
  padding-inline: max(
    var(--sjf-item-padding-y),
    (var(--sjf-item-min-height) - var(--sjf-item-title-font-size) * var(--sjf-item-line-height)) / 2
  );
}

.sjf-list[data-indicator='segmented'] {
  padding: 2px;
  border-radius: var(--sjf-rd-sm, 6px);
  background: var(--md-sys-color-surface-container);
}
.sjf-list.is-horizontal[data-indicator='segmented'] > :deep(.sjf-item) {
  padding-inline: 1em;
  border-radius: 4px;
}
.sjf-list.is-horizontal[data-indicator='underline'] {
  gap: 0;
  border-bottom: 1px solid var(--md-sys-color-outline-variant);
}
.sjf-list.is-horizontal[data-indicator='underline'] > :deep(.sjf-item) {
  flex: 1;
  text-align: center;
  border-radius: 0;
}
.sjf-list.is-horizontal.is-bounded {
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
}

.sjf-list__pager {
  min-width: 0;
  min-height: 0;
  display: grid;
  place-items: center;
  border-radius: var(--sjf-rd-sm, 6px);
  color: var(--md-sys-color-on-surface-variant);
  background: color-mix(in srgb, var(--md-sys-color-surface-container) 76%, transparent);
  transition:
    color var(--sjf-motion-fast, 120ms) var(--sjf-motion-ease-standard, ease),
    background-color var(--sjf-motion-fast, 120ms) var(--sjf-motion-ease-standard, ease);
}

.sjf-list-frame.is-vertical > .sjf-list__pager {
  width: 100%;
  min-height: 24px;
}

.sjf-list-frame.is-horizontal > .sjf-list__pager {
  min-width: 28px;
  height: 100%;
}

.sjf-list__pager:hover:not(:disabled),
.sjf-list__pager:focus-visible {
  color: var(--sjf-list-active-color, var(--md-sys-color-primary));
  background: color-mix(
    in srgb,
    var(--sjf-list-active-color, var(--md-sys-color-primary)) 10%,
    transparent
  );
}

.sjf-list__pager:disabled {
  opacity: 0.3;
}
</style>
