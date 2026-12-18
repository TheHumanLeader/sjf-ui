import type { SjfTableFilter } from './index'

export function matchesFilter(value: unknown, condition: SjfTableFilter) {
  if (value == null) return false
  if (condition.operator === 'gte' || condition.operator === 'lte') {
    const a = Number(value), b = Number(condition.value)
    if (value === '' || !Number.isFinite(a) || !Number.isFinite(b)) return false
    return condition.operator === 'gte' ? a >= b : a <= b
  }
  const actual = String(value).toLowerCase()
  const expected = condition.value.trim().toLowerCase()
  return condition.operator === 'equals' ? actual === expected : actual.includes(expected)
}
