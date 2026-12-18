import type { SjfSize } from '../../core/size'
import type { SjfQueryOperator } from '../../core/query'

export type SjfTableRow = Record<string, unknown>
export type SjfTableKey = string | number
export type SjfTableAggregate = 'sum' | 'avg' | 'min' | 'max' | 'count'
export type SjfTableColumn = SjfTableLeaf | SjfTableGroup

export interface SjfTableGroup {
  title: string
  children: readonly SjfTableColumn[]
  pinned?: 'left' | 'right'
}

export interface SjfTableLeaf {
  field: string
  title: string
  width?: number | 'auto'
  minWidth?: number
  maxWidth?: number
  pinned?: 'left' | 'right'
  align?: 'left' | 'right' | 'center'
  /** Keep this column mounted for visible rows even when horizontally out of view. */
  wrap?: boolean
  editor?: 'auto' | 'text' | 'number' | 'checkbox'
  editable?: boolean
  filterable?: boolean
  supports?: readonly SjfQueryOperator[]
  defsQuerySymbol?: SjfQueryOperator
  summary?: SjfTableAggregate
  parse?: (input: string, row: SjfTableRow) => unknown
}

export interface SjfTableRequest {
  /** Zero-based, end exclusive. */
  start: number
  end: number
  signal: AbortSignal
  pageSize?: number
}

export interface SjfTableFilter {
  /** Relation to the preceding condition. Defaults to AND and is ignored on the first row. */
  join?: 'and' | 'or'
  field: string
  operator: 'contains' | 'equals' | 'gte' | 'lte' | SjfQueryOperator
  value: string
  upper?: string
}

export type SjfTableResult<T extends object = SjfTableRow> = readonly T[] | { rows: readonly T[]; total: number }

export interface SjfTableSource {
  query?: (condition: string) => SjfTableSource
  /** Supply a data source for the filtered result, including its own optional rowCount. */
  filter?: (filters: readonly SjfTableFilter[]) => SjfTableSource
  /** Omit for sequential loading until a short page is received. */
  rowCount?: number
  getRows(request: SjfTableRequest): Promise<SjfTableResult> | SjfTableResult
}

export interface SjfTableChange {
  rowKey: SjfTableKey
  field: string
  previous: unknown
  value: unknown
}

export interface SjfTableProps {
  rows?: readonly SjfTableRow[]
  datasource?: SjfTableSource
  columns: readonly SjfTableColumn[]
  /** Externally calculated totals keyed by field, e.g. from a server. */
  summaryRow?: Readonly<SjfTableRow>
  reorderable?: boolean
  sidebar?: boolean
  sidebarSide?: 'left' | 'right'
  pagination?: boolean
  initialPage?: number
  condition?: string
  pageSize?: number
  overscanRows?: number
  overscanColumns?: number
  striped?: boolean
  filterable?: boolean
  name?: string
  rowKey?: string
  size?: SjfSize
  height?: number | string
  rowHeight?: number | 'auto'
  estimatedRowHeight?: number
  blockSize?: number
  cacheBlocks?: number
  treeField?: string
  editable?: boolean
  label?: string
}
