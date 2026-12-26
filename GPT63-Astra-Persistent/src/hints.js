// The space between the brand and tools changes with typeface, button
// captions and orientation. Read layout when their boxes change, never on a
// pedal stroke. Centre in the viewport where possible and tuck inward where not.
export function positionHints() {
  const brand = document.querySelector('#logo')
  const nav = document.querySelector('header nav')
  const message = document.querySelector('#event')
  function position() {
    if (message.hidden || !message.getClientRects().length) return
    const a = brand.getBoundingClientRect()
    const b = nav.getBoundingClientRect()
    const w = message.getBoundingClientRect().width
    const min = a.right + 13 + w / 2
    const max = b.left - 13 - w / 2
    if (min <= max) {
      message.style.left = Math.max(min, Math.min(innerWidth * 0.5, max)) + 'px'
      message.style.top = 'clamp(6px, 1.3vh, 13px)'
    } else {
      message.style.left = '50%'
      message.style.top = Math.ceil(Math.max(a.bottom, b.bottom) + 10) + 'px'
    }
  }
  const boxes = new ResizeObserver(position)
  for (const node of [brand, nav, message]) boxes.observe(node)
  addEventListener('resize', position)
  return position
}
