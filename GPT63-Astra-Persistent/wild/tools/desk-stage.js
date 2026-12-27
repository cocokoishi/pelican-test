// Exercise the exact shipping controller and timing code on a fixed clock.
// The separate field test uses full real WebGL draws from the same poses.
import { client } from '../ui/client.js'
import { chase } from '../film/chase.js'
import { locationAt, splits } from '../race/course.js'
import { saveKey } from '../race/archive.js'
const app = client(),
  rig = chase()
const s = app.game.state
const stage = {
  rig,
  metrics: { w: window.innerWidth, h: window.innerHeight, percent: 100 },
  resolution(percent) {
    this.metrics.percent = percent
  },
  fit(w, h, dpr) {
    this.metrics.w = Math.round(w * dpr)
    this.metrics.h = Math.round(h * dpr)
  },
  draw(s) {
    return { config: locationAt(s.d) }
  },
  capture() {
    return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
  },
}
function info() {
  return {
    time: s.clock,
    rank: s.rank,
    speed: s.v,
    energy: s.energy,
    d: s.d,
    spin: !!s.spin,
    tricks: s.tricks,
    score: s.score,
    stored: !!localStorage.getItem(saveKey),
    percent: stage.metrics.percent,
    graphics: app.presentation.control.settings,
    fps: app.presentation.control.stats.fps,
    lane: s.lane,
    air: s.air,
    flight: s.flight,
    pause: s.pause,
    leg: s.route.i,
    split: s.split,
    counted: s.cup.count,
    standing: s.cup.rider.place,
    wins: s.cup.rider.wins,
    boost: s.charged,
    lens: rig.current,
    muted: app.book.data.muted,
    music: app.book.data.music,
    phase: s.phase,
    mode: document.body.dataset.mode,
  }
}
function tick(dt = 0) {
  app.update(dt)
  return info()
}
function start() {
  app.ready(stage)
  return tick()
}
function layout() {
  const find = (id) => document.getElementById(id)
  const on = (el) =>
    !!el && el.getClientRects().length && !el.hidden && getComputedStyle(el).visibility !== 'hidden'
  const warnings = []
  function collide(a, b) {
    const x = find(a),
      y = find(b)
    if (!on(x) || !on(y)) return
    const r = x.getBoundingClientRect(),
      t = y.getBoundingClientRect()
    const w = Math.min(r.right, t.right) - Math.max(r.left, t.left)
    const h = Math.min(r.bottom, t.bottom) - Math.max(r.top, t.top)
    if (w > 2 && h > 2) warnings.push(a + ' intersects ' + b + ' ' + Math.round(w) + '×' + Math.round(h))
  }
  for (const id of [
    'board',
    'actions',
    'load',
    'rpm',
    'pad',
    'target',
    'jump',
    'turbo',
    'steering',
    'views',
    'aero',
    'split',
    'reward',
    'stop',
    'ribbon',
    'graphicsButton',
    'renderPanel',
    'fpsMeter',
  ]) {
    const element = find(id)
    if (!on(element)) continue
    const rect = element.getBoundingClientRect()
    if (rect.x < -0.6 || rect.y < -0.6 || rect.right > innerWidth + 0.6 || rect.bottom > innerHeight + 0.6)
      warnings.push(id + ' cut off')
    if (element.scrollWidth > element.clientWidth + 3 && id !== 'load')
      warnings.push(id + ' overflows ' + element.scrollWidth + '/' + element.clientWidth)
  }
  collide('board', 'actions')
  collide('reward', 'split')
  collide('aero', 'split')
  collide('aero', 'reward')
  for (const a of ['actions', 'board']) for (const b of ['split', 'reward', 'aero']) collide(a, b)
  for (const a of ['rpm', 'views']) for (const b of ['pad', 'target']) collide(a, b)
  collide('steering', 'turbo')
  collide('jump', 'turbo')
  collide('load', 'pad')
  const graphic = find('renderPanel')
  if (on(graphic)) {
    if (graphic.scrollWidth > graphic.clientWidth + 2) warnings.push('Graphics panel horizontal scroll')
    for (const id of [
      'graphicsStats',
      'renderTitle',
      'goalRow',
      'floorRow',
      'scaleMin',
      'scaleMax',
      'displayResume',
    ]) {
      const node = find(id)
      if (!on(node)) continue
      if (node.scrollWidth > node.clientWidth + 2) warnings.push(id + ' extends beyond the panel')
    }
    for (const id of ['displayPixels', 'rasterPixels', 'scaleMaxValue', 'scaleMinValue']) {
      const node = find(id)
      if (on(node) && node.scrollWidth > node.clientWidth + 2) warnings.push('Value clipped ' + id)
    }
    collide('displayPixels', 'rasterPixels')
    collide('scaleMaxValue', 'scaleMax')
    collide('scaleMinValue', 'scaleMin')
  }
  for (const id of ['actions', 'split', 'target', 'aero', 'reward', 'pad']) collide('fpsMeter', id)
  const sheet = find('sheet')
  if (on(sheet)) {
    const bar = find('league')
    const wide = innerWidth >= 1061
    if (sheet.scrollWidth > sheet.clientWidth + 1) warnings.push('Scoreboard horizontal scroll')
    if (bar.scrollWidth > bar.clientWidth + 1) warnings.push('League horizontal scroll')
    if (!wide && on(find('guide'))) warnings.push('Instructions should fold away')
    if (wide) {
      const rect = sheet.getBoundingClientRect()
      if (rect.right > innerWidth + 0.5 || rect.top < -0.5 || rect.bottom > innerHeight + 0.5)
        warnings.push('Sheet clipping')
      collide('sheet', 'guide')
    }
  }
  return warnings
}
document.getElementById('print').style.opacity = '1'
app.ui.progress(0.712, '组装 072 号赛车')
function runIn() {
  const data = app.book.data
  data.checkpoint = splits - 1
  data.results = Array.from({ length: splits - 1 }, (_, index) => {
    const id = [0, 1, 0, 3, 2, 0, 1, 0][index % 8]
    return { winner: id, rank: id === 0 ? 1 : 3, seconds: 45.024 + (index % 9), points: 78231, gap: 0.123 }
  })
  data.medals = data.results.filter((x) => x.winner === 0).length
  data.score = data.checkpoint * 78231
  data.peak = 972
  data.fastest = 17729.9271
  app.game.restart()
  return tick(95)
}
window.testRace = { app, info, tick, start, layout, runIn }
