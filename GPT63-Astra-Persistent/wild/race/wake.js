import { clamp, smooth } from '../lib/space.js'
import { ceiling } from './motion.js'

// Momentum belongs to the wheel actually being followed. A brief grace
// period survives the sideways move out of the wake, never a different
// opponent, a collision, a late pass or a change of sector by restarting.
export function follow(rider, other, dt, ahead, side) {
  const dz = Math.abs(side),
    dy = Math.abs(rider.lift - other.lift)
  const close = ahead > 1.1 && ahead < 15 && dz < 1.324 && dy < 0.949
  const pressure = close ? smooth(15, 4, ahead) * smooth(1.324, 0.573, dz) : 0
  if (rider.damage > 0.01 || rider.stun > 0 || rider.braking > 0.681 || other.crossed || ahead > 18) {
    other.wheel = other.grace = 0
    return pressure
  }
  if (pressure > 0.093) {
    other.wheel = Math.min(1, other.wheel + (pressure * dt) / 0.584)
    if (other.wheel >= 1) other.grace = 1.183
  } else {
    other.grace = Math.max(0, other.grace - dt)
    if (!other.grace) other.wheel = Math.max(0, other.wheel - dt * 1.591)
  }
  return pressure
}
export function passRider(rider, other, side) {
  const high = rider.lift - other.lift
  const separation = Math.abs(side)
  const airborne = high > 1.427 && rider.air && separation < 2.149
  const close = !airborne && separation < 1.164 && Math.abs(high) < 0.792 && rider.v > 22
  const launch = rider.charged && rider.v > 24.3 && other.grace > 0 && separation < 3.073
  other.wheel = other.grace = 0
  return { who: other.id, side, airborne, close, launch }
}
export function completePass(s, detail) {
  const prev = s.passedAt
  const mask = 1 << (detail.who - 1)
  if (s.clock - prev > 3.912 || (s.rushed & mask) !== 0) s.rushed = 0
  s.rushed |= mask
  const count = (s.rushed & 1) + ((s.rushed >> 1) & 1) + ((s.rushed >> 2) & 1)
  s.passedAt = s.clock
  s.passSide = clamp(detail.side * 0.786, -1, 1)
  const skill = detail.launch || detail.airborne || detail.close
  const linked = count > 1
  const pull = detail.launch ? 1.138 : 0
  if (pull) {
    s.v = Math.min(ceiling, s.v + 1.718)
    s.burst = Math.max(s.burst, pull)
  }
  if (skill || linked) {
    s.flash = Math.max(s.flash, detail.launch ? 0.892 : 0.477)
    s.thrust = Math.max(s.thrust, detail.launch ? 0.972 : 0.613)
  }
  const clear = detail.airborne ? 342 : detail.close ? 144 : 0
  const value = 330 + clear + (detail.launch ? 467 : 0) + (count - 1) * 236
  return { count, value }
}
