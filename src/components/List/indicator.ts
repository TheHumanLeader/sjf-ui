type IndicatorRect = Pick<DOMRectReadOnly, 'left' | 'top' | 'width' | 'height'>

export function getSjfListIndicatorGeometry(origin: IndicatorRect, item: IndicatorRect) {
  // The 1px origin shares the indicator's positioning and scroll container.
  // Its screen dimensions are the scale applied by ancestors such as Popover.
  const scaleX = origin.width
  const scaleY = origin.height
  if (scaleX === 0 || scaleY === 0) return null

  return {
    x: (item.left - origin.left) / scaleX,
    y: (item.top - origin.top) / scaleY,
    width: item.width / scaleX,
    height: item.height / scaleY,
  }
}
