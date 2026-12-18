import type { SjfTableRow, SjfTableSource } from './index'

/** Bounded cache with one in-flight request per block. */
export class GridBlocks {
  count: number
  complete: boolean
  readonly blockSize: number
  private readonly limit: number
  private readonly source: SjfTableSource
  private readonly notify: () => void
  private readonly blocks = new Map<number, readonly SjfTableRow[]>()
  private readonly pending = new Map<number, AbortController>()
  private readonly failures = new Set<number>()

  constructor(source: SjfTableSource, notify: () => void, blockSize = 100, cacheBlocks = 12, initialPage = 1) {
    this.source = source
    this.notify = notify
    this.blockSize = Math.max(1, Math.floor(blockSize) || 100)
    this.limit = Math.max(1, Math.floor(cacheBlocks) || 12)
    this.complete = source.rowCount !== undefined
    this.count = source.rowCount ?? this.blockSize * initialPage
  }

  get(index: number) {
    return this.blocks.get(Math.floor(index / this.blockSize))?.[index % this.blockSize]
  }

  failed(index: number) {
    return this.failures.has(Math.floor(index / this.blockSize))
  }

  retry(index: number) {
    const id = Math.floor(index / this.blockSize)
    this.failures.delete(id)
    this.load(id)
  }

  ensure(start: number, end: number) {
    const first = Math.floor(start / this.blockSize)
    const last = Math.floor((end - 1) / this.blockSize)
    const keep = new Set<number>()
    for (let id = first; id <= last && id * this.blockSize < this.count; id++) {
      keep.add(id)
      const cached = this.blocks.get(id)
      if (cached) {
        this.blocks.delete(id)
        this.blocks.set(id, cached)
      } else if (!this.pending.has(id) && !this.failures.has(id)) {
        this.load(id)
      }
    }
    for (const [id, controller] of this.pending) {
      if (!keep.has(id)) {
        controller.abort()
        this.pending.delete(id)
      }
    }
    for (const id of this.failures) if (!keep.has(id)) this.failures.delete(id)
    for (const id of this.blocks.keys()) {
      if (this.blocks.size <= Math.max(this.limit, keep.size)) break
      if (!keep.has(id)) this.blocks.delete(id)
    }
  }

  private async load(id: number) {
    if (this.pending.has(id)) return
    const controller = new AbortController()
    this.pending.set(id, controller)
    const start = id * this.blockSize
    const end = Math.min(this.count, start + this.blockSize)
    try {
      const result = await this.source.getRows({ start, end, signal: controller.signal, pageSize: this.blockSize })
      if (controller.signal.aborted) return
      const rows = 'rows' in result ? result.rows : result
      if ('total' in result) {
        const total = result.total
        if (!Number.isSafeInteger(total) || total < 0 || !Array.isArray(rows)
          || rows.length !== Math.max(0, Math.min(this.blockSize, total - start))) {
          throw new Error('Unexpected page length or total')
        }
        this.count = total
        this.complete = true
        if (start < total) this.blocks.set(id, rows)
        return
      }
      if (!Array.isArray(rows) || rows.length > end - start ||
          (this.complete && rows.length !== end - start)) throw new Error('Unexpected block length')
      if (!this.complete && end === this.count) {
        this.complete = rows.length < this.blockSize
        this.count = start + rows.length + (this.complete ? 0 : this.blockSize)
      }
      this.blocks.set(id, rows)
    } catch {
      if (!controller.signal.aborted) this.failures.add(id)
    } finally {
      if (!controller.signal.aborted) {
        this.pending.delete(id)
        this.notify()
      }
    }
  }

  dispose() {
    for (const controller of this.pending.values()) controller.abort()
    this.pending.clear()
    this.blocks.clear()
    this.failures.clear()
  }
}
