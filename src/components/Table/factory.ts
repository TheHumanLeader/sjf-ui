import { createComponent, reactive, type VaporComponentInstance } from 'vue'
import type { DefineVaporComponent } from 'vue'
import TableView from './index.vue'
import type { SJFDatasource } from './data'
import type { SjfTableProps, SjfTableGroup, SjfTableLeaf, SjfTableColumn, SjfTableRow } from './index'
import { queryOperators } from '../../core/query'

export type SjfColumnDefinition = SjfTableLeaf
  | (Omit<SjfTableLeaf, 'title' | 'field'> & { label: string; column: string })
  | (Omit<SjfTableGroup, 'children' | 'title'> & ({ label: string } | { title: string }) & {
      children: readonly SjfColumnDefinition[]
    })

export interface SjfTableOptions<T extends object = SjfTableRow>
  extends Omit<SjfTableProps, 'columns' | 'datasource' | 'rows' | 'pagination'> {
  columns: readonly SjfColumnDefinition[]
  datasource: readonly T[] | SJFDatasource<T>
  pagination?: boolean | { page?: number; pageSize?: number }
}

function normalize(columns: readonly SjfColumnDefinition[], fields = new Set<string>()): SjfTableColumn[] {
  return columns.map(def => {
    const title = 'label' in def ? def.label : def.title
    if ('children' in def) return { title, pinned: def.pinned, children: normalize(def.children, fields) }
    const leaf = 'column' in def ? { ...def, title, field: def.column } : def
    if (!leaf.field || fields.has(leaf.field)) throw new TypeError('列字段缺失或重复 ' + leaf.field)
    fields.add(leaf.field)
    if (leaf.defsQuerySymbol && !queryOperators(leaf).includes(leaf.defsQuerySymbol)) {
      throw new TypeError(leaf.field + ' 的默认运算符必须在 supports 内')
    }
    return leaf
  })
}

function configuredTable<T extends object>(options: SjfTableOptions<T>) {
  const { columns, datasource, pagination, ...rest } = options
  const config = {
    ...rest, columns: normalize(columns),
    ...(Array.isArray(datasource) ? { rows: reactive(datasource) } : { datasource }),
    ...(typeof pagination === 'object'
      ? { pagination: true, initialPage: pagination.page ?? 1, pageSize: pagination.pageSize ?? 50 }
      : { pagination: !!pagination }),
  }
  const defaults = Object.fromEntries(Object.entries(config).map(([key, value]) => [key, () => value]))
  return {
    __vapor: true,
    inheritAttrs: false,
    setup: (_props: unknown, instance: VaporComponentInstance) => mountTable(instance, defaults),
  } as unknown as DefineVaporComponent
}

function mountTable(instance: VaporComponentInstance, defaults?: Record<string, () => unknown>) {
  const inner = createComponent(TableView, { ...defaults, ...instance.rawProps }, instance.rawSlots)
  if (inner.exposed) instance.expose(inner.exposed)
  return inner
}

type TableConstructor = new <T extends object = SjfTableRow>(options: SjfTableOptions<T>) => DefineVaporComponent

// Keep the existing named component import callable by Vapor as well as constructible.
function Table(options: SjfTableOptions, context: VaporComponentInstance) {
  if (new.target) return configuredTable(options)
  return mountTable(context)
}
export const SJFTable = Object.assign(Table, { __vapor: true, inheritAttrs: false }) as unknown as TableConstructor & typeof TableView
