import type { SjfTableRequest, SjfTableResult, SjfTableRow, SjfTableSource } from './index'

export interface SjfPageRequest {
  page: number
  pageSize: number
  condition: string
  signal: AbortSignal
}

export type SjfPageLoader<T extends object> =
  (request: SjfPageRequest) => SjfTableResult<T> | Promise<SjfTableResult<T>>

/** A query binds a new loader instead of changing a source shared by several views. */
export class SJFTableData<T extends object = SjfTableRow> implements SjfTableSource {
  private readonly load: SjfPageLoader<T>
  private readonly condition: string

  constructor(load: SjfPageLoader<T>, condition = '') {
    this.load = load
    this.condition = condition
  }

  query(condition: string) {
    return new SJFTableData(this.load, condition)
  }

  async getRows({ start, end, pageSize = end - start, signal }: SjfTableRequest): Promise<SjfTableResult> {
    const page = Math.floor(start / pageSize) + 1
    return await this.load({ page, pageSize, condition: this.condition, signal }) as SjfTableResult
  }
}

export type SJFDatasource<T extends object = SjfTableRow> = SJFTableData<T> | SjfTableSource
