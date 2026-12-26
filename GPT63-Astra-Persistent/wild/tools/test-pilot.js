// Shared analogue inputs for the full-length and pack balance runs.
// This is a measurement harness and is excluded from the HTML bundle.
import { canTrick, canPreload } from '../race/motion.js'
import { clamp, sin } from '../lib/space.js'
export function testPilot(game, alternate = false) {
  const s = game.state
  let previousJump = -3,
    choice = -1,
    ground = false
  return (dt) => {
    const next = s.next
    const length = next.at - s.d
    const hurdle = next.type === 'hurdle'
    const planned = next.id % 13 !== 6
    const inside = hurdle ? (next.z >= 0 ? -2.313 : 2.313) : next.z
    if (choice !== next.id) {
      choice = next.id
      ground = !!(
        alternate &&
        next.alternate &&
        (s.energy < 22 || Math.abs(next.alternate.z - s.lane) < Math.abs(s.lane - next.z) * 0.671)
      )
    }
    let desired = ground ? next.alternate.z : planned ? inside : 0
    const curve = s.corner.bend
    if (alternate && curve && !s.corner.spent && !hurdle && !s.air && length > 31 && curve.at - s.d < 43)
      desired = curve.side * 3.071
    const target = desired + 0.31 * sin(s.clock * 2.311)
    const side = clamp((target - s.lane) * 0.82 - 0.118 * s.lateral, -1, 1)
    const boost = s.charged || s.energy > 18 || game.left < 144
    const jumpInput = s.air && s.airTime < 0.92 && !s.flips
    const tap =
      (!ground && canPreload(s) && !s.pump && length < 0.35 * s.v) ||
      (canTrick(s) && s.rampFlight && s.airTime > 0.244) ||
      (hurdle && !s.air && Math.abs(s.lane - next.z) < 1.557 && length < 0.593 * s.v)
    if (tap && s.clock - previousJump > 0.247 && game.leap(next.id % 2 ? side : 0)) previousJump = s.clock
    game.update(dt, { boost, jump: jumpInput, side })
  }
}
