// Work in the untrimmed photo's normalized coordinates. A crop selects
// camera rays. Pixels always come from a new 3D render at the requested size.
const clip = (n, low, high) => Math.max(low, Math.min(n, high))
export function frame(aspect, ratio = aspect, zoom = 1, cx = 0.5, cy = 0.5) {
  const scale = clip(zoom, 1, 4)
  const width = Math.min(1, ratio / aspect) / scale
  const height = Math.min(1, aspect / ratio) / scale
  const x = clip(cx - width * 0.5, 0, 1 - width)
  const y = clip(cy - height * 0.5, 0, 1 - height)
  return { x, y, width, height, ratio, scale }
}

export function reframe(aspect, box, ratio = box.ratio, zoom = box.scale, dx = 0, dy = 0) {
  return frame(aspect, ratio, zoom, box.x + 0.5 * box.width + dx, box.y + 0.5 * box.height + dy)
}

// Scale around the pointer when it's inside the crop. The same point on
// the beak or a wheel will stay beneath it until we hit the photo's edge.
export function magnify(aspect, box, value, x, y) {
  const scale = clip(value, 1, 4)
  const k = 1 - box.scale / scale
  const dx = clip(x - box.x, 0, box.width) - box.width * 0.5
  const dy = clip(y - box.y, 0, box.height) - box.height * 0.5
  return reframe(aspect, box, box.ratio, scale, k * dx, k * dy)
}

// setViewOffset composes the framing and print tile into one projection.
// The full camera gate can be many times larger than the allocated tile.
export function gate(box, size = 3840) {
  const width = Math.max(1, Math.round(size * Math.min(1, box.ratio)))
  const height = Math.max(1, Math.round(size * Math.min(1, 1 / box.ratio)))
  const fullWidth = width / box.width
  const fullHeight = height / box.height
  return { width, height, fullWidth, fullHeight, left: box.x * fullWidth, top: box.y * fullHeight }
}
