export function controls(canvas, { action, drag, zoom, tap, key, holdable }) {
  const pressed = new Set()
  const holders = new Map()
  const touches = new Map()
  let didMove = false,
    lastTap = -1
  const aliases = {
    w: 'fast',
    arrowup: 'fast',
    s: 'brake',
    arrowdown: 'brake',
    a: 'left',
    arrowleft: 'left',
    d: 'right',
    arrowright: 'right',
  }
  function clear() {
    pressed.clear()
    holders.clear()
    touches.clear()
    for (const btn of document.querySelectorAll('[data-hold]')) btn.classList.remove('on')
  }
  function values() {
    const on = new Set(holders.values())
    for (const raw of pressed) on.add(aliases[raw])
    return {
      fast: on.has('fast'),
      brake: on.has('brake'),
      side: Number(on.has('right')) - Number(on.has('left')),
    }
  }
  window.addEventListener('blur', clear)
  document.addEventListener('click', (e) => {
    const button = e.target.closest('button[data-act]')
    if (!button || button.disabled) return
    if (e.detail !== 0) button.blur()
    action(button.dataset.act)
  })
  for (const button of document.querySelectorAll('[data-hold]')) {
    button.addEventListener('pointerdown', (e) => {
      if (!holdable()) return
      e.preventDefault()
      button.setPointerCapture(e.pointerId)
      holders.set(e.pointerId, button.dataset.hold)
      button.classList.add('on')
    })
    const up = (e) => {
      holders.delete(e.pointerId)
      if (!Array.from(holders.values()).includes(button.dataset.hold)) button.classList.remove('on')
    }
    for (const name of ['lostpointercapture', 'pointercancel', 'pointerup']) button.addEventListener(name, up)
  }
  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return
    if (e.defaultPrevented) return
    const button = e.target instanceof HTMLButtonElement
    if (button && (e.key === ' ' || e.key === 'Enter')) return
    if (e.target instanceof HTMLInputElement && !['Escape', 'p', 'P'].includes(e.key)) return
    const lower = e.key.toLowerCase()
    if (aliases[lower] && holdable()) {
      e.preventDefault()
      pressed.add(lower)
      return
    }
    if (e.repeat) return
    if (key(e.key, lower)) e.preventDefault()
  })
  window.addEventListener('keyup', (e) => pressed.delete(e.key.toLowerCase()))
  canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (e.deltaY) {
        const factor = e.deltaMode ? 29 : 1
        zoom(Math.exp(e.deltaY * (e.ctrlKey ? 0.00453 : 0.00116) * factor))
        e.preventDefault()
      }
    },
    { passive: false },
  )
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.button !== 2) return
    e.preventDefault()
    if (!touches.size) didMove = false
    else didMove = true
    canvas.setPointerCapture(e.pointerId)
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button === 2 })
  })
  canvas.addEventListener('pointermove', (e) => {
    const stored = touches.get(e.pointerId)
    if (!stored) return
    const x = e.clientX,
      y = e.clientY
    const dx = x - stored.x,
      dy = y - stored.y
    if (!didMove && Math.hypot(dx, dy) < 3.9) return
    didMove = true
    if (touches.size > 1) {
      const other = Array.from(touches.values()).find((p) => p !== stored)
      const before = Math.hypot(stored.x - other.x, stored.y - other.y)
      const after = Math.hypot(x - other.x, y - other.y)
      if (before > 1 && after > 1) zoom(before / after)
    } else {
      drag(dx / canvas.clientWidth, dy / canvas.clientHeight, stored.pan || e.shiftKey)
    }
    stored.x = x
    stored.y = y
  })
  canvas.addEventListener('pointerup', (e) => {
    if (!touches.has(e.pointerId)) return
    touches.delete(e.pointerId)
    if (didMove || e.button !== 0) return
    const now = performance.now()
    if (lastTap > 0 && now - lastTap < 316) {
      action('home')
      lastTap = -1
    } else if (!tap(e.clientX, e.clientY)) lastTap = now
  })
  for (const name of ['pointercancel', 'lostpointercapture'])
    canvas.addEventListener(name, (e) => touches.delete(e.pointerId))
  return { clear, values }
}
