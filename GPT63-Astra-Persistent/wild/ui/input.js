const binding = {
  KeyW: 'boost',
  ArrowUp: 'boost',
  ShiftLeft: 'boost',
  ShiftRight: 'boost',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  KeyS: 'brake',
  ArrowDown: 'brake',
  KeyQ: 'back',
  Space: 'jump',
}
const actions = {
  Escape: 'pause',
  Enter: 'resume',
  KeyB: 'bell',
  KeyP: 'photo',
  KeyM: 'mute',
  KeyN: 'music',
  KeyH: 'hide',
  KeyC: 'camera',
  KeyF: 'full',
  KeyR: 'retry',
}
export function controls(canvas, hooks) {
  const { action, engage, leap, moveCamera, zoom, free, clearMode } = hooks
  const fingers = new Map(),
    down = new Map(),
    buttons = new Map(),
    keyset = new Set()
  let gamepadState = {},
    gamepadId = null
  const read = (key) => keyset.has(key) || !!gamepadState[key]
  const side = () => Number(read('right')) - Number(read('left'))
  const heading = () => Math.max(-1, Math.min(1, side() || gamepadState.axis || 0))
  const hold = () => ({
    side: heading(),
    boost: read('boost'),
    brake: read('brake'),
    jump: read('jump'),
    back: read('back'),
  })
  function highlight() {
    for (const [type, button] of buttons) {
      const flag =
        read(type) || (type === 'left' && heading() < -0.2) || (type === 'right' && heading() > 0.2)
      button.classList.toggle('on', flag)
      button.setAttribute('aria-pressed', String(flag))
    }
  }
  function empty() {
    fingers.clear()
    down.clear()
    keyset.clear()
    gamepadState = {}
    highlight()
  }
  function change(key, value) {
    const prev = read('jump')
    if (value) down.set(key, value)
    else down.delete(key)
    keyset.clear()
    for (const item of down.values()) keyset.add(item)
    if (read('jump') && !prev) leap(heading())
    highlight()
  }
  for (const button of document.querySelectorAll('[data-key]')) {
    buttons.set(button.dataset.key, button)
    button.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return
      e.preventDefault()
      button.setPointerCapture(e.pointerId)
      engage()
      change(e.pointerId, button.dataset.key)
    })
    for (const event of ['pointercancel', 'lostpointercapture', 'pointerup'])
      button.addEventListener(event, (e) => change(e.pointerId, null))
    button.addEventListener('click', (e) => {
      if (e.detail > 0) return
      engage()
      change('assist', button.dataset.key)
      setTimeout(() => change('assist', null), 231)
    })
  }
  document.addEventListener('click', (e) => {
    const hit = e.target.closest('[data-act]')
    if (!hit || hit.disabled) return
    if (e.detail > 0) hit.blur()
    action(hit.dataset.act)
  })
  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return
    const code = e.code
    if (e.target instanceof HTMLButtonElement && (code === 'Space' || code === 'Enter')) return
    const what = binding[code],
      use = actions[code]
    if (!what && !use) return
    e.preventDefault()
    if (e.repeat) return
    if (use) {
      action(use)
      return
    }
    if (!free() && what === 'jump') {
      action('resume')
      return
    }
    engage()
    change(code, what)
  })
  window.addEventListener('keyup', (e) => {
    if (down.has(e.code)) change(e.code, null)
  })
  window.addEventListener('blur', empty)
  canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.button !== 2) return
    e.preventDefault()
    if (clearMode()) return
    if (!free()) return
    canvas.setPointerCapture(e.pointerId)
    engage()
    const start = { x: e.clientX, y: e.clientY, turn: e.button === 2, slide: false }
    fingers.set(e.pointerId, start)
    if (e.pointerType === 'mouse' && !start.turn) {
      start.slide = true
      change(e.pointerId, 'jump')
    }
  })
  canvas.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId)
    if (!f) return
    const dx = e.clientX - f.x,
      dy = e.clientY - f.y
    if (f.turn) {
      f.x = e.clientX
      f.y = e.clientY
      moveCamera(dx / canvas.clientWidth, dy / canvas.clientHeight)
      return
    }
    if (e.pointerType === 'mouse') return
    if (!f.slide && Math.hypot(dx, dy) < 8) return
    f.slide = true
    change(e.pointerId, Math.abs(dx) > 13 ? (dx > 0 ? 'right' : 'left') : null)
  })
  function end(e) {
    const f = fingers.get(e.pointerId)
    if (!f) return
    fingers.delete(e.pointerId)
    if (!f.slide && !f.turn && e.type === 'pointerup') leap(heading())
    if (f.turn) action('home')
    change(e.pointerId, null)
  }
  for (const event of ['pointerup', 'lostpointercapture', 'pointercancel'])
    canvas.addEventListener(event, end)
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || !e.deltaY || !free()) return
      zoom(Math.exp(e.deltaY * (e.deltaMode ? 0.056 : 0.00136)))
      e.preventDefault()
    },
    { passive: false },
  )
  canvas.addEventListener('dblclick', () => action('home'))
  function pad() {
    if (gamepadId == null) return hold()
    const device = navigator.getGamepads?.()[gamepadId]
    if (!device) return hold()
    const pushed = (i) => !!device.buttons[i]?.pressed
    const axis = device.axes[0] || 0
    const value = {
      axis: Math.abs(axis) > 0.147 ? (Math.sign(axis) * (Math.abs(axis) - 0.147)) / 0.853 : 0,
      left: pushed(14),
      right: pushed(15),
      boost: pushed(7) || pushed(2) || pushed(12),
      brake: pushed(6) || pushed(13),
      jump: pushed(0),
      back: pushed(4),
      pause: pushed(9),
      camera: pushed(3),
    }
    if (value.pause && !gamepadState.pause) action('pause')
    if (value.camera && !gamepadState.camera) action('camera')
    const started = value.jump && !gamepadState.jump
    if (started || (!gamepadState.boost && value.boost)) engage()
    const changed = Object.keys(value).some((k) => value[k] !== gamepadState[k])
    gamepadState = value
    if (started) leap(heading())
    if (changed) highlight()
    return hold()
  }
  window.addEventListener('gamepadconnected', (e) => {
    gamepadId = e.gamepad.index
  })
  window.addEventListener('gamepaddisconnected', (e) => {
    if (e.gamepad.index === gamepadId) {
      gamepadId = null
      gamepadState = {}
      highlight()
    }
  })
  return { empty, pad }
}
