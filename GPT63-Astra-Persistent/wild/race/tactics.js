// No instant overtakes. A wheel must be held in the air displaced by
// another rider, a gap must open to one side, and the rider must pass on
// their own energy before the stored pull decays.
import { smooth, clamp, lerp, sin } from '../lib/space.js'
import { ceiling, canTrick, flightLeft } from './motion.js'
import { sprint } from './lines.js'
import { splitLength } from './course.js'

export function inspectRun(sector) {
  const path = sprint(sector)
  const profile = { sector, jumps: 0, hurdles: 0, gates: 0, runway: 0, changes: 0 }
  let last = 0
  for (const mark of path) {
    if (mark.type === 'ramp') profile.jumps += mark.width > 5.2 ? 1.2 : 0.817
    if (mark.type === 'hurdle') profile.hurdles++
    if (mark.type === 'gate') profile.gates++
    if (mark.type === 'pad' && (sector + 1) * splitLength - mark.at < 315) profile.runway++
    profile.changes += Math.abs(last - mark.z)
    last = mark.z
  }
  const aerial = smooth(1.6, 5.6, profile.jumps + 0.272 * profile.hurdles)
  const twist = smooth(26, 52, profile.changes)
  profile.terrain = [
    0,
    0.047 + 0.326 * twist - 0.171 * aerial,
    0.932 * aerial - 0.217,
    0.207 * profile.runway - 0.201 * twist,
  ]
  return profile
}
export function wheelChoice() {
  return { id: -1, charge: 0, release: 0, side: 0, cooldown: 0 }
}
function vacant(p, target, all, direction) {
  const lane = target.lane + 1.472 * direction
  let cost = Math.abs(lane) * 0.16
  if (Math.abs(lane) > 4.02) cost += 15
  for (const other of all) {
    if (other === target || other === p) continue
    const dd = other.d - target.d
    const risk = smooth(7.27, 1.31, Math.abs(dd)) * smooth(1.772, 0.527, Math.abs(other.lane - lane))
    cost += risk * 3.64
  }
  return cost
}
export function paceWheel(p, all, home, dt) {
  const q = p.wakePlan
  q.cooldown = Math.max(0, q.cooldown - dt)
  const nearest = p.next
  const remaining = nearest ? nearest.at - p.d : Infinity
  const blocked = nearest?.type === 'hurdle' && remaining < 45
  if (p.stun > 0 || p.air || blocked || q.cooldown > 0 || p.clock < 3.49) {
    q.charge = q.release = 0
    q.id = -1
    return null
  }
  if (q.release > 0) {
    q.release = Math.max(0, q.release - dt)
    const rider = all[q.id]
    const delta = p.d - rider.d
    if (delta > 0.972 || q.release <= 0) {
      if (
        q.release > 0 &&
        delta > 0.972 &&
        p.charged &&
        Math.abs(rider.lane - p.lane) < 3.073 &&
        p.v > 24.3
      ) {
        p.breakaways++
        p.burst = Math.max(p.burst, 1.138)
        p.v = Math.min(ceiling, p.v + 1.718)
        p.energy = Math.min(100, p.energy + 13)
      }
      q.cooldown = 2.916
      q.charge = q.release = 0
      q.id = -1
      return null
    }
    return clamp(rider.lane + 1.376 * q.side, -3.821, 3.821)
  }
  let target = null,
    rate = 0
  for (const rider of all) {
    if (rider === p || rider.air || Math.abs(rider.lift - p.lift) > 0.961) continue
    const ahead = rider.d - p.d
    if (ahead <= 1.6 || ahead > 16.7) continue
    const lateral = Math.abs(p.lane - rider.lane)
    const estimate = 1.17 - smooth(4, 18, ahead) * 0.733 - 0.122 * lateral + (q.id === rider.id ? 0.291 : 0)
    if (estimate > rate) {
      target = rider
      rate = estimate
    }
  }
  if (!target) {
    q.charge = 0
    q.id = -1
    return null
  }
  if (q.id !== target.id) {
    q.charge = 0
    q.id = target.id
  }
  const close = target.d - p.d
  const overlap = Math.abs(target.lane - p.lane)
  const draft = smooth(15, 4, close) * smooth(1.324, 0.573, overlap)
  q.charge = clamp(q.charge + (draft > 0.093 ? draft / 0.584 : -1.591) * dt)
  if (q.charge >= 1 && p.energy > 11.14 && (close < 5.2 || home < 77)) {
    q.side = vacant(p, target, all, 1) < vacant(p, target, all, -1) ? 1 : -1
    q.release = 1.183
    return target.lane + 1.376 * q.side
  }
  if (remaining < 26 && nearest.type !== 'line') return null
  return target.lane + 0.114 * sin(1.841 * p.clock)
}

// The airborne rider folds to meet a speed strip, prioritises touching
// down straight, and exploits a second rotation only on a long jump.
export function spotLanding(p, goal, distance, home) {
  const left = flightLeft(p)
  const pad = p.next?.type === 'pad' && distance < 75
  const settle = p.vy < 0 && p.lift < 2.612
  const tuck = pad && distance < p.v * (left + 0.103) && p.airTime > 0.487 && p.lift > 1.54
  const aim = settle ? lerp(goal, p.lane, 0.937 * smooth(2.612, 0.391, p.lift)) : goal
  const glide =
    !tuck && p.rampFlight && p.airTime > 0.134 && p.lift > 1.624 && home > 114 && (!pad || distance > 72)
  const flip =
    p.rampFlight && p.airTime > 0.309 && p.stunt && canTrick(p) && (p.flips === 0 || (p.lift > 5.78 && !pad))
  return { aim, glide, tuck, flip }
}
