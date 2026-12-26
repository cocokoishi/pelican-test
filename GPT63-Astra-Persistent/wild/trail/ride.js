import { clamp, easeIn, smooth } from '../lib/space.js'
import { addresses, perRoute, routes, routeAt, SPEED, total } from './atlas.js'

export const callRange = 17
export const goldMin = 3,
  goldMax = 8
export const sealTime = 1.481,
  mailTime = 2.846
export const metersLeft = (s) => (s.job ? Math.max(0, s.job.at - s.d) : Math.max(0, total - s.d))
export const inRange = (s) =>
  !!s.job && (s.phase === 'waiting' || (s.phase === 'riding' && metersLeft(s) <= callRange))
export const expressWindow = (s) =>
  s.phase === 'riding' && s.job && metersLeft(s) >= goldMin && metersLeft(s) <= goldMax
export function nearPost(s) {
  if (!s.job) return 0
  if (s.phase === 'waiting' || s.phase === 'mail') return 1
  if (s.phase !== 'riding') return 0
  return smooth(21, 3, metersLeft(s))
}
export function postCamera(s) {
  if (s.phase === 'mail' || s.phase === 'waiting') return 1
  if (s.phase !== 'riding') return 0
  return Math.max(nearPost(s), 1 - smooth(0.206, 1.984, s.departure))
}
function approach(value, to, step) {
  return value < to ? Math.min(value + step, to) : Math.max(value - step, to)
}
export function ride(book, notify = () => {}) {
  const entry = book.resume()
  const state = {
    phase: 'opening',
    d: entry,
    clock: 0,
    v: 0,
    lane: 0,
    lateral: 0,
    lean: 0,
    steer: 0,
    braking: 0,
    effort: 0,
    manualPace: 0,
    job: null,
    last: null,
    queued: false,
    timed: false,
    mail: 0,
    sealed: false,
    auto: book.preferences.auto,
    repeat: book.complete,
    waiting: 0,
    departure: 99,
    arrival: 0,
    bell: -99,
    paused: false,
    odometer: 0,
    route: routeAt(entry),
    opening: 0,
  }
  const s = state
  const emit = (type, extra = {}) => notify(type, s, extra)
  function activeJob() {
    const from = routeAt(s.d).i * perRoute
    for (let i = from; i < addresses.length; i++) {
      const job = addresses[i]
      if (job.at >= s.d - 0.0001 && (s.repeat || !book.sent.has(i))) return job
    }
    return null
  }
  s.job = activeJob()
  const leadIn = book.hasProgress ? 0 : 10.14
  function select(d, repeat) {
    Object.assign(s, {
      phase: 'riding',
      d,
      route: routeAt(d),
      v: 0,
      lane: 0,
      lateral: 0,
      lean: 0,
      steer: 0,
      braking: 0,
      effort: 0,
      manualPace: 0,
      last: null,
      queued: false,
      timed: false,
      repeat,
      mail: 0,
      sealed: false,
      waiting: 0,
      departure: 99,
      arrival: 0,
      paused: false,
    })
    s.job = activeJob()
    if (s.job && metersLeft(s) < 0.001) atStop()
    if (!s.repeat) book.checkpoint(s.d, true)
    emit('chapter')
  }
  function start(automatic = book.preferences.auto) {
    if (s.phase !== 'opening' && s.phase !== 'arrived') return false
    if (s.phase === 'arrived') {
      if (!book.complete) {
        const next = book.next(0)
        select(book.startAt(next.route), false)
      } else select(0, true)
    }
    s.phase = 'riding'
    s.auto = !!automatic
    s.paused = false
    s.v = Math.max(0.491, s.v)
    s.queued = false
    s.timed = false
    s.departure = 99
    if (!s.repeat) book.checkpoint(s.d, true)
    emit('start')
    if (s.job && metersLeft(s) < 0.001) atStop()
    return true
  }
  function go(i, { restart = false } = {}) {
    if (!Number.isInteger(i) || i < 0 || i >= routes.length) return false
    const repeat = restart || book.stampCount(i) === perRoute
    if (!s.repeat && s.phase !== 'opening') book.checkpoint(s.d, true)
    select(book.startAt(i, repeat), repeat)
    return true
  }
  function restore() {
    select(book.resume(), book.complete)
  }
  function toggleAuto(value = !s.auto) {
    s.auto = !!value
    book.setPreference('auto', s.auto)
    if (s.auto && s.phase === 'waiting') send()
    emit('automation')
  }
  function send() {
    if (!s.job || s.phase !== 'waiting') return
    s.mail = 0
    s.phase = 'mail'
    s.sealed = false
    s.queued = false
    s.v = 0
    s.manualPace = 0
    emit('send', { job: s.job })
  }
  function atStop() {
    s.d = s.job.at
    s.phase = 'waiting'
    s.v = 0
    s.waiting = 0
    if (!s.repeat) book.checkpoint(s.d, true)
    if (s.queued || s.auto) send()
    else emit('wait', { job: s.job })
  }
  function action() {
    if (s.phase === 'opening' || s.phase === 'arrived') return start()
    if (s.paused) {
      pause(false)
      return true
    }
    if (s.phase === 'waiting') {
      send()
      return true
    }
    if (s.queued || s.phase === 'mail') return false
    if (!inRange(s)) {
      emit('early')
      return false
    }
    s.queued = true
    s.timed = !!expressWindow(s)
    emit('queue', { job: s.job, timed: s.timed })
    return true
  }
  function bell() {
    if (s.clock - s.bell < 0.21) return
    s.bell = s.clock
    emit('bell')
  }
  function pause(value = !s.paused) {
    if (s.phase === 'opening' || s.phase === 'arrived') return
    s.paused = !!value
    if (value && !s.repeat) book.checkpoint(s.d, true)
    emit('pause')
  }
  function deliver() {
    if (s.sealed) return
    s.sealed = true
    const first = book.deliver(s.job, s.timed)
    emit('delivered', { job: s.job, first, timed: s.timed })
  }
  function depart() {
    const last = s.job
    s.phase = 'riding'
    s.departure = 0
    s.last = last
    s.job = book.next(last.id + 1, s.repeat)
    s.queued = false
    s.timed = false
    s.sealed = false
    s.mail = 0
    s.v = 0.06
    emit('depart', { job: last })
  }
  function move(dt, control) {
    const remaining = metersLeft(s)
    const ready = s.queued || remaining < 0.026
    const boosting = control.fast || s.manualPace > 0
    const hold = control.brake || s.manualPace < 0
    const setpoint = hold && !ready ? 0 : boosting ? 11.62 : SPEED
    const cap = Math.sqrt(2 * 2.599 * remaining)
    const v0 = s.v
    const intent = Math.min(setpoint, cap)
    const method = intent > v0 ? 3.21 : hold && !ready ? 5.62 : 3.031
    s.v = Math.min(cap, approach(v0, intent, method * dt))
    const step = Math.min(remaining, (s.v + v0) * 0.5 * dt)
    s.d += step
    s.odometer += step
    const arrived = remaining - step <= 0.002
    s.braking = easeIn(s.braking, (cap < setpoint || hold) && s.v > 0.119 ? 1 : 0, 7.4, dt)
    s.effort = easeIn(s.effort, clamp(s.v * 0.204) * (boosting ? 1.18 : 1), 8, dt)
    const target = s.queued
      ? 0
      : clamp(control.side || 0, -1, 1) * 0.678 * smooth(1, 3.77, s.v) * smooth(1.5, 21, remaining)
    const dv = (target - s.lane) * 11.42 - 5.12 * s.lateral
    s.lateral += dv * dt
    s.lane = clamp(s.lane + s.lateral * dt, -0.79, 0.79)
    s.lean = easeIn(s.lean, clamp(dv * 0.0142, -0.102, 0.102), 8, dt)
    s.steer = easeIn(s.steer, clamp(-s.lateral * 0.137, -0.143, 0.143), 7.3, dt)
    s.departure += dt
    if (!s.repeat) book.checkpoint(s.d)
    const route = routeAt(s.d)
    if (route !== s.route) {
      s.route = route
      emit('chapter')
    }
    if (arrived) {
      if (s.job) {
        atStop()
        return
      }
      s.v = 0
      s.d = total
      s.phase = 'arrived'
      s.arrival = 0
      if (!s.repeat) book.checkpoint(s.d, true)
      emit('arrived')
    }
  }
  function tick(dt, control) {
    s.clock += dt
    if (s.phase === 'opening') {
      // The courier rolls the last few metres into the departure area.
      // We do not claim any postage or save this motion before consent.
      s.opening += dt
      const f = clamp(s.opening / 10.34)
      s.d = entry + leadIn * f * (2 - f)
      s.v = ((2 * leadIn) / 10.34) * (1 - f)
      s.effort = clamp(s.v * 0.617)
      return
    }
    if (s.phase === 'riding') {
      move(dt, control)
      return
    }
    s.effort = easeIn(s.effort, 0, 8, dt)
    s.braking = easeIn(s.braking, 0, 2.34, dt)
    s.lean = easeIn(s.lean, 0, 8, dt)
    s.steer = easeIn(s.steer, 0, 8, dt)
    if (s.phase === 'waiting') {
      s.waiting += dt
      return
    }
    if (s.phase === 'mail') {
      s.mail += dt
      if (s.mail >= sealTime) deliver()
      if (s.mail >= mailTime) depart()
      return
    }
    if (s.phase === 'arrived') s.arrival += dt
  }
  function update(dt, control = {}) {
    if (!(dt > 0) || !Number.isFinite(dt) || s.paused) return s
    // Advance short intervals even on a long animation frame. The last
    // few centimetres cannot carry a wheel past a pending address.
    const n = Math.ceil(dt * 60)
    for (let j = 0; j < n; j++) {
      if (s.paused) break
      tick(dt / n, control)
    }
    return s
  }
  function persist() {
    if (s.phase !== 'opening' && !s.repeat) book.checkpoint(s.d, true)
  }
  function pace(k) {
    s.manualPace = clamp(k, -1, 1)
  }
  return { state: s, update, action, start, go, restore, toggleAuto, pause, pace, bell, persist }
}
