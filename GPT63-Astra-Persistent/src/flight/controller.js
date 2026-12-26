import banners from './banners.json' with { type: 'json' }
import { passport } from '../passport.js'
import { pilot, course, rank, clamp, gateAt, gateCount, segment } from './course.js'
import { trackingCamera, perspectives } from './camera.js'
import { icons } from '../ui.js'
import { routes, regions } from '../routes.js'
import { photograph } from '../souvenir.js'
import cards from '../atlas.json' with { type: 'json' }

const $ = (s) => document.querySelector(s)
const ear = '<path d="M2 4l20 8-20 8 4-8zM6 12h15"/>'
const exitPath = '<path d="M19 12H4m6-6-6 6 6 6"/>'
const target = '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M2 12h3m14 0h3"/>'
const svg = (path) => '<svg aria-hidden="true" viewBox="0 0 24 24">' + path + '</svg>'
const num = (i) => String(i).padStart(2, '0')
const time = (t) => Math.floor(t / 60) + ':' + num(Math.floor(t % 60))
const awards = ['完航', '铜翼', '银翼', '金翼']
const stars = (n) =>
  '<span class="flightStars" aria-label="' +
  n +
  ' 星">' +
  '★'.repeat(n) +
  '<span>' +
  '★'.repeat(3 - n) +
  '</span></span>'

export function flightDeck({ camera, renderer, scene, sound, trip, hud, options, pose, landscape }) {
  const dialog = $('dialog'),
    content = $('#content')
  let simulation = null,
    playingTape = null,
    chosen = 0,
    shot = 0,
    status = '',
    flightState,
    noticeT = 0,
    finished = false,
    nod = 0,
    first = true,
    held = false,
    rate = 1,
    tourNumber = 0
  const input = new Set()
  let pointer = null,
    z = 0,
    y = 0
  const button = document.createElement('button')
  button.id = 'dispatch'
  button.className = 'glass'
  button.innerHTML = svg(ear) + '<span>飞邮挑战</span>'
  button.title = '飞邮挑战 (G)'
  button.setAttribute('aria-label', button.title)
  $('header nav').prepend(button)
  const layer = document.createElement('section')
  layer.id = 'air'
  layer.hidden = true
  layer.innerHTML = `
 <div id="flightTop">
  <div class="airName glass">
   <button id="airExit" title="返回骑行" aria-label="返回骑行">${svg(exitPath)}</button>
   <span><b id="airName"></b><small id="airTime"></small></span>
  </div>
  <div id="airProgress" class="glass"><div id="gateCount"></div><div id="gateMarks"></div></div>
  <div class="airTools">
   <div id="points" class="glass"></div>
   <button class="glass round" id="airSound" title="环境音 (M)" aria-label="环境音"></button>
   <button class="glass round" id="airPause" title="暂停 (空格)" aria-label="暂停">${svg(icons.pause)}</button>
  </div>
 </div>
 <div id="flightFeedback" hidden role="status"></div>
 <div id="flightAim">
   <div id="indicator">
    <div class="aimLine"></div><div id="aimRing"></div>
    <svg viewBox="0 0 32 22" aria-hidden="true"><path fill="white" stroke="white" d="M16 3l12 12-12-4-12 4z"/></svg>
   </div>
   <small id="range"></small>
 </div>
 <div id="flightHint" hidden></div>
 <div id="airTimeline" class="glass" hidden>
   <button id="airHold"></button>
   <input id="airScrub" type="range" min="0" value="0" step="0.05" aria-label="回放进度" title="拖动回看任意时刻">
   <button id="airRate" title="切换回放速度" aria-label="切换回放速度">1×</button>
 </div>
 <div id="flightActions">
   <button class="glass round" id="airView" title="切换镜头 (C)" aria-label="切换镜头">${svg(icons.view)}</button>
   <button class="glass round" id="airPhoto" title="拍照 (P)" aria-label="拍照">${svg(icons.photo)}</button>
   <div id="stick" role="img" aria-label="拖动操纵飞行方向"><div></div></div>
 </div>`
  document.body.appendChild(layer)
  const veil = document.createElement('div')
  veil.id = 'airVeil'
  document.body.appendChild(veil)
  function showFlightLog() {
    hud.show(
      '飞行日志',
      `<nav><button data-fly="choose">回到选站</button><button class="accent" data-fly="export">下载成绩海报</button></nav>
   <p>点击任一站可查看航线。记录各站最高分，满分 2400。</p>
   ${regions
     .map(
       (region, j) => `<h3>${num(j + 1)}　${region.name}</h3><div class="grid">
   ${routes
     .slice(j * 3, j * 3 + 3)
     .map(
       (r) =>
         `<button class="tile ${chosen === r.i ? 'current' : ''}" data-fly="select" data-to="${r.i}"><strong>${r.name}</strong><small>${stars(rank(trip.records[r.i]))}</small><small>${trip.records[r.i]} 分</small></button>`,
     )
     .join('')}</div>`,
     )
     .join('')}`,
    )
  }
  async function printScores() {
    hud.show('成绩海报', '<p>正在整理飞行纪录…</p>')
    try {
      const data = await passport(trip, banners[routes[chosen].region])
      if (!dialog.open || $('h2').textContent !== '成绩海报') return
      hud.show(
        '成绩海报',
        `<img class="snapshot" alt="飞行成绩海报" src="${data}"><nav><button data-fly="log">返回日志</button><a href="${data}" download="Pelican-飞行日志.jpg">下载成绩海报 ↓</a></nav>`,
      )
    } catch {
      hud.show('成绩海报', '<p>无法制作成绩海报，请尝试重新打开日志。</p>')
    }
  }
  const marks = $('#gateMarks')
  for (let j = 0; j < gateCount; j++) marks.appendChild(document.createElement('i'))
  const timeline = $('#airTimeline'),
    scrub = $('#airScrub')
  const replayButton = () =>
    trip.reels[chosen] ? '<button data-fly="replay">' + svg(icons.play) + '最佳回放</button>' : ''
  function hold(value) {
    held = value
    const b = $('#airHold')
    b.title = held ? '继续回放' : '定格回放'
    b.setAttribute('aria-label', b.title)
    b.innerHTML = svg(held ? icons.play : icons.pause)
    if (held) status = ''
  }
  const outcome = (r) => (!r ? '' : r.perfect ? 'star' : r.hit ? 'hit' : 'miss')
  function seek(t) {
    if (!simulation?.state.replay) return
    hold(true)
    simulation = pilot(chosen, false, playingTape)
    const f = simulation.advance(clamp(t, 0, simulation.state.path.duration - 0.01))
    for (let i = 0; i < gateCount; i++) marks.children[i].className = outcome(f.results[i])
    finished = false
    first = true
    nod = 0
    flightState = null
  }
  scrub.oninput = () => seek(+scrub.value)
  $('#airHold').onclick = () => {
    if (finished) start(false, 0, true, playingTape)
    else hold(!held)
  }
  $('#airRate').onclick = () => {
    rate = rate === 1 ? 0.5 : rate === 0.5 ? 2 : 1
    $('#airRate').textContent = rate + '×'
  }
  function menu(i = trip.state().route.i) {
    chosen = i
    const a = routes[chosen],
      region = a.region,
      c = course(i),
      gold = trip.records.filter((score) => rank(score) === 3).length
    hud.show(
      '飞邮挑战',
      `
   <div class="airMenu">
    <div class="airIntro">
     <img src="${banners[region]}" alt="${regions[region].name}">
     <div><small>AIR MAIL　·　${num(i + 1)} / 24</small>
     <b>${a.name}</b><span>${regions[region].name}　·　${time(c.duration)}　·　${((c.duration * c.speed) / 1000).toFixed(2)} km</span>
     <span>${stars(rank(trip.records[i]))}　最佳 ${trip.records[i]}</span></div>
    </div>
    <div class="flightRegion"><button aria-label="上个地区" data-fly="region" data-to="${(region + 7) % 8}">${svg(exitPath)}</button>
     <b>${num(region + 1)}　${regions[region].name}</b>
     <button aria-label="下个地区" data-fly="region" data-to="${(region + 1) % 8}">${svg(exitPath)}</button>
    </div>
    <div class="grid">
     ${routes
       .slice(region * 3, region * 3 + 3)
       .map(
         (r) =>
           `<button class="tile ${r.i === i ? 'current' : ''}" data-fly="select" data-to="${r.i}" aria-pressed="${r.i === i}"><img src="${cards[r.i]}" alt=""><strong>${r.name}</strong><small>${stars(rank(trip.records[r.i]))}</small></button>`,
       )
       .join('')}
    </div>
    <p>自动起降。用方向键、WASD 或拖动屏幕瞄准信封。穿环 70 分，正中 100 分。</p>
    <div class="awardLine"><span>铜翼 900 · 银翼 1500 · 金翼 2100</span><strong>金翼 ${gold} / 24</strong></div>
    <nav><button data-fly="start" class="accent">${svg(ear)} 亲自操控</button>
    ${replayButton()}<button data-fly="tour">本站观光</button><button data-fly="grand">连飞 24 站</button><button data-fly="log">飞行日志</button></nav>
    <small>从选定航线起飞。全程连飞约 35 分钟，观光不计分。主线进度保留。</small>
   </div>`,
    )
  }
  function releaseControls() {
    input.clear()
    pointer = null
    z = 0
    y = 0
    moveKnob(0, 0)
  }
  function moveKnob(dx, dy) {
    $('#stick div').style.transform = 'translate(' + dx * 68 + '%,' + -dy * 68 + '%)'
  }
  button.onclick = () => menu()
  function start(guided, number = 0, replay = false, tape = replay ? trip.reels[chosen] : null) {
    // Saving may pick up a newer result from another tab. Keep this
    // playback tied to the selection through restarts and scrubbing.
    if (replay && !tape) return menu(chosen)
    playingTape = tape
    tourNumber = number
    trip.save()
    releaseControls()
    simulation = pilot(chosen, guided, playingTape)
    readoutKey = null
    veil.style.opacity = 0
    hold(false)
    rate = 1
    timeline.hidden = !replay
    scrub.max = simulation.state.path.duration
    scrub.value = 0
    $('#airRate').textContent = '1×'
    first = true
    finished = false
    nod = 0
    status = ''
    if (number < 2) shot = guided ? 3 : 0
    flightState = null
    document.body.classList.remove('clean', 'airClean')
    $('header').hidden = $('footer').hidden = false
    document.body.classList.add('flying')
    $('#arrived').hidden = true
    layer.hidden = false
    $('#airName').textContent = routes[chosen].name
    $('#airView').hidden = !guided && !replay
    $('#stick').hidden = $('#flightAim').hidden = guided || replay
    $('#points').hidden = guided
    $('#airSound').innerHTML = svg(sound.enabled ? icons.sound : icons.mute)
    $('#flightFeedback').hidden = true
    for (const item of marks.children) item.className = ''
    dialog.close()
  }
  function back() {
    releaseControls()
    simulation = null
    playingTape = null
    veil.style.opacity = 0
    layer.hidden = true
    document.body.classList.remove('flying', 'airClean')
    camera.fov = 30
    camera.updateProjectionMatrix()
    dialog.close()
  }
  function pause() {
    if (!simulation) return
    if (finished) {
      summary()
      return
    }
    releaseControls()
    const f = simulation.state
    hud.show(
      '飞行暂停',
      `<div class="airMenu">
   <p>${routes[chosen].name}　·　${time(f.t)} / ${time(f.path.duration)}　·　已穿过 ${f.hits} 环</p>
   <p>${f.replay ? '拖动进度条即可定格。按 C 切换镜头，按 P 拍照。点击倍速按钮可慢放或快进。' : f.guided ? '按 C 切换跟随、侧翼、高空或巡航镜头。按 P 拍照。' : '拖动或按方向键飞行。让左下角的圆环套住白色箭头，瞄准信封。'}</p>
   <nav><button data-fly="resume" class="accent">继续飞行</button>
   <button data-fly="again">重新开始</button><button data-fly="menu">选择航线</button>
   <button data-fly="return">回到骑行</button></nav>
  </div>`,
    )
  }
  function summary() {
    const f = simulation.state
    const record = !f.guided && !f.replay && trip.logFlight(chosen, f.score, simulation.recording())
    const next = (chosen + 1) % routes.length
    hud.show(
      tourNumber === 24 ? '环岛观光完成' : f.replay ? '回放结束' : f.guided ? '观光结束' : '飞行完成',
      `
  <div class="airMenu">
    <div class="airIntro">
     <img src="${banners[routes[chosen].region]}" alt="">
     <div><small>${routes[chosen].name}　·　${time(f.t)}</small><b>${f.guided ? '顺利降落' : f.score + ' 分　' + awards[rank(f.score)]}</b>
       <span>${f.guided ? '可以尝试亲自操控' : stars(rank(f.score)) + '　' + (record ? '个人新纪录' : '最佳 ' + trip.records[chosen])}</span>
     </div>
    </div>
    <p>${tourNumber === 24 ? '24 站全部抵达，飞越 576 道邮环。' : f.guided ? '已完成本次观光飞行。' : `穿过 ${f.hits} / 24 环　·　命中中心 ${f.perfect} 次　·　最长连击 ${f.bestStreak}`}</p>
    <div class="gateReport">${f.results.map((r, i) => `<span class="${r.perfect ? 'star' : r.hit ? 'hit' : 'miss'}" title="第 ${i + 1} 环">${r.perfect ? '★' : r.hit ? '✓' : '–'}</span>`).join('')}</div>
    <nav><button class="accent" data-fly="next">下一站 · ${routes[next].name}</button><button data-fly="start">${f.guided || f.replay ? '亲自操控' : '再试一次'}</button>
    ${replayButton()}
    <button data-fly="menu">选择航线</button><button data-fly="return">回到骑行</button></nav>
  </div>`,
    )
  }
  function leaveForMenu() {
    const i = chosen
    back()
    menu(i)
  }
  content.addEventListener('click', (e) => {
    const b = e.target.closest('[data-fly]')
    if (!b) return
    const guided = simulation?.state.guided
    switch (b.dataset.fly) {
      case 'region':
        menu(+b.dataset.to * 3)
        break
      case 'select':
        menu(+b.dataset.to)
        break
      case 'start':
        start(false)
        break
      case 'tour':
        start(true)
        break
      case 'replay':
        start(false, 0, true)
        break
      case 'log':
        showFlightLog()
        break
      case 'export':
        printScores()
        break
      case 'choose':
        menu(chosen)
        break
      case 'grand':
        start(true, 1)
        break
      case 'again':
        start(guided, tourNumber, simulation.state.replay, playingTape)
        break
      case 'next':
        chosen = (chosen + 1) % routes.length
        start(guided)
        break
      case 'return':
        back()
        break
      case 'menu':
        leaveForMenu()
        break
      case 'resume':
        dialog.close()
        break
    }
  })
  function note(msg, duration = 1.35) {
    status = msg
    noticeT = simulation.state.t + duration
  }
  function view() {
    if (!simulation.state.guided && !simulation.state.replay) return
    shot = (shot + 1) % 4
    if (!held) note(perspectives[shot] + '镜头')
  }
  function photo() {
    if (!flightState) return
    const { mountPrint, print, clean } = photograph(renderer, scene, camera, flightState)
    const name = flightState.route.name
    releaseControls()
    hud.show(
      '飞行快照',
      `<img class="snapshot" src="${print}" alt="飞行纪念照"><a href="${print}" download="Pelican-${name}-飞邮.jpg">保存飞行明信片 ↓</a>　 <a href="${clean}" download="Pelican-${name}-飞行.jpg">原图 ↓</a>`,
    )
    mountPrint(dialog)
  }
  function toggleSound() {
    const enabled = sound.toggle()
    $('#airSound').innerHTML = svg(enabled ? icons.sound : icons.mute)
    $('#sound').innerHTML = svg(enabled ? icons.sound : icons.mute)
    note(enabled ? '环境音开启' : '环境音关闭')
  }
  $('#airPause').onclick = pause
  $('#airExit').onclick = back
  $('#airPhoto').onclick = photo
  $('#airView').onclick = view
  $('#airSound').onclick = toggleSound
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const key = e.key.toLowerCase()
    if (!simulation) {
      if (key === 'g' && !e.repeat && !dialog.open) menu()
      return
    }
    if (dialog.open) {
      if (key === ' ' && !e.repeat && !finished) {
        e.preventDefault()
        dialog.close()
      }
      return
    }
    if (e.target.closest?.('button') && e.key === 'Enter') return
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'a', 'd', 'w', 's'].includes(key)) {
      if (simulation.state.replay || simulation.state.guided) return
      e.preventDefault()
      input.add(key)
      return
    }
    if (e.repeat) return
    const action = {
      ' ': pause,
      escape: pause,
      g: pause,
      c: view,
      p: photo,
      m: toggleSound,
      f: () => $('#full').click(),
      l: () => $('#light').click(),
      h: () => document.body.classList.toggle('airClean'),
      b: () => {
        sound.bell()
        nod = 1
      },
    }[key]
    if (action) {
      e.preventDefault()
      action()
    }
  })
  document.addEventListener('keyup', (e) => input.delete(e.key.toLowerCase()))
  window.addEventListener('blur', releaseControls)
  document.addEventListener('visibilitychange', releaseControls)
  layer.onpointerdown = (e) => {
    if (
      !simulation ||
      simulation.state.guided ||
      simulation.state.replay ||
      e.target.closest('button') ||
      pointer
    )
      return
    const pad = $('#stick').getBoundingClientRect()
    const onStick = e.target.closest('#stick')
    pointer = {
      id: e.pointerId,
      x: onStick ? pad.x + pad.width / 2 : e.clientX,
      y: onStick ? pad.y + pad.height / 2 : e.clientY,
    }
    layer.setPointerCapture(e.pointerId)
    layer.onpointermove(e)
  }
  layer.onpointermove = (e) => {
    if (pointer?.id !== e.pointerId) return
    const r = Math.max(32, Math.min(62, innerWidth * 0.092))
    z = clamp((e.clientX - pointer.x) / r, -1, 1)
    y = clamp((pointer.y - e.clientY) / r, -1, 1)
    moveKnob(z, y)
  }
  layer.onpointercancel =
    layer.onpointerup =
    layer.onlostpointercapture =
      (e) => {
        if (pointer?.id === e.pointerId) releaseControls()
      }
  let readoutKey = null
  const pressed = (a, b) => Number(input.has(a) || input.has(b))
  const axes = () => ({
    z: z + pressed('arrowright', 'd') - pressed('arrowleft', 'a'),
    y: y + pressed('arrowup', 'w') - pressed('arrowdown', 's'),
  })
  function readout(f) {
    const c = f.path,
      next = c.gates[f.index]
    const meter = $('#flightAim')
    const manual = !f.guided && !f.replay
    if (f.replay && !held) scrub.value = f.t
    const key = [c.i, Math.floor(f.t), f.index, f.streak, f.score, f.guided, f.replay].join('.')
    if (key !== readoutKey) {
      readoutKey = key
      $('#airTime').textContent =
        (tourNumber ? num(tourNumber) + '/24' : manual ? '飞邮' : f.replay ? '回放' : '观光') +
        ' · ' +
        time(f.t) +
        ' / ' +
        time(c.duration)
      $('#points').textContent = f.score + ' 分'
      $('#gateCount').innerHTML =
        svg(target) +
        '<b>' +
        num(f.hits) +
        ' / ' +
        gateCount +
        '</b>' +
        (f.streak > 1 && manual ? '<span>连击 ×' + f.streak + '</span>' : '')
    }
    const hint = $('#flightHint')
    hint.textContent =
      f.t < 3.2
        ? '准备起飞'
        : f.t < 6.5
          ? '展开双翼'
          : f.t > c.last
            ? '准备降落'
            : manual
              ? '方向键或拖动 · 瞄准信封'
              : '观光飞行 · C 切换镜头'
    hint.hidden = f.replay || (f.t > 11.4 && f.t < c.last) || f.t > c.land + 0.5
    const feedback = $('#flightFeedback')
    feedback.hidden = !status || f.t > noticeT
    if (!feedback.hidden) feedback.textContent = status
    meter.hidden = !next || !manual || f.t < 4.28
    if (!meter.hidden) {
      const here = gateAt(next, f.t)
      const dx = here.z - f.z,
        dy = here.y - f.y
      const k = Math.min(5, 39 / Math.max(1, Math.hypot(dx, dy)))
      const ring = $('#aimRing')
      ring.style.left = 50 + k * dx + '%'
      ring.style.top = 50 - k * dy + '%'
      ring.classList.toggle('ready', Math.hypot(dx, dy) <= c.radius * 0.46)
      $('#range').textContent = Math.round((next.at - f.t) * c.speed) + ' m'
    }
  }
  function draw(dt, invalidated) {
    const frozen = hud.open || finished || held
    if (frozen && !invalidated && !first) {
      sound.tick(0, false, false)
      return
    }
    const was = simulation.state.index
    const f = simulation.advance(frozen || first ? 0 : dt * rate, axes())
    first = false
    const s = segment(f.path, f.t)
    s.altitude = f.y
    s.lateral = f.z
    s.run = f
    flightState = s
    nod = Math.max(0, nod - (frozen ? 0 : dt * rate * 1.8))
    if (f.index > was) {
      const hit = f.results.at(-1)
      if (hit.hit) {
        sound.gate(hit.perfect)
        nod = 0.79
      }
      marks.children[was].className = outcome(hit)
      if (!f.guided) note(hit.perfect ? '精准 +100' : hit.hit ? '穿环 +70' : '错过一环', 0.93)
    }
    if (!f.guided && !f.replay) moveKnob(clamp(axes().z, -1, 1), clamp(axes().y, -1, 1))
    if (f.replay) {
      const gate = f.results.at(-1)
      nod = gate?.hit ? Math.max(0, 0.79 - (f.t - gate.at) * 1.8) : 0
    }
    pose(s, f.t, -s.d * 0.625 - 0.9, trip.outfit, Math.sin(nod * Math.PI), f)
    trackingCamera(camera, f, shot)
    landscape(s, f.t, options.light)
    readout(f)
    sound.tick(f.t, !frozen, ![2, 3, 5].includes(s.route.region), f.spread,s.route.region)
    const fadeIn = tourNumber > 1 ? Math.max(0, 1 - f.t / 0.58) : 0
    const fadeOut = tourNumber && tourNumber < 24 ? Math.max(0, 1 - (f.path.duration - f.t) / 0.58) : 0
    veil.style.opacity = Math.max(fadeIn, fadeOut)
    renderer.render(scene, camera)
    if (f.done && !finished) {
      if (tourNumber > 0 && tourNumber < routes.length) {
        chosen = (chosen + 1) % routes.length
        start(true, tourNumber + 1)
        return
      }
      finished = true
      summary()
    }
  }
  return {
    draw,
    get active() {
      return !!simulation
    },
  }
}
