import { icons } from '../ui.js'
import { photograph } from '../souvenir.js'
import cards from '../atlas.json' with { type: 'json' }
import { regions, routes } from '../routes.js'
import { stage, runTrail } from './rider.js'
import { layout, stars, hz, letterCount } from './road.js'
import { ridgeScene } from './stage.js'

const svg = (d) => '<svg aria-hidden="true" viewBox="0 0 24 24">' + d + '</svg>'
const left = '<path d="M15 4l-8 8 8 8"/>'
const spring = '<path d="M4 18l8-12 8 12M8 20l4-6 4 6"/>'
const wings = '<path d="M12 19C9 9 6 8 2 8l2 4h2l2 3 4 4 4-4 2-3h2l2-4c-4 0-7 1-10 11Z"/>'
const marks = (n) => String(n).padStart(2, '0')
const clock = (t) => Math.floor(t / 60) + ':' + marks(Math.floor(t) % 60)
const rank = (n) =>
  '<span class="ridgeRank" aria-label="' +
  stars(n) +
  ' 星">' +
  '★'.repeat(stars(n)) +
  '<i>' +
  '★'.repeat(3 - stars(n)) +
  '</i></span>'
const performanceName = ['继续练习', '山路新秀', '乘风信使', '飞跃山海']
const timing = { T: '平骑', J: '短按', W: '按住' }
const cameras = ['追坡侧拍', '越肩追车', '高空巡航']
export function trailRaces(scene, trip, sound, options, hud, invalidate) {
  const dialog = document.querySelector('dialog')
  const root = document.createElement('section')
  root.id = 'ridge'
  root.hidden = true
  root.setAttribute('aria-label', '山海越野')
  const button = (id, title, glyph) =>
    '<button id="trail' +
    id +
    '" aria-label="' +
    title +
    '" title="' +
    title +
    '">' +
    svg(glyph) +
    '</button>'
  root.innerHTML = `
  <div id="trailSurface"></div>
  <div id="trailTop">
    <div id="trailPlace">
     ${button('Exit', '回到骑行', left)}
     <div><b id="trailName"></b><small id="trailTime"></small></div>
    </div>
    <div id="trailPanel">
      <div><strong id="trailPoints"></strong><small id="trailCount"></small></div>
      <div id="trailProgress">${'<i></i>'.repeat(letterCount)}</div>
    </div>
    <div id="trailTools">
      ${button('Sound', '环境音 (M)', icons.mute)}
      ${button('Photo', '拍照 (P)', icons.photo)}
      ${button('View', '更换镜头 (C)', icons.view)}
      ${button('Pause', '暂停 (Esc)', icons.pause)}
    </div>
  </div>
  <aside id="trailCue">
    <div><small id="trailNumber"></small><b id="trailCommand"></b></div>
    <div class="trailMeter"><div></div><i></i></div>
  </aside>
  <button id="trailJump" aria-label="短按起跳，长按滑翔">
    <span>${svg(spring)}</span>
    <strong>起跳</strong>
  </button>
  <div id="trailFeedback" hidden role="status"></div>
  <div id="trailVeil"></div>`
  document.body.appendChild(root)
  const $ = (id) => root.querySelector('#trail' + id)
  const tools = $('Progress').children
  const jump = $('Jump')
  const meter = root.querySelector('.trailMeter i')
  const feedback = $('Feedback')
  const ids = new Set()
  let chosen = 0,
    viewer,
    run,
    frame,
    started = false,
    finished = false,
    shot = 0,
    grand = 0,
    feedbackUntil = 0,
    readout = ''
  function menu(i = trip.state().route.i) {
    chosen = i
    const a = layout(i)
    const notes = trip.ridges.filter((v) => stars(v) === 3).length
    const tile = (c) =>
      `<button data-trail="pick" data-number="${c.i}" ${c.i === chosen ? 'class="current"' : ''}><img alt="" src="${cards[c.i]}"><div><small>${marks(c.i + 1)}　${c.name}</small><b>${layout(c.i).name}</b>${rank(trip.ridges[c.i])}</div></button>`
    hud.show(
      '山海越野',
      `
    <div class="trailMenu">
     <div class="trailHeading"><button data-trail="region" aria-label="上一个地区" data-number="${(a.route.region + 7) % 8}">${svg(left)}</button>
     <b>${marks(a.route.region + 1)} / 08　${regions[a.route.region].name}</b>
     <button data-trail="region" aria-label="下一个地区" data-number="${(a.route.region + 1) % 8}">${svg(left)}</button></div>
     <div class="trailChoices">${routes
       .slice(a.route.region * 3, a.route.region * 3 + 3)
       .map(tile)
       .join('')}</div>
     <p class="trailInfo"><strong>${a.name}</strong><span>${Math.round(a.length)} m · ${clock(a.duration)}</span><span>最佳 ${trip.ridges[i]} 分</span><span>全岛三星 ${notes} / 24</span></p>
     <nav class="trailLaunch"><button data-trail="start" class="accent">开始挑战</button><button data-trail="watch">看派洛示范</button><button data-trail="all">连看 24 站</button><button data-trail="scores">越野成绩</button></nav>
     <div class="trailHow"><span><b>短按</b> 越坡</span><span><b>按住</b> 展翅滑翔</span><span><b>平骑</b> 松开按键</span></div>
     <p>在指针到达右侧白线时按空格或点屏幕，让派洛接住空中的信。滑翔时按住直到收信。每封信 60 分，击中中心 100 分。示范不计分。Esc 暂停。</p>
    </div>`,
    )
  }
  function scores() {
    const total = trip.ridges.reduce((sum, n) => sum + n, 0)
    hud.show(
      '越野成绩',
      `<div class="trailMenu">
    <p>全岛 ${total} / 57,600 分　三星 ${trip.ridges.filter((n) => stars(n) === 3).length} / 24</p>
    <p>一星 1000 分，二星 1600 分，三星 2100 分。点选任意一站就能去挑战。</p>
    <nav><button data-trail="choose">回到选站</button></nav>
    <div class="trailScores">${routes.map((r) => '<button data-trail="pick" data-number="' + r.i + '"><small>' + marks(r.i + 1) + '</small><b>' + layout(r.i).name + '</b>' + rank(trip.ridges[r.i]) + '<span>' + trip.ridges[r.i] + '</span></button>').join('')}</div></div>`,
    )
  }
  function ready(demo, number = 0) {
    trip.save()
    if (!viewer) viewer = ridgeScene(scene)
    release()
    const same = run?.state.course.i === chosen
    run = runTrail(same ? run.state.course : stage(chosen), demo)
    grand = number
    if (number < 2) shot = 0
    started = finished = false
    frame = null
    feedbackUntil = 0
    readout = ''
    feedback.hidden = true
    root.hidden = false
    document.body.classList.remove('clean', 'hideTrail')
    document.querySelector('header').hidden = false
    document.querySelector('footer').hidden = false
    document.body.classList.add('racing')
    document.querySelector('#arrived').hidden = true
    jump.hidden = demo
    $('Name').textContent = run.state.course.name
    $('Sound').innerHTML = svg(sound.enabled ? icons.sound : icons.mute)
    for (const m of tools) m.className = ''
    dialog.close()
    update()
  }
  function exit(toMenu = false) {
    if (!run) return
    release()
    viewer.close()
    run = frame = null
    root.hidden = true
    document.body.classList.remove('racing', 'hideTrail')
    dialog.close()
    sound.tick(0, false, false)
    invalidate()
    if (toMenu) menu(chosen)
  }
  function pause() {
    if (!run || finished || dialog.open) return
    release()
    const f = run.state
    hud.show(
      '越野暂停',
      `<div class="trailMenu">
   <p><strong>${f.course.name}</strong>　${clock(f.t)} / ${clock(f.course.duration)}　已接 ${f.hits}/24 封信</p>
   <p>${f.demo ? '示范中可以按 C 换镜头、P 拍照。' : '车轮到达绿色跳板中心时短按起跳。遇到紫色跳板就按住滑翔，收到信再松开。橙色标线保持平骑即可。'}</p>
   <nav><button class="accent" data-trail="resume">继续</button><button data-trail="retry">重新开始</button>
   <button data-trail="menu">重新选站</button><button data-trail="exit">返回骑行</button></nav></div>`,
    )
  }
  function summary() {
    const f = run.state
    const record = !f.demo && trip.logTrail(chosen, f.score)
    const next = (chosen + 1) % routes.length
    hud.show(
      grand === routes.length ? '山海全程抵达' : f.demo ? '示范结束' : '越野完成',
      `<div class="trailMenu">
    <div class="trailMedals">${rank(f.demo ? trip.ridges[chosen] : f.score)}<b>${f.demo ? (grand === routes.length ? '24 段山海越野' : '派洛的示范') : f.score + ' 分 · ' + performanceName[stars(f.score)]}</b></div>
    <p>${grand === routes.length ? '走过 21.42 公里的起伏桥面，接住 576 封信。' : f.course.name + '　接住 ' + f.hits + '/24 封　正中 ' + f.perfect + ' 封　最长连收 ' + f.best + ' 封'}</p>
    <div class="gateReport">${f.log.map((v, i) => '<span title="第 ' + (i + 1) + ' 封" class="' + (v.perfect ? 'star' : v.success ? 'hit' : 'miss') + '">' + (v.perfect ? '★' : v.success ? '✓' : '–') + '</span>').join('')}</div>
    <p>${record ? '刷新了本站纪录，已记入纪念册。' : '本站个人最佳 ' + trip.ridges[chosen] + ' 分。'}${f.demo ? '示范不计分。' : ''}</p>
    <nav><button data-trail="start" class="accent">${f.demo ? '亲自挑战' : '重新挑战'}</button>
    <button data-trail="next">下一站 · ${routes[next].name}</button>
    <button data-trail="menu">选站</button><button data-trail="exit">返回骑行</button></nav></div>`,
    )
  }
  dialog.addEventListener('click', (e) => {
    const b = e.target.closest('[data-trail]')
    if (!b) return
    const v = Number(b.dataset.number)
    const actions = {
      region: () => menu(3 * v),
      pick: () => menu(v),
      start: () => ready(false),
      watch: () => ready(true),
      all: () => ready(true, 1),
      choose: () => menu(chosen),
      menu: () => exit(true),
      retry: () => ready(run.state.demo, grand),
      scores,
      resume: () => dialog.close(),
      exit: () => exit(),
      next: () => {
        chosen = (chosen + 1) % routes.length
        ready(run.state.demo)
      },
    }
    actions[b.dataset.trail]?.()
  })
  // A native dialog also closes via the backdrop or Escape.
  dialog.addEventListener('close', () => {
    if (run && finished && !dialog.open) exit()
  })
  function announce(text, seconds = 0.68) {
    feedback.hidden = false
    feedback.textContent = text
    feedbackUntil = run.state.t + seconds
  }
  function picture() {
    if (!run || !frame || dialog.open) return
    release()
    const { renderer, scene: world, camera } = scene
    const { print, clean, mountPrint } = photograph(renderer, world, camera, frame)
    const name = 'Pelican-' + run.state.course.name
    hud.show(
      '越野快照',
      `<img class="snapshot" src="${print}" alt="山海越野"><nav><a download="${name}.jpg" href="${print}">保存明信片 ↓</a><a download="${name}-3D.jpg" href="${clean}">保存原图 ↓</a></nav>`,
    )
    mountPrint(dialog)
  }
  function angle() {
    shot = (shot + 1) % cameras.length
    announce(cameras[shot], 1.3)
  }
  function audio() {
    document.querySelector('#sound').click()
    $('Sound').innerHTML = svg(sound.enabled ? icons.sound : icons.mute)
  }
  $('Exit').onclick = () => exit()
  $('Pause').onclick = pause
  $('Photo').onclick = picture
  $('View').onclick = angle
  $('Sound').onclick = audio
  function press(id) {
    if (!run || run.state.demo || finished || dialog.open) return
    ids.add(id)
    run.input(true)
    jump.classList.add('down')
  }
  function release(id) {
    if (id === undefined) ids.clear()
    else ids.delete(id)
    if (!ids.size) {
      if (run) run.input(false)
      jump.classList.remove('down')
    }
  }
  for (const el of [jump, $('Surface')]) {
    el.onpointerdown = (e) => {
      if (e.button !== 0) return
      e.preventDefault()
      el.setPointerCapture(e.pointerId)
      press(e.pointerId)
    }
    el.onlostpointercapture = el.onpointerup = el.onpointercancel = (e) => release(e.pointerId)
  }
  root.oncontextmenu = (e) => e.preventDefault()
  const isKey = (k) => [' ', 'w', 'arrowup'].includes(k)
  window.addEventListener(
    'keydown',
    (e) => {
      if (!run || e.ctrlKey || e.metaKey || e.altKey || dialog.open) return
      const k = e.key.toLowerCase()
      e.stopPropagation()
      if (isKey(k)) {
        e.preventDefault()
        if (run.state.demo) {
          if (!e.repeat) pause()
        } else if (!e.repeat) press(k)
        return
      }
      const action = {
        escape: pause,
        r: pause,
        c: angle,
        p: picture,
        m: audio,
        b: () => sound.bell(),
        f: () => document.querySelector('#full').click(),
        h: () => document.body.classList.toggle('hideTrail'),
      }[k]
      if (action) {
        e.preventDefault()
        if (!e.repeat) action()
      }
    },
    true,
  )
  window.addEventListener(
    'keyup',
    (e) => {
      const k = e.key.toLowerCase()
      if (run && isKey(k)) release(k)
    },
    true,
  )
  window.addEventListener('blur', () => release())
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) release()
  })
  function update() {
    const f = run.state
    const c = f.course
    const beat = c.beats[f.index]
    const display = [f.index, Math.floor(f.t), f.gliding, f.up, beat && f.tick >= beat.start - 22].join('.')
    if (display !== readout) {
      readout = display
      $('Points').textContent = f.demo
        ? grand
          ? '示范 ' + marks(grand) + '/24'
          : '派洛示范'
        : f.score + ' 分'
      $('Count').textContent = '已接 ' + f.hits + '/24　连收 ' + f.streak
      $('Time').textContent = routes[chosen].name + '　' + clock(f.t) + ' / ' + clock(c.duration)
      $('Number').textContent = beat
        ? '第 ' + marks(f.index + 1) + ' 封　·　' + routes[chosen].name
        : '冲过终点'
      const command = !beat
        ? '到站啦'
        : beat.kind === 'T'
          ? '保持平骑'
          : f.gliding
            ? '滑翔中'
            : f.up
              ? '腾空中'
              : timing[beat.kind] + (beat.kind === 'J' ? '起跳' : '滑翔')
      $('Command').textContent = command
      root.dataset.cue = beat?.kind || 'T'
      jump.querySelector('span').innerHTML = svg(beat?.kind === 'W' ? wings : spring)
      jump.querySelector('strong').textContent = beat?.kind === 'W' ? '按住' : '起跳'
    }
    const left = beat ? beat.start - f.tick : 0
    const progress = Math.min(1, Math.max(0, 0.82 - left / (hz * 2.33)))
    meter.style.left = 100 * progress + '%'
    $('Cue').classList.toggle('now', !!beat && beat.kind !== 'T' && Math.abs(left) < 20)
    if (f.t > feedbackUntil) feedback.hidden = true
  }
  function draw(dt, invalidated) {
    if (dialog.open || finished) {
      sound.tick(0, false, false)
      return
    }
    if (!started) dt = 0
    started = true
    if (!dt && !invalidated && frame) return
    const old = run.state.index
    const f = run.advance(dt)
    if (f.index !== old) {
      const { perfect, success, award } = f.log[old]
      tools[old].className = perfect ? 'perfect' : success ? 'hit' : 'miss'
      if (success) sound.gate(perfect)
      announce(f.demo ? '接到了' : success ? (perfect ? '正中！ +100' : '收到 +' + award) : '错过了这一封')
    }
    update()
    const fadeIn = grand > 1 ? Math.max(0, 1 - f.t / 0.52) : 0
    const fadeOut = grand && grand < routes.length ? Math.max(0, 1 - (f.course.duration - f.t) / 0.53) : 0
    $('Veil').style.opacity = Math.max(fadeIn, fadeOut)
    frame = viewer.draw(f, shot, trip.outfit, options.light)
    sound.tick(
      f.t,
      true,
      ![2, 3, 5].includes(f.course.route.region),
      Math.min(1, f.altitude * 0.31),
      f.course.route.region,
    )
    if (f.done) {
      if (grand && grand < routes.length) {
        chosen = (chosen + 1) % routes.length
        ready(true, grand + 1)
        return
      }
      finished = true
      release()
      summary()
    }
  }
  return {
    menu,
    draw,
    get active() {
      return !!run
    },
  }
}
