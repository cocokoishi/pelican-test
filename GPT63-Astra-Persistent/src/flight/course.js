import { controls } from './recording.js'
// Course coordinates are in world units. x is downrange, z is right, y is height
// above the road. Each symbol gives the horizontal/vertical offset of a gate.
import { routes, moment, LEG } from '../routes.js'

const layouts = [
  // Coast: gentle rising turns, sailboat tacks, whale dives.
  '5 5 6 5 4 5 8 5 2 5 6 9 8 7 4 1 2 3 6 5 4 5 8 5',
  '5 4 6 4 5 6 8 4 2 6 8 4 5 7 5 3 6 8 4 2 6 5 4 5',
  '5 8 5 2 5 8 5 2 1 4 7 8 9 6 3 2 1 4 7 5 3 2 5 8',
  // Islands: groves, domes, aqueducts.
  '5 4 7 8 9 6 3 2 1 4 5 8 6 2 4 8 9 6 3 2 1 4 5 5',
  '5 4 7 4 5 6 9 6 5 4 7 4 5 6 3 6 5 4 1 4 5 8 6 5',
  '5 2 4 8 6 2 4 8 6 2 4 8 6 3 5 7 4 1 5 9 6 3 2 5',
  // Fields: meadow, mill blades, rising balloons.
  '5 2 1 4 7 5 3 6 9 8 4 1 2 6 9 5 1 4 7 8 9 6 3 5',
  '5 8 9 6 3 2 1 4 7 8 5 2 3 6 9 8 7 4 1 2 5 6 9 5',
  '5 2 5 8 9 6 3 2 5 8 7 4 1 2 5 8 9 6 5 4 7 8 6 5',
  // Desert: spines, arches, the express.
  '5 4 1 4 7 4 5 6 9 6 3 6 5 4 7 4 1 4 5 6 3 6 9 5',
  '5 4 7 8 9 5 1 2 3 6 9 8 4 1 5 9 6 3 2 1 4 7 8 5',
  '5 6 6 5 4 4 7 8 9 6 3 2 1 4 7 8 9 5 4 2 6 8 4 5',
  // Autumn: switching banks, campsite, falls.
  '5 8 7 4 5 2 3 6 5 8 7 4 5 2 3 6 9 8 7 4 1 2 6 5',
  '5 4 8 6 2 5 7 8 9 5 1 2 3 6 8 4 2 6 8 4 1 2 3 5',
  '5 8 7 4 1 2 5 9 6 3 2 4 7 8 9 5 1 4 7 8 6 3 2 5',
  // Cloud islands: blossoms, tea terraces, orbits.
  '5 9 6 5 4 1 2 5 8 7 4 5 6 3 2 5 9 8 7 4 5 6 3 5',
  '5 2 1 4 5 6 9 8 7 4 5 6 3 2 1 4 5 8 9 6 3 2 4 5',
  '5 7 8 9 6 3 2 1 4 5 9 6 3 2 1 4 7 8 9 5 1 4 7 5',
  // Ice: climbing pines, ice floes, aurora.
  '5 4 7 5 3 6 9 5 1 4 7 5 6 3 2 5 8 7 4 1 5 9 6 5',
  '5 2 6 8 4 2 5 9 6 3 5 7 4 1 2 6 8 4 2 5 9 8 4 5',
  '5 8 4 1 5 9 6 2 4 8 6 3 5 7 4 2 6 8 4 1 5 9 8 5',
  // Home: crescent, lantern slalom, return.
  '5 9 8 7 4 1 2 3 5 7 8 9 6 3 2 1 4 7 5 6 8 4 2 5',
  '5 7 4 1 5 9 6 3 5 7 4 1 2 6 9 5 4 2 6 8 4 1 5 9',
  '5 8 4 2 6 8 7 5 3 2 1 4 7 8 9 6 3 2 4 8 6 2 5 5',
]
export const gateCount = 24
export const MAX_SCORE = 2400
export const dock = 2.36
export const clamp = (n, a, b) => Math.max(a, Math.min(b, n))
export const blend = (a, b, k) => a + (b - a) * k
export function ease(a, b, v) {
  const k = clamp((v - a) / (b - a), 0, 1)
  return k * k * (3 - 2 * k)
}
export function course(i) {
  const region = routes[i].region
  const level = region / 7
  const speed = 10.5 + 2.5 * level
  const interval = 3.34 - 0.79 * level
  const radius = 3.4 - 0.75 * level
  const gates = layouts[i].split(' ').map((digit, n) => {
    const q = Number(digit) - 1
    const at = 9.5 + interval * n + Math.sin(n * 1.8) * level * 0.15
    const lateral = ((q % 3) - 1) * (4 + level * 2.25)
    const rise = (Math.floor(q / 3) - 1) * (2.85 + level * 1.35)
    return {
      at,
      index: n,
      z: lateral,
      y: 9 + rise,
      drift: n >= 3 && n < 23 && region >= 2 ? 0.48 + level * 0.68 : 0,
    }
  })
  const last = gates.at(-1).at
  return { i, gates, speed, radius, interval, last, land: last + 6.7, duration: last + 10.5 }
}
export const rank = (score) => (score >= 2100 ? 3 : score >= 1500 ? 2 : score >= 900 ? 1 : 0)
export function gateAt(g, t) {
  const a = (t - g.at) * 1.47 + g.index * 1.1
  return { y: g.y + g.drift * Math.cos(a), z: g.z + g.drift * Math.sin(a) }
}
export function segment(c, t) {
  const dist = t * c.speed
  const ratio = t / c.duration
  const s = moment(c.i * LEG + Math.min(LEG - 0.001, dist))
  return {
    ...s,
    d: dist,
    local: dist,
    ratio,
    preview: true,
    flight: true,
    velocity: c.speed,
    flightTime: t,
    duration: c.duration,
    land: c.land,
  }
}
function line(c, t) {
  const end = c.gates.findIndex((g) => g.at >= t)
  if (end <= 0) return gateAt(c.gates[end === 0 ? 0 : gateCount - 1], t)
  const a = c.gates[end - 1],
    b = c.gates[end]
  const k = ease(a.at, b.at, t),
    p = gateAt(a, t),
    q = gateAt(b, t)
  return { y: blend(p.y, q.y, k), z: blend(p.z, q.z, k) }
}
export function pilot(i, guided = false, recording = null) {
  const path = course(i)
  const source = guided ? null : controls(path.duration, recording)
  const state = {
    path,
    guided,
    replay: !!recording,
    t: 0,
    alt: 9,
    side: 0,
    y: 0,
    z: 0,
    vz: 0,
    vy: 0,
    roll: 0,
    pitch: 0,
    yaw: 0,
    spread: 0,
    score: 0,
    hits: 0,
    perfect: 0,
    streak: 0,
    bestStreak: 0,
    index: 0,
    results: [],
    done: false,
  }
  function tick(dt, axes) {
    const t = state.t + dt
    const incoming = path.gates[state.index]
    const released = t > 5.9 && t < path.last + 0.05
    if (guided) {
      const p = line(path, t)
      state.alt = p.y
      state.side = p.z
    } else if (released) {
      // The damped velocity is integrated in short steps even on slow displays.
      const k = 1 - Math.exp(-dt * 7.9)
      state.vz = blend(state.vz, clamp(axes.z || 0, -1, 1) * 7.4, k)
      state.vy = blend(state.vy, clamp(axes.y || 0, -1, 1) * 6.3, k)
      state.alt = clamp(state.alt + dt * state.vy, 3.4, 14.7)
      state.side = clamp(state.side + dt * state.vz, -8.6, 8.6)
    }
    const lift = ease(3.2, 6.62, t) * (1 - ease(path.last + 0.34, path.land, t))
    const wings = ease(2.32, 3.48, t) * (1 - ease(path.land - 0.32, path.land + 1.03, t))
    const y = lift * (state.alt + 0.106 * Math.sin(t * 3.49))
    const z = ease(4, 6.5, t) * (1 - ease(path.last + 0.15, path.land - 1, t)) * state.side
    const dy = (y - state.y) / dt,
      dz = (z - state.z) / dt
    const k = 1 - Math.exp(-dt * 5)
    state.roll = blend(state.roll, clamp(0.063 * dz, -0.39, 0.39), k)
    state.pitch = blend(state.pitch, clamp(0.046 * dy, -0.265, 0.265), k)
    state.yaw = blend(state.yaw, clamp(-0.041 * dz, -0.28, 0.28), k)
    state.spread = wings
    if (incoming && t + 1e-10 >= incoming.at) {
      const f = clamp((incoming.at - state.t) / dt, 0, 1)
      const pos = gateAt(incoming, incoming.at)
      const miss = Math.hypot(pos.y - blend(state.y, y, f), pos.z - blend(state.z, z, f))
      const hit = miss <= path.radius
      const perfect = miss <= path.radius * 0.46
      const pts = guided ? 0 : perfect ? 100 : hit ? 70 : 0
      state.results.push({ hit, perfect, pts, at: incoming.at, miss })
      state.index++
      if (hit) {
        state.hits++
        state.streak++
      } else state.streak = 0
      if (perfect) state.perfect++
      state.bestStreak = Math.max(state.streak, state.bestStreak)
      state.score += pts
    }
    state.t = t
    state.y = y
    state.z = z
  }
  function advance(dt, axes = {}) {
    if (source) source.step(dt, axes, tick)
    let left = source ? 0 : Math.min(dt, path.duration - state.t)
    while (left > 1e-10) {
      const h = Math.min(left, 1 / 120)
      tick(h, axes)
      left -= h
    }
    if (state.t >= path.duration - 1e-9) {
      state.done = true
      state.t = path.duration
    }
    return state
  }
  return { state, advance, recording: () => source?.export() ?? null }
}
