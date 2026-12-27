import { standardGraphics, rasterSize } from '../film/resolution.js'

const $ = (id) => document.getElementById(id)
const write = (node, value) => {
  if (node.textContent !== value) node.textContent = value
}

export function displaySettings(performance) {
  const { control } = performance
  const panel = $('renderPanel')
  const back = $('returnToStop')
  const pause = $('pauseCard')
  const open = $('graphicsButton')
  const auto = $('dynamicScale')
  const meter = $('meterSwitch')
  const floor = $('scaleMin')
  const ceiling = $('scaleMax')
  const floorRow = $('floorRow')
  const goals = [...panel.querySelectorAll('[name=targetHz]')]
  const badge = $('fpsMeter')
  const speed = $('liveFps')
  const scale = $('livePercent')
  let sample = -1,
    shownScale = -1
  function redraw() {
    const options = control.settings
    const { stats } = control
    const w = performance.metrics?.w || window.innerWidth
    const h = performance.metrics?.h || window.innerHeight
    const frame = rasterSize(w, h, control.scale)
    write($('lastFps'), stats.fps > 0 ? String(Math.round(stats.fps)) : '—')
    write($('rasterPixels'), frame.width + ' × ' + frame.height)
    write($('displayPixels'), w + ' × ' + h)
    write($('frameTime'), stats.ms > 0 ? stats.ms.toFixed(1) + ' ms' : '等待采样')
    write($('renderRatio'), control.scale + '%')
    write($('displayRate'), options.auto ? '动态 · ' + options.target + ' FPS' : '固定比例')
    auto.checked = options.auto
    meter.checked = options.meter
    floorRow.hidden = !options.auto
    $('goalRow').hidden = !options.auto
    for (const goal of goals) goal.checked = Number(goal.value) === options.target
    write($('ceilingName'), options.auto ? '最高比例' : '渲染比例')
    for (const [field, value] of [
      [floor, options.floor],
      [ceiling, options.ceiling],
    ]) {
      field.value = String(value)
      field.style.setProperty('--fill', (value - 50) * 2 + '%')
      field.setAttribute('aria-valuetext', value + '%')
      write($(field.id + 'Value'), value + '%')
    }
    const hint = options.auto
      ? '按负载在 ' + options.floor + '% 和 ' + options.ceiling + '% 之间调节 3D 画面。'
      : options.ceiling === 100
        ? '已锁定原生分辨率。'
        : '3D 画面固定以 ' + options.ceiling + '% 的比例渲染。'
    write($('graphicsHint'), hint + '仪表与照片保持原分辨率。')
    badge.hidden = !options.meter
    paint(true)
  }
  function paint(force = false) {
    if (badge.hidden) return
    const { stats } = control
    if (!force && sample === stats.sample && shownScale === control.scale) return
    sample = stats.sample
    shownScale = control.scale
    write(speed, stats.fps > 0 ? String(Math.round(stats.fps)) : '—')
    write(scale, shownScale + '%')
  }
  function edit(changes, persist = true) {
    performance.configure({ ...control.settings, ...changes }, persist)
    redraw()
  }
  function show(want, focus = true) {
    if (panel.hidden === !want) return
    // A key can arrive before the browser has recomputed focus after
    // hiding the panel. Release the old button before the next jump.
    if (!want && panel.contains(document.activeElement)) document.activeElement.blur()
    open.setAttribute('aria-expanded', String(want))
    pause.hidden = want
    panel.hidden = !want
    if (want) {
      redraw()
      panel.scrollTop = 0
      if (focus) back.focus({ preventScroll: true })
    } else if (focus) open.focus({ preventScroll: true })
  }
  function toggleMeter() {
    edit({ meter: !control.settings.meter })
  }
  auto.addEventListener('change', () => edit({ auto: auto.checked }))
  meter.addEventListener('change', toggleMeter)
  for (const radio of goals)
    radio.addEventListener('change', () => {
      if (radio.checked) edit({ target: Number(radio.value) })
    })
  for (const field of [floor, ceiling]) {
    const shift = (persist) => {
      const n = Number(field.value)
      const { floor: low, ceiling: high } = control.settings
      edit(
        field === floor ? { floor: n, ceiling: Math.max(high, n) } : { ceiling: n, floor: Math.min(low, n) },
        persist,
      )
    }
    field.addEventListener('input', () => shift(false))
    field.addEventListener('change', () => shift(true))
  }
  $('displayDefaults').addEventListener('click', () => edit(standardGraphics))
  redraw()
  return {
    show,
    paint,
    toggleMeter,
    redraw,
    get opened() {
      return !panel.hidden
    },
  }
}
