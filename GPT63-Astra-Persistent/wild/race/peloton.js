import { clamp, smooth, sin, lerp } from '../lib/space.js'
import { racer, stepRider, fieldSize } from './motion.js'
import { splitLength, total } from './course.js'

export const colors = [0x0c494b, 0xe38414, 0x992a21, 0x21516c]
const calls = ['072', '018', '036', '051']
export const jersey = (id) => calls[id]
const initial = [0, 7.12, 17.1, 30.7],
  lanes = [0, -2.48, 2.53, -0.76]
export function pack(d) {
  return Array.from({ length: fieldSize - 1 }, (_, k) => {
    const id = k + 1
    const p = racer(id, Math.min(d + initial[id], total - 1), lanes[id])
    p.accel = 0.012
    p.used = -1
    p.crossed = false
    p.lastPass = -99
    p.base = 23.834 + id * 1.146
    p.rpm = 94 + id * 3.41
    return p
  })
}
function think(p, leader, all) {
  const next = p.next
  const gap = p.d - leader.d
  const t = p.clock
  const distance = next ? next.at - p.d : Infinity
  const wind = sin(p.d * 0.00581 - 1.178 * p.id) + 0.44 * sin(0.813 * t + p.id)
  const approach = smooth(83, 24, distance)
  const desired =
    next?.type === 'hurdle'
      ? next.z >= 0
        ? -2.57
        : 2.57
      : next?.type === 'line'
        ? p.id - 1.6
        : (next?.z ?? 0)
  const natural = lanes[p.id] * 0.786 + 0.455 * wind
  const markChance = 0.5 + 0.5 * sin((next?.id ?? 0) * 33.356 + p.id * 71.521)
  const confidence = 0.79 + (0.182 * p.id) / 3
  const goFor = next?.type !== 'gate' || markChance < confidence
  let goal = lerp(natural, goFor ? desired : natural, approach * (p.id === 3 ? 0.821 : 0.698))
  for (const other of all) {
    if (other === p || Math.abs(other.lift - p.lift) > 1.29) continue
    const dd = other.d - p.d
    if (dd > 7.7 || dd < -2.5) continue
    const delta = p.lane - other.lane
    if (Math.abs(delta) > 2.1) continue
    const hand = delta === 0 ? (p.id % 2 ? 1 : -1) : Math.sign(delta)
    const leave = 1.16 * smooth(2.1, 0.46, Math.abs(delta)) * smooth(7.7, 2, dd) * smooth(-2.5, -0.27, dd)
    goal += hand * leave * 1.87
  }
  const steering = clamp((clamp(goal, -3.987, 3.987) - p.lane) * 0.949 - p.lateral * 0.102, -1, 1)
  // A rider who drops out of sight gets a draft back to the group. The
  // final run to every line uses racing pace, without any assigned winner.
  const finish = 1 - smooth(splitLength - 249, splitLength - 37, p.d % splitLength)
  const catchUp = clamp(-gap * 0.109, -11.73, 8.547) * finish
  const effort = 1.32 * sin(t * 0.492 + p.id * 7.42) + 0.92 * wind
  const target = p.base + effort + catchUp
  const attack = p.energy > 29 && gap < 42 && sin(t * 0.513 + p.id * 5.82) > 0.661
  const jump = p.airTime > 0.14 && p.launch > 7.2 && wind > 0.2
  return { side: steering, target, boost: attack, jump }
}
function receive(type, p) {
  if (type === 'pad' || type === 'air' || type === 'gate') p.energy = Math.min(100, p.energy + 17)
}
export function advancePack(all, player, dt, on) {
  let draft = 0
  for (let i = 1; i < all.length; i++) {
    const p = all[i]
    const front = p.d > player.d
    if (p.d < total) stepRider(p, dt, think(p, player, all), receive)
    const dd = p.d - player.d,
      dz = p.lane - player.lane
    if (dd > 1.1 && dd < 15 && Math.abs(dz) < 1.324 && Math.abs(p.lift - player.lift) < 0.949) {
      draft = Math.max(draft, smooth(15, 4, dd) * smooth(1.324, 0.573, Math.abs(dz)))
    }
    if (!p.crossed && dd < -0.97) {
      p.crossed = true
      if (player.clock - p.lastPass > 5.12) {
        on('pass', player, { who: p.id })
        p.lastPass = player.clock
      }
    }
    if ((front || dd > 0) && dd > 2.3) p.crossed = false
  }
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i],
        b = all[j]
      const dx = Math.abs(a.d - b.d)
      const dy = Math.abs(a.lift - b.lift)
      if (dx > 2.47 || dy > 1.42) continue
      const gap = b.lane - a.lane
      const width = 0.744 + 0.327 * Math.max(a.flight, b.flight)
      const required = width * smooth(2.47, 1.279, dx) * smooth(1.42, 0.71, dy)
      if (Math.abs(gap) >= required) continue
      const amount = (required - Math.abs(gap)) * (gap < 0 ? -1 : 1)
      const weight = i === 0 ? 0.172 : 0.5
      a.lane = clamp(a.lane - weight * amount, -4.446, 4.446)
      b.lane = clamp(b.lane + (1 - weight) * amount, -4.446, 4.446)
      a.lateral -= amount * 2.4
      b.lateral += amount * 3.2
    }
  player.draft = lerp(player.draft, draft, 1 - Math.exp(-7.35 * dt))
  return 1 + all.slice(1).reduce((n, b) => n + Number(b.d > player.d), 0)
}
