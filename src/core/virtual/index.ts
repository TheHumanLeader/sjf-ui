/**
 * A Fenwick tree of deviations from a shared estimate. Untouched ranges cost
 * no storage, including when the initial row count is in the millions.
 */
export class VirtualAxis {
  private length: number
  readonly estimate: number
  private readonly sums = new Map<number, number>()
  private readonly measured = new Map<number, number>()

  constructor(count: number, estimate: number) {
    if (!Number.isInteger(count) || count < 0 || count > 0x7fffffff)
      throw new RangeError('Invalid virtual item count')
    if (!Number.isFinite(estimate) || estimate <= 0)
      throw new RangeError('Expected a positive size estimate')
    this.length = count
    this.estimate = estimate
  }

  get count() { return this.length }

  /** Existing deviations already contribute to future parent nodes. */
  grow(count: number) {
    if (!Number.isInteger(count) || count < this.count || count > 0x7fffffff)
      throw new RangeError('Invalid growth target')
    this.length = count
  }

  getSize(index: number): number {
    return this.measured.get(index) ?? this.estimate
  }

  setSize(index: number, size: number): boolean {
    if (!Number.isInteger(index) || index < 0 || index >= this.count)
      throw new RangeError('Invalid virtual item index')
    if (!Number.isFinite(size) || size <= 0) throw new RangeError('Expected a positive size')
    const delta = size - this.getSize(index)
    if (!delta) return false
    if (size === this.estimate) this.measured.delete(index)
    else this.measured.set(index, size)
    for (let i = index + 1; i <= 0x7fffffff; i += i & -i) {
      const sum = (this.sums.get(i) ?? 0) + delta
      if (sum) this.sums.set(i, sum)
      else this.sums.delete(i)
    }
    return true
  }

  /** Exclusive prefix, including getOffset(count) for the trailing edge. */
  getOffset(index: number): number {
    let i = Math.max(0, Math.min(Math.floor(index), this.count))
    let offset = i * this.estimate
    for (; i > 0; i -= i & -i) offset += this.sums.get(i) ?? 0
    return offset
  }

  getTotalSize(): number {
    return this.getOffset(this.count)
  }

  /** Retain measurements when appending a stream or changing a tree branch. */
  resized(count: number, unchanged = this.count): VirtualAxis {
    const next = new VirtualAxis(count, this.estimate)
    for (const [index, size] of this.measured) {
      if (index < count && index < unchanged) next.setSize(index, size)
    }
    return next
  }

  /** Find the containing item by binary lifting, without scanning prefix sums. */
  getIndex(offset: number): number {
    let index = 0
    let prefix = 0
    for (let step = 2 ** Math.floor(Math.log2(this.count)); step >= 1; step /= 2) {
      const next = index + step
      if (next > this.count) continue
      const end = prefix + step * this.estimate + (this.sums.get(next) ?? 0)
      if (end <= offset) {
        index = next
        prefix = end
      }
    }
    return Math.min(index, this.count - 1)
  }

  /** Half-open interval [start, end), overscan in items. */
  window(offset: number, viewport: number, overscan = 2) {
    if (!this.count || viewport <= 0) return { start: 0, end: 0 }
    const first = this.getIndex(offset)
    const last = this.getIndex(offset + viewport)
    const end = this.getOffset(last) < offset + viewport ? last + 1 : last
    return {
      start: Math.max(0, first - overscan),
      end: Math.min(this.count, end + overscan),
    }
  }
}

/** Keep the native scrollbar within browser layout limits. */
export function virtualScrollRange(total: number, viewport: number, limit = 8_000_000) {
  const logical = Math.max(0, total - viewport)
  const physical = Math.min(logical, limit)
  const scale = physical ? logical / physical : 1
  return {
    logical, physical, scale,
    toLogical: (px: number) => Math.max(0, Math.min(logical, px * scale)),
    toPhysical: (px: number) => Math.max(0, Math.min(physical, px / scale)),
  }
}
