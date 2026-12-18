/** Pixel geometry is shared by both axes. Never let the minimum size consume all drag travel. */
export function scrollbarThumb(track: number, viewport: number, max: number, offset: number, minimum: number) {
  const length = Math.max(0, track)
  if (max <= 0 || !length) return { size: length, travel: 0, position: 0 }
  const size = Math.min(Math.max(0, length - 1), Math.max(minimum, length * viewport / (viewport + max)))
  const travel = length - size
  return { size, travel, position: travel * Math.max(0, Math.min(1, offset / max)) }
}

export function clampScroll(value: number, max: number) {
  return Math.min(Math.max(0, value), max)
}
