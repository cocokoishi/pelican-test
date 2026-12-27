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
  KeyG: 'graphics',
  KeyV: 'meter',
}
export function controls(canvas, hooks) {
  const { action, engage, leap, moveCamera, zoom, free, clearMode } = hooks
  const fingers = new Map(),
    down = new Map(),
    buttons = new Map(),
    keyset = new Set()
  let gamepadState = {},
    gamepadId = null,
    mode = window.matchMedia('(pointer:coarse)').matches ? 'touch' : 'keys'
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
      mode = e.pointerType === 'touch' ? 'touch' : 'keys'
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
    if (e.pointerType === 'touch') mode = 'touch'
    if (e.detail > 0) hit.blur()
    action(hit.dataset.act)
  })
  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return
    const code = e.code
    if (e.target instanceof HTMLButtonElement && (code === 'Space' || code === 'Enter')) return
    // Native range and radio keys belong to the panel, including Space.
    if (e.target instanceof HTMLInputElement && !['Escape', 'KeyG', 'KeyV'].includes(code)) return
    if (
      document.body.hasAttribute('data-graphics') &&
      !['Escape', 'KeyG', 'KeyV', 'Enter', 'KeyF'].includes(code)
    )
      return
    const what = binding[code],
      use = actions[code]
    if (!what && !use) return
    e.preventDefault()
    if (e.repeat) return
    if (what || !['pause', 'resume'].includes(use)) mode = 'keys'
    if (use) {
      action(use)
      return
    }
    if (!free() && document.body.dataset.mode !== 'loading' && what === 'jump') {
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
    mode = e.pointerType === 'touch' ? 'touch' : 'keys'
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
    if (Object.values(value).some(Boolean)) mode = 'pad'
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
      if (mode === 'pad') mode = window.matchMedia('(pointer:coarse)').matches ? 'touch' : 'keys'
      gamepadState = {}
      highlight()
    }
  })
  let lastFeedback = -1
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
  function pulse(event, detail = {}) {
    if (mode !== 'pad' || gamepadId == null || calm.matches) return
    const pad = navigator.getGamepads?.()[gamepadId]
    const unit = pad?.vibrationActuator
    if (!unit?.playEffect) return
    const feedback = {
      boost: [138, 0.122, 0.416],
      pad: [167, 0.31, 0.437],
      touch: [103, clampImpact(detail.speed), 0.266],
      grind: [141, 0.167, 0.26],
      impact: [238, 0.61, 0.558],
      corner: detail.perfect ? [153, 0.321, 0.368] : [124, 0.211, 0.25],
      gate: [63, 0.019, 0.192],
      air: [87, 0.066, 0.266],
      line: [248, 0.46, 0.294],
      pass: detail.launch
        ? [197, 0.337, 0.524]
        : detail.close || detail.airborne
          ? [114, 0.116, 0.357]
          : [74, 0.064, 0.142],
    }[event]
    const now = performance.now()
    if (!feedback || now - lastFeedback < 63) return
    lastFeedback = now
    const [duration, strongMagnitude, weakMagnitude] = feedback
    try {
      unit
        .playEffect('dual-rumble', { duration, startDelay: 0, strongMagnitude, weakMagnitude })
        ?.catch?.(() => {})
    } catch {
      /* Some pads only expose a single frequency actuator. */
    }
  }
  return {
    empty,
    pad,
    pulse,
    get mode() {
      return mode
    },
  }
}
function clampImpact(speed) {
  return Math.min(0.687, Math.max(0.134, (speed || 3) * 0.051))
}
