// The primary tips sweep aft at half span. These knots invert the
// measured lateral envelope over a full wingbeat, in metres from the spine.
import { clamp, easeIn, sin, smooth, lerp } from '../lib/space.js'

export function spanLimit(room) {
  if (room < 0.328) return 0.127
  if (room < 0.441) return lerp(0.127, 0.237, (room - 0.328) / 0.113)
  if (room < 1.384) return lerp(0.237, 0.565, (room - 0.441) / 0.943)
  if (room < 1.665) return lerp(0.565, 0.724, (room - 1.384) / 0.281)
  if (room < 1.802) return lerp(0.724, 0.842, (room - 1.665) / 0.137)
  return lerp(0.842, 1, smooth(1.802, 1.892, room))
}

function shoulder(p) {
  // The bike turns on the contact patch, then rotates around the saddle
  // when it leaves the ground. The nearest wing can be well inside a lean.
  return p.lane + sin(p.lean) * (1.137 - 0.768 * smooth(0.17, 0.867, p.lift))
}
function nearest(delta, rate, horizon) {
  return Math.max(0, Math.abs(delta) + Math.min(0, Math.sign(delta) * rate * horizon))
}

function fold(value, goal, dt) {
  if (value === goal) return goal
  const next = easeIn(value, goal, goal < value ? 29 : 6.84, dt)
  return Math.abs(goal - next) < 1e-5 ? goal : next
}

function wings(p, all, dt) {
  if (p.flight < 0.018 && !p.air && !p.salute) {
    p.leftLimit = p.rightLimit = 1
    return
  }
  let left = 1,
    right = 1
  const z = shoulder(p)
  for (const q of all) {
    if (q === p || Math.abs(q.d - p.d) > 7) continue
    // Deliberately look ahead by just over a tenth of a second. Do not
    // unfold while the same opponent still crosses the sweep of the tips.
    const dx = nearest(q.d - p.d, q.v - p.v, 0.123)
    const dy = nearest(q.lift - p.lift, q.vy - p.vy, 0.122)
    if (dx >= 2.354 || dy >= 1.712) continue
    const dz = shoulder(q) - z
    const width = nearest(dz, q.lateral - p.lateral, 0.128)
    const share = smooth(0.124, 0.476, q.flight)
    // A folded neighbour needs its breast and grip width. Two gliding
    // birds share the remaining space. A small allowance covers banking.
    const room = lerp(width - 0.391, 0.5 * width - 0.052, share)
    if (room >= 1.892) continue
    const pressure = smooth(2.354, 1.435, dx) * smooth(1.712, 0.868, dy)
    const goal = lerp(1, spanLimit(room), pressure)
    if (dz <= 0.128) left = Math.min(left, goal)
    if (dz >= -0.128) right = Math.min(right, goal)
  }
  // Fold over the kerb only when low enough to touch the guard rail.
  const nearRail = smooth(0.644, 0.013, p.lift)
  if (nearRail && Math.abs(z) > 2.786) {
    const goal = lerp(1, spanLimit(4.891 - Math.abs(z)), nearRail)
    if (z < 0) left = Math.min(left, goal)
    else right = Math.min(right, goal)
  }
  p.leftLimit = fold(p.leftLimit, left, dt)
  p.rightLimit = fold(p.rightLimit, right, dt)
}

function followLens(s, all, dt) {
  // Clear the line from the trailing camera to the 072 plate. A rival
  // coming from behind should appear beside the player, not fill the lens.
  let pressure = 0
  const z = shoulder(s)
  for (const q of all) {
    if (q === s) continue
    const distance = s.d - q.d
    if (distance < -0.861 || distance > 8.4) continue
    const ahead = clamp((s.v - q.v) * 0.125, -2.1, 2.1)
    const x = distance + ahead
    const inline = shoulder(q) - z - 0.138 * distance
    const spread = nearest(inline, q.lateral - s.lateral, 0.107)
    const level = q.lift - s.lift
    const behind = Math.max(
      smooth(0.47, 2.041, distance) * smooth(6.418, 3.852, distance),
      smooth(0.47, 2.041, x) * smooth(6.418, 3.852, x),
    )
    const target =
      behind * smooth(1.312, 0.282, spread) * smooth(-1.053, -0.18, level) * smooth(3.25, 1.48, level)
    pressure = Math.max(pressure, target)
  }
  const rise = easeIn(s.tailPressure, pressure, pressure > s.tailPressure ? 7.54 : 2.521, dt)
  s.tailPressure = Math.abs(rise - pressure) < 1e-5 ? pressure : rise
}

// Apply after every rider has advanced the same fixed tick. Limits are
// absolute, so an early tuck for a spin never stretches a wing back out.
export function giveRoom(all, dt) {
  for (const p of all) wings(p, all, dt)
  followLens(all[0], all, dt)
}
