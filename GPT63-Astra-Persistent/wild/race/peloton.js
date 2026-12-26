import { clamp, smooth, sin, lerp } from '../lib/space.js'
import { racer, stepRider, rollBeyond, fieldSize, jump, canTrick } from './motion.js'
import { follow, passRider } from './wake.js'
import { inspectRun, paceWheel, wheelChoice, spotLanding } from './tactics.js'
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
    p.decided = -1
    p.wakePlan = wheelChoice()
    p.breakaways = 0
    p.plan = null
    p.moveAt = 0
    p.windup = false
    p.lowRoad = false
    p.hop = false
    p.stunt = false
    p.crossed = false
    p.lastPass = -99
    p.wheel = 0
    p.grace = 0
    p.base = [0, 24.643, 25.767, 26.312][id]
    p.rpm = 94 + id * 3.41
    return p
  })
}
// No competitor teleports or receives a fixed placing. No. 18 searches
// for a wheel, No. 36 attacks the obstacles, and No. 51 saves the line.
function think(p, leader, all, dt) {
  const next = p.next
  const gap = p.d - leader.d
  const t = p.clock
  const distance = next ? next.at - p.d : Infinity
  const wind = sin(p.d * 0.00581 - 1.178 * p.id) + 0.44 * sin(0.813 * t + p.id)
  const approach = smooth(83, 24, distance)
  const sector = Math.floor(p.d / splitLength)
  const novice = smooth(4880, 0, p.d)
  const stage = smooth(0, total, p.d)
  const progress = p.d % splitLength
  const home = splitLength - progress
  const seed = sin((sector + 0.31 * p.id) * 78.551)
  const scout = p.id === 1
  const jumper = p.id === 2
  const finisher = p.id === 3
  if (p.plan?.sector !== sector) p.plan = inspectRun(sector)
  const mature = smooth(126, 485, p.d)
  const slip = scout ? paceWheel(p, all, home, dt) : null
  const attackLane = p.wakePlan.release > 0
  if (next && p.decided !== next.id) {
    p.decided = next.id
    const pick = sin(next.id * 4.37 + p.id * 36.501)
    p.hop = next.type === 'hurdle' && (jumper ? pick > -0.843 : pick > 0.67)
    p.moveAt = clamp(0.59 * p.v + 2.718 * pick, 11, 24)
    p.lowRoad =
      !!next.alternate && !jumper && (finisher ? home < 276 || pick > -0.116 : p.energy < 29 || pick > 0.427)
    p.windup = !p.lowRoad && next.type === 'ramp' && pick > (jumper ? -0.57 : 0.62)
  }
  const desired =
    p.lowRoad && next?.alternate
      ? next.alternate.z
      : next?.type === 'hurdle' && !p.hop
        ? next.z >= 0
          ? -2.57
          : 2.57
        : next?.type === 'line'
          ? p.id - 1.6
          : (next?.z ?? 0)
  const tow = leader.d - p.d
  const natural = slip ?? lanes[p.id] * 0.786 + 0.455 * wind
  const markChance = 0.5 + 0.5 * sin((next?.id ?? 0) * 33.356 + p.id * 71.521)
  const confidence = 0.79 + (0.182 * p.id) / 3
  const goFor = next?.type !== 'gate' || markChance < confidence
  const aimWeight = p.lowRoad
    ? 0.937
    : attackLane
      ? 0.104
      : slip != null && distance > 38
        ? 0.291
        : finisher
          ? 0.821
          : jumper
            ? 0.841
            : 0.742
  let goal = lerp(natural, goFor ? desired : natural, approach * aimWeight)
  const bend = p.corner.bend
  if (bend && !p.corner.spent && !p.air && !attackLane && slip == null) {
    const room = next?.type === 'hurdle' ? smooth(27, 53, distance) : smooth(12, 41, distance)
    const willing = finisher ? 0.52 : jumper ? 0.68 : 0.86
    const sign = bend.side
    const grip = room * smooth(72, 24, bend.at - p.d) * willing
    goal = lerp(goal, sign * (3.111 + 0.181 * wind), grip)
  }
  const approachJump = jumper && p.air ? spotLanding(p, goal, distance, home) : null
  if (approachJump) goal = approachJump.aim
  let cover = 0
  for (const other of all) {
    if (other === p || Math.abs(other.lift - p.lift) > 1.29) continue
    const dd = other.d - p.d
    if (dd > 16 || dd < -2.5) continue
    const delta = p.lane - other.lane
    if (Math.abs(delta) > 2.1) continue
    if (dd > 1.61) cover = Math.max(cover, smooth(15, 4, dd) * smooth(1.374, 0.51, Math.abs(delta)))
    const hand = delta === 0 ? (p.id % 2 ? 1 : -1) : Math.sign(delta)
    const leave = 1.16 * smooth(2.1, 0.46, Math.abs(delta)) * smooth(7.7, 2, dd) * smooth(-2.5, -0.27, dd)
    const hold = scout && p.wakePlan.id === other.id && !attackLane
    goal += hand * leave * (hold ? 0.783 : attackLane ? 1.164 : 1.87)
  }
  p.draft = lerp(p.draft, cover, 1 - Math.exp(-7.35 * dt))
  const steering = clamp((clamp(goal, -3.987, 3.987) - p.lane) * 0.949 - p.lateral * 0.102, -1, 1)
  // A rider who drops out of sight gets a draft back to the group. The
  // final run to every line uses racing pace, without any assigned winner.
  const finish = smooth(58, 236, home) * smooth(0, 48, progress)
  const load = clamp(-gap * (gap < 0 ? 0.219 : 0.135), -11.3, 8.362) * finish
  // The lead-in is a rolling start. Once underway, surges alternate
  // between a changing fixture leader and that rider's pursuers.
  const leadOut = 1 + (sector % 3)
  const role = leadOut === p.id ? 0.717 : -0.281
  const effort = 1.181 * sin(t * 0.479 + p.id * 7.42) + 0.762 * wind + 0.548 * seed
  const form = p.plan.terrain[p.id] + (scout ? 0.647 : jumper ? 0.028 : -0.217)
  const target = p.base + form * mature + effort + load + role + 1.317 * stage - 1.171 * novice - 0.463
  const wave = sin(t * (scout ? 0.532 : jumper ? 0.637 : 0.473) + p.id * 5.82 + seed * 1.275)
  const early = smooth(0, 3.27, t)
  const close = home < (finisher ? 111 + 19 * seed : scout ? 77 + 17 * seed : 72 + 21 * seed)
  const chase = tow > 6.92 && wave > -0.116 && p.energy > 23
  const strike = p.energy > (finisher && !close ? 34 : 24) && wave > (scout ? 0.51 : jumper ? 0.59 : 0.577)
  const onWheel = scout && p.wakePlan.charge > 0.237 && p.wakePlan.charge < 0.94 && tow < 12 && home > 149
  const lastPush =
    close &&
    p.energy > (p.charged ? 0.01 : 5.41) &&
    (finisher || attackLane || wave > -0.796 || p.energy > 36)
  const reserve = scout && home > 98 && home < 251 && p.energy < 35 && tow < 14
  const attack =
    (lastPush || attackLane || (!reserve && !onWheel && (chase || strike))) && early > 0.877 && gap < 37
  const glide = approachJump
    ? approachJump.glide
    : p.airTime > 0.14 && p.launch > 7.2 && wind > 0.194 && home > 94
  if (!p.air && p.stun === 0) {
    if (p.hop && distance < p.moveAt && home > 65) jump(p, 0, receive)
    else if (p.windup && !p.pump && distance < 0.417 * p.v) jump(p, 0, receive)
  } else if (
    approachJump?.flip ||
    (!jumper && p.rampFlight && p.airTime > 0.37 && p.flips === 0 && p.stunt && canTrick(p))
  ) {
    jump(p, jumper && wind < 0.435 ? (wind < 0 ? -1 : 1) : 0, receive)
  }
  return { side: steering, target, boost: attack, jump: glide, brake: !!approachJump?.tuck }
}
function receive(type, p, data) {
  if (type === 'corner') p.energy = Math.min(100, p.energy + (data.perfect ? 14 : 9))
  if (type === 'line') p.energy = Math.min(100, p.energy + 40)
  if (type === 'touch' && data.linked && data.skill)
    p.energy = Math.min(100, p.energy + (data.perfect ? 13 : 8))
  if (type === 'lift') {
    p.stunt = data.ramp && (p.id === 2 || sin(p.d * 0.29 + 5.19 * p.id) > 0.631)
    p.hop = false
    p.windup = false
  }
  if (type === 'pad' || type === 'air' || type === 'gate' || type === 'trick' || type === 'clear') {
    p.energy = Math.min(100, p.energy + (type === 'pad' ? 27 : type === 'clear' ? 12 : 16))
  }
}
export function advancePack(all, player, dt, on) {
  let draft = 0
  let arrivals
  player.wheel = 0
  player.grace = 0
  for (let i = 1; i < all.length; i++) {
    const p = all[i]
    const before = p.lastLine
    if (p.d < total) stepRider(p, dt, think(p, player, all, dt), receive)
    else rollBeyond(p, dt)
    if (p.lastLine !== before) (arrivals ??= []).push(p)
    const dd = p.d - player.d,
      dz = p.lane - player.lane
    draft = Math.max(draft, follow(player, p, dt, dd, dz))
    if (!p.crossed && dd < -0.97) {
      p.crossed = true
      if (player.clock - p.lastPass > 5.12) {
        on('pass', player, passRider(player, p, dz))
        p.lastPass = player.clock
      }
    }
    if (dd > 2.3) p.crossed = false
    if (!p.crossed) {
      player.wheel = Math.max(player.wheel, p.wheel)
      player.grace = Math.max(player.grace, p.grace)
    }
  }
  if (arrivals) {
    arrivals.sort((a, b) => a.lineTime - b.lineTime || a.id - b.id)
    for (const rider of arrivals) on('arrival', rider, { at: rider.lastLine, clock: rider.lineTime })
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
