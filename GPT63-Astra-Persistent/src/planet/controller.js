import { littlePlanet } from './stage.js'
import { orbitClock, nearest, count, wrap } from './orbit.js'
import { routes, LEG, regions } from '../routes.js'
import { T } from '../shape.js'
import { icons, toast } from '../ui.js'
import { photograph } from '../souvenir.js'

const arrow = '<path d="M15 4l-8 8 8 8"/>'
const planetIcon =
  '<circle cx="12" cy="12" r="8"/><path d="M5 9Q-2 15 2 17t12-2q12-6 7-8l-3-.3"/><path d="M14 4l4-2M22 18h-3m1.5-1.5v3"/>'
const svg = (d) => '<svg aria-hidden="true" viewBox="0 0 24 24">' + d + '</svg>'
const label = (i) => String(i + 1).padStart(2, '0')
const views = ['星球骑行', '环岛全景', '逐星特写']
const clamp = T.MathUtils.clamp

export function atlasPlanet(renderer, trip, sound, options, hud, invalidate) {
  const root = document.createElement('section')
  root.id = 'planetary'
  root.setAttribute('aria-label', '小小星球')
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-modal', 'true')
  root.hidden = true
  const opener = document.createElement('button')
  opener.id = 'globe'
  opener.className = 'glass'
  opener.title = '小小星球 (O)'
  opener.setAttribute('aria-label', opener.title)
  opener.innerHTML = svg(planetIcon) + '<span>小小星球</span>'
  document.querySelector('header nav').prepend(opener)
  const button = (name, title, content) =>
    '<button id="planet' +
    name +
    '" title="' +
    title +
    '" aria-label="' +
    title +
    '">' +
    content +
    '</button>'
  const menu = routes
    .map((r) => '<option value="' + r.i + '">' + label(r.i) + '　' + r.name + '</option>')
    .join('')
  const pins = routes
    .map(
      (r) =>
        '<button class="orbitPin" title="' +
        r.name +
        '" aria-label="' +
        r.name +
        '" data-stop="' +
        r.i +
        '">' +
        label(r.i) +
        '</button>',
    )
    .join('')
  root.innerHTML = `
  <div id="spinSurface" aria-label="左右拨动星球，上下转动镜头，双指缩放"></div>
  <div id="orbitPins" hidden>${pins}</div>
  <div id="orbitTop">
    ${button('Exit', '返回骑行 (Esc)', svg(arrow) + '<span>返回</span>')}
    <div id="orbitTools">
     ${button('Sound', '环境音 (M)', svg(icons.mute))}
     ${button('Photo', '星球快照 (P)', svg(icons.photo))}
     ${button('Full', '切换全屏 (F)', svg(icons.full))}
    </div>
  </div>
  <div id="orbitBottom">
    <div id="orbitLocation">
      <small id="orbitMileage"></small>
      <label><b id="orbitPlace"></b><span>⌄</span><select id="orbitDirectory" aria-label="选择任意一站">${menu}</select></label>
      <small id="orbitStatus"></small>
    </div>
    <div id="orbitDeck">
      ${button('Prev', '上一站 (←)', svg(arrow))}
      ${button('Play', '播放或暂停 (空格)', svg(icons.pause))}
      ${button('Next', '下一站 (→)', svg(arrow))}
      <span></span>
      ${button('View', '切换镜头 (C)', svg(icons.view))}
      ${button('Speed', '切换速度 (S)', '1×')}
    </div>
    ${button('Visit', '从这里试骑', '<span>从这里试骑</span>' + svg(arrow))}
  </div>
  <div id="orbitTip" role="status" hidden></div>`
  document.body.appendChild(root)
  const $ = (s) => root.querySelector('#' + s)
  const surface = $('spinSurface'),
    directory = $('orbitDirectory'),
    pinsBox = $('orbitPins')
  const markers = Array.from(pinsBox.children)
  const dialog = document.querySelector('dialog')
  const point = new T.Vector3()
  const fingers = new Map()
  let active = false,
    stage,
    clock,
    rate = 1,
    zoom = 1,
    elevation = 0,
    view = 0,
    target = 0,
    wait = 0
  let nod = 0,
    exit = null,
    selected = -1,
    dirty = false,
    tipTimer,
    drag = false
  let ready = false
  let lastRendered = 0
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  const refresh = () => {
    dirty = true
  }
  const command = (letter, fn) => {
    $('planet' + letter).onclick = fn
  }
  function tip(msg) {
    clearTimeout(tipTimer)
    $('orbitTip').textContent = msg
    $('orbitTip').hidden = false
    tipTimer = setTimeout(() => {
      $('orbitTip').hidden = true
    }, 2200)
  }
  function clear() {
    fingers.clear()
    drag = false
  }
  function open(returnTo) {
    if (active) return
    trip.save()
    exit = returnTo
    const stop = trip.state().route.i
    clock = orbitClock(stop, !reduce())
    dirty = true
    active = true
    ready = false
    root.hidden = false
    document.body.classList.add('circling')
    dialog.close()
    selected = -1
    rate = zoom = 1
    view = target = nod = wait = elevation = 0
    $('planetSpeed').textContent = '1×'
    clear()
    update()
    controls()
    $('planetExit').focus({ preventScroll: true })
    tip('左右拨动星球 · 点击站名选站')
  }
  function close(visit = false) {
    if (!active) return
    active = false
    root.hidden = true
    document.body.classList.remove('circling', 'cosmosOnly')
    clear()
    clearTimeout(tipTimer)
    invalidate()
    if (visit) {
      trip.visit(clock.stop)
      options.resetView()
      options.changeRoute()
      toast('自由试骑 · 在地图中返回主线')
    } else exit?.()
    exit = null
  }
  function controls() {
    $('planetPlay').innerHTML = svg(clock.running ? icons.pause : icons.play)
    $('planetPlay').setAttribute('aria-label', clock.running ? '暂停巡游' : '播放巡游')
    $('planetSound').innerHTML = svg(sound.enabled ? icons.sound : icons.mute)
  }
  function update() {
    const i = clock.stop
    if (i === selected) return
    selected = i
    const a = routes[i]
    $('orbitPlace').textContent = a.name
    directory.value = String(i)
    $('orbitMileage').textContent = label(i) + ' / 24　·　' + regions[a.region].name
    const sent = trip.progress >= (i + 1) * LEG
    $('orbitStatus').textContent = (sent ? '已送达' : '寄往') + ' · ' + a.to
    markers.forEach((m, j) => {
      m.classList.toggle('here', j === i)
      m.classList.toggle('sent', trip.progress >= (j + 1) * LEG)
    })
  }
  function pinPositions() {
    const enabled = view > 0.957 && view < 1.043 && target === 1
    pinsBox.hidden = !enabled
    if (!enabled) return
    const small = innerWidth < 680 || innerHeight < 570 || Math.min(innerHeight, innerWidth) < 715 * zoom
    for (let i = 0; i < count; i++) {
      const m = markers[i]
      const currentRegion = routes[i].region === routes[selected].region
      if (small && (currentRegion ? i !== selected : i % 3 !== 1)) {
        m.hidden = true
        continue
      }
      stage.pins[i].getWorldPosition(point)
      point.project(stage.camera)
      const x = ((point.x + 1) * innerWidth) / 2,
        y = ((1 - point.y) * innerHeight) / 2
      m.hidden = x < 18 || x > innerWidth - 18 || y < 40 || y > innerHeight - 69
      m.style.transform = 'translate(-50%,-50%) translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px)'
    }
  }
  function draw(dt, invalidated) {
    if (dialog.open) {
      sound.tick(0, false, false)
      return
    }
    if (!dirty && !invalidated && !clock.moving && nod <= 0 && view === target) return
    if (!ready) dt = 0
    // Allocate the model only when requested. Reuse it across visits.
    if (!stage) stage = littlePlanet()
    clock.advance(dt, rate)
    const smooth = reduce() ? 1 : 1 - Math.exp(-dt * 7.6)
    view += (target - view) * smooth
    if (Math.abs(view - target) < 0.002) view = target
    update()
    nod = Math.max(0, nod - dt * 1.6)
    stage.draw({
      position: clock.position,
      time: clock.time,
      zoom,
      elevation,
      view,
      aspect: innerWidth / innerHeight,
      outfit: trip.outfit,
      delivered: Math.floor(trip.progress / LEG),
      nod: Math.sin(nod * Math.PI),
    })
    pinPositions()
    lastRendered = nearest(clock.position)
    ready = true
    renderer.render(stage.scene, stage.camera)
    sound.tick(clock.time, clock.running, false, 0.21, routes[selected].region)
    dirty = false
  }
  function seek(i) {
    clock.seek(wrap(i))
    if (reduce()) clock.advance(5)
    update()
    controls()
    refresh()
  }
  function move(dir = 1) {
    seek(clock.stop + dir)
  }
  function toggle() {
    clock.play(!clock.running)
    update()
    controls()
    refresh()
  }
  function speed() {
    rate = rate === 1 ? 2 : rate === 2 ? 0.5 : 1
    $('planetSpeed').textContent = rate + '×'
  }
  function change() {
    target = (target + 1) % 3
    zoom = 1
    elevation = 0
    tip(views[target] + (target === 1 ? ' · 轻触站点定位' : ''))
    refresh()
  }
  function photo() {
    if (!ready) return
    const route = routes[lastRendered]
    const { mountPrint, clean, print } = photograph(renderer, stage.scene, stage.camera, {
      route,
      planet: true,
      region: regions[route.region],
      d: (lastRendered + 1) * LEG,
    })
    const name = 'Pelican-星球-' + route.name
    hud.show(
      '星球快照',
      `<img class="snapshot" alt="小小星球 · ${route.name}" src="${print}"><nav><a download="${name}.jpg" href="${print}">保存明信片 ↓</a><a download="${name}-3D.jpg" href="${clean}">保存原图 ↓</a></nav>`,
    )
    mountPrint(dialog)
  }
  function audio() {
    document.querySelector('#sound').click()
    controls()
    tip(sound.enabled ? '环境音已开启' : '环境音已关闭')
  }
  function full() {
    document.querySelector('#full').click()
  }
  function angleToScale(k) {
    zoom = clamp(zoom * k, 0.72, 1.34)
    refresh()
  }
  opener.onclick = () => open()
  directory.onchange = () => {
    seek(+directory.value)
    directory.blur()
  }
  command('Exit', () => close())
  command('Visit', () => close(true))
  command('Photo', photo)
  command('Sound', audio)
  command('Full', full)
  command('Prev', () => move(-1))
  command('Next', () => move(1))
  command('View', change)
  command('Speed', speed)
  command('Play', toggle)
  for (const m of markers) m.onclick = () => seek(+m.dataset.stop)
  const span = () => {
    const [a, b] = fingers.values()
    return Math.hypot(b[0] - a[0], b[1] - a[1])
  }
  surface.onpointerdown = (e) => {
    fingers.set(e.pointerId, [e.clientX, e.clientY])
    surface.setPointerCapture(e.pointerId)
    wait = 0
  }
  surface.onpointermove = (e) => {
    if (!fingers.has(e.pointerId)) return
    if (fingers.size === 2) {
      const distance = span()
      fingers.set(e.pointerId, [e.clientX, e.clientY])
      angleToScale(distance / Math.max(1, span()))
    } else {
      const [x, y] = fingers.get(e.pointerId)
      const dx = e.clientX - x,
        dy = e.clientY - y
      fingers.set(e.pointerId, [e.clientX, e.clientY])
      wait += Math.abs(dx) + Math.abs(dy)
      if (wait < 4) return
      elevation = clamp(elevation + dy * 0.0024, -0.135, 0.243)
      if (dx !== 0) {
        drag = true
        clock.spin((-dx * zoom * (target === 1 ? 13 : 8)) / Math.min(innerWidth, innerHeight))
        controls()
        update()
      }
      refresh()
    }
  }
  surface.onpointerup =
    surface.onpointercancel =
    surface.onlostpointercapture =
      (e) => {
        if (!fingers.delete(e.pointerId)) return
        if (!fingers.size && drag) {
          drag = false
          seek(nearest(clock.position))
        }
      }
  surface.ondblclick = () => {
    zoom = 1
    elevation = 0
    refresh()
  }
  surface.onwheel = (e) => {
    e.preventDefault()
    angleToScale(Math.exp(e.deltaY * 0.001))
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (!active || dialog.open || e.altKey || e.metaKey || e.ctrlKey) return
      e.stopPropagation()
      const k = e.key.toLowerCase()
      if (k === 'tab' || k === 'enter' || (e.target === directory && k !== 'escape')) return
      const action = {
        escape: () => close(),
        o: () => close(),
        p: photo,
        arrowleft: () => move(-1),
        arrowright: () => move(1),
        home: () => seek(0),
        end: () => seek(count - 1),
        ' ': toggle,
        c: change,
        s: speed,
        m: audio,
        f: full,
        h: () => document.body.classList.toggle('cosmosOnly'),
        b: () => {
          nod = 1
          sound.bell()
          refresh()
        },
      }[k]
      if (!action) return
      e.preventDefault()
      if (!e.repeat) action()
    },
    true,
  )
  return {
    open,
    draw,
    get active() {
      return active
    },
  }
}
