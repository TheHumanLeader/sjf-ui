import { computed, reactive, watch } from 'vue'
import type { SjfTableProps } from './index'

export function bounded(value: number | undefined, fallback: number, min: number, max: number) {
  return Number.isFinite(value) ? Math.max(min, Math.min(max, Math.floor(value!))) : fallback
}

function defaults(props: SjfTableProps) {
  return {
    sidebarSide: props.sidebarSide ?? 'right',
    pagination: !!props.pagination,
    pageSize: bounded(props.pageSize, 50, 1, 10000),
    overscanRows: bounded(props.overscanRows, 4, 0, 100),
    overscanColumns: bounded(props.overscanColumns, 1, 0, 30),
    blockSize: Math.max(1, Math.floor(props.blockSize ?? 100) || 100),
    cacheBlocks: Math.max(1, Math.floor(props.cacheBlocks ?? 12) || 12),
    fixed: typeof props.rowHeight === 'number',
    rowHeight: Math.max(20, typeof props.rowHeight === 'number' ? props.rowHeight : props.estimatedRowHeight ?? 36),
    striped: !!props.striped,
    summary: true,
  }
}

export type TableSettings = ReturnType<typeof defaults>

export function useTableSettings(props: SjfTableProps) {
  const initial = computed(() => defaults(props))
  const settings = reactive({ ...initial.value })
  watch(initial, (next, prev) => {
    for (const key of Object.keys(next) as (keyof TableSettings)[]) {
      if (next[key] !== prev[key]) Object.assign(settings, { [key]: next[key] })
    }
  })
  function configure(patch: Partial<TableSettings>) {
    Object.assign(settings, patch)
  }
  return { settings, configure, resetSettings: () => configure(initial.value) }
}
