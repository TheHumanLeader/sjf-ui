export function panelSizes(count: number, weights: readonly number[], minimum: number): number[] {
  if (!count) return []
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  if (weights.length !== count || !Number.isFinite(total) || total <= 0 || weights.some(w => w < 0)) {
    return Array(count).fill(100 / count)
  }

  const sizes = weights.map(weight => weight / total * 100)
  if (sizes.every(size => size >= minimum)) return sizes

  // Reserve the minimum first, then distribute the remaining space proportionally.
  const spare = sizes.map(size => Math.max(0, size - minimum))
  const available = 100 - count * minimum
  const sum = spare.reduce((a, b) => a + b, 0)
  if (available <= 0 || !sum) return Array(count).fill(100 / count)
  return spare.map(value => minimum + value / sum * available)
}

export function resizePanels(sizes: readonly number[], index: number, delta: number, minimum: number) {
  const next = [...sizes]
  const pair = sizes[index] + sizes[index + 1]
  const first = Math.min(pair - minimum, Math.max(minimum, sizes[index] + delta))
  next[index] = first
  next[index + 1] = pair - first
  return next
}
