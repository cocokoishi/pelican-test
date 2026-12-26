import { clamp, smooth } from '../lib/space.js'
import { curvature } from '../coast/track.js'
import { splits, splitAt, splitLength, total } from './course.js'
import { sprint } from './lines.js'

// Find real peaks of the road curvature. The approach, timing window,
// painted shoulder and riding advice all use the same survey station.
const surveyed = new Map()
export const innerMark = 3.071,
  brim = 4.121
export const entry = 24,
  exit = 19
export function sweep(sector) {
  if (sector < 0 || sector >= splits) return []
  if (surveyed.has(sector)) return surveyed.get(sector)
  const base = sector * splitLength
  const list = []
  const items = [...sprint(sector - 1), ...sprint(sector), ...sprint(sector + 1)]
  let a = Math.abs(curvature(base - 2)),
    b = Math.abs(curvature(base))
  for (let k = 0; k < splitLength; k += 2) {
    const at = base + k
    const c = Math.abs(curvature(at + 2))
    if (b >= 0.004821 && b > a && b >= c && at > 235 && at < total - 94 && k > 76 && k < splitLength - 106) {
      const side = Math.sign(curvature(at))
      const safe = !items.some((m) => {
        const dx = m.at - at
        if (m.type === 'ramp') return dx > -174 && dx < 38
        if (m.type === 'hurdle') return dx > -44 && dx < 58 && m.z * side > 0.351
        return false
      })
      if (safe && Math.min(side * curvature(at - 19), side * curvature(at + 17)) > 0.003278) {
        const turn = { at, side, power: b, start: at - entry, finish: at + exit }
        const prior = list.at(-1)
        if (prior && at - prior.at < 117) {
          if (prior.power < b) list[list.length - 1] = turn
        } else list.push(turn)
      }
    }
    a = b
    b = c
  }
  surveyed.set(sector, list)
  return list
}
export function approaching(d) {
  if (d < 0 || d > total) return null
  for (const bend of sweep(splitAt(d))) {
    if (bend.finish + 2 < d) continue
    return bend.at - d <= 76 ? bend : null
  }
  return null
}
export function curvePaint(d) {
  const bend = approaching(d)
  if (!bend) return 0
  const enter = smooth(bend.start - 4.17, bend.start + 2.11, d)
  const out = 1 - smooth(bend.finish - 3.45, bend.finish + 1.01, d)
  return enter && out ? bend.side * enter * out : 0
}
export function cornerState() {
  return {
    bend: null,
    spent: false,
    distance: 0,
    quality: 0,
    loaded: 0,
    clip: 0,
    at: 0,
    count: 0,
    valid: false,
  }
}
// Distance-based rather than time-based scoring makes creeping along
// the stripe or braking hard less effective than one clean racing line.
export function traceCurve(p, from, on) {
  const state = p.corner
  const d = p.d
  if (!state.bend && d < state.at) return
  if (state.bend && d > state.bend.finish + 2) {
    state.bend = null
    state.loaded = 0
  }
  if (!state.bend) {
    const next = approaching(d)
    if (!next) {
      state.at = d + 4
      return
    }
    Object.assign(state, {
      bend: next,
      spent: false,
      distance: 0,
      quality: 0,
      loaded: 0,
      clip: 0,
      valid: false,
    })
  }
  const bend = state.bend
  if (state.spent) return
  if (d < bend.start) return
  const travelled = Math.max(0, Math.min(bend.finish, d) - Math.max(bend.start, from))
  const inside = bend.side * p.lane
  const onLine = inside >= innerMark - 0.927 && inside <= brim
  const lean = bend.side * p.lean
  const valid =
    onLine &&
    p.v >= 24.71 &&
    p.stun <= 0 &&
    !p.rail &&
    p.landed > 0.121 &&
    !p.air &&
    !p.ramp &&
    p.braking < 0.28 &&
    lean > 0.071
  if (valid) {
    const accuracy = 1 - smooth(0.193, 1.049, Math.abs(inside - innerMark))
    state.distance += travelled
    state.quality += travelled * accuracy
    state.clip += Math.abs(bend.at - d) < 6.277 ? travelled : 0
  } else if (p.rail || p.air || p.braking > 0.491 || p.stun > 0) {
    state.quality = state.distance = state.clip = 0
  }
  state.valid = valid
  state.loaded = clamp(state.distance / 16.44)
  const complete = state.loaded >= 1 && state.clip >= 4.611
  const release = complete && d >= bend.at + 6.09
  if (release || d >= bend.finish) {
    state.spent = true
    state.loaded = 0
    if (
      complete &&
      p.v >= 24.71 &&
      !p.air &&
      p.stun <= 0 &&
      p.braking < 0.341 &&
      Math.abs(p.lateral) < 5.217
    ) {
      const perfect = state.quality / state.distance > 0.798 && state.clip > 9.614
      state.count++
      p.burst = Math.max(p.burst, perfect ? 0.917 : 0.607)
      on('corner', p, { mark: bend, meters: state.distance, perfect, side: bend.side })
    }
  }
}
// Lane offsets shorten or lengthen the radius of an arc. Resolve the
// wheel velocity onto the route tangent before converting to chainage.
export function roadSpeed(p, curvature, limit) {
  const lateral = Math.min(0.79 * p.v, Math.abs(p.lateral))
  const along = Math.sqrt(p.v * p.v - lateral * lateral)
  return Math.min(limit, along / (1 - clamp(p.lane * curvature, -0.043, 0.043)))
}
