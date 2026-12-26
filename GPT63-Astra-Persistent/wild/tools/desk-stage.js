// Exercise the exact shipping controller and timing code on a fixed clock.
// The separate field test uses full real WebGL draws from the same poses.
import { client } from '../ui/client.js'
import { chase } from '../film/chase.js'
import { locationAt } from '../race/course.js'
import { saveKey } from '../race/archive.js'
const app = client(),
  rig = chase()
const s = app.game.state
const stage = {
  rig,
  fit() {},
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
    lane: s.lane,
    air: s.air,
    flight: s.flight,
    pause: s.pause,
    leg: s.route.i,
    split: s.split,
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
  const on = (el) => !!el && el.getClientRects().length && !el.hidden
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
  return warnings
}
document.getElementById('print').style.opacity = '1'
app.ui.progress(0.712, '组装 072 号赛车')
window.testRace = { app, info, tick, start, layout }
