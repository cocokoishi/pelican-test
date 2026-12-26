import { clamp, easeIn, sin, smooth, TAU } from '../lib/space.js'
import { groundLevel, curvature, bank } from '../coast/track.js'
import { rampAt, timingWindow, verge, nextMark, breakwater } from './lines.js'
import { total } from './course.js'
import { roadSpeed, cornerState, traceCurve } from './bends.js'
import { insidePlate, railGuide } from './fork.js'
import { activeEdge, foamContact } from './foam.js'

export const gravity = 9.81
export const ceiling = 42.13
export const fieldSize = 4
const noEvent = () => {}
const roadY = (d, z) => groundLevel(d) - 0.00128 * z * z + sin(bank(d)) * z
const slopeAt = (d, z) => (roadY(d + 0.53, z) - roadY(d - 0.53, z)) / 1.06
export function racer(id, d, z = 0) {
  const y = roadY(d, z)
  return {
    id,
    d,
    wrecks: new Map(),
    corner: cornerState(),
    v: id ? 23.2 - id * 0.46 : 22.3,
    lane: z,
    lateral: 0,
    steer: 0,
    heading: 0,
    lean: 0,
    braking: 0,
    effort: 1,
    odometer: 0,
    driveDistance: 0,
    rpm: 89,
    energy: 100,
    boost: 0,
    burst: 0,
    charged: false,
    y,
    vy: 0,
    lift: 0,
    pitch: 0,
    flight: 0,
    leftLimit: 1,
    rightLimit: 1,
    tailPressure: 0,
    air: false,
    airTime: 0,
    airMeters: 0,
    launch: 0,
    high: 0,
    rampFlight: false,
    airTarget: false,
    buffered: 0,
    queueDir: 0,
    lastLine: -1,
    lineTime: -1,
    glide: 0,
    landed: 8,
    landing: 0,
    pump: 0,
    lowLines: 0,
    bypassed: -1,
    highLines: 0,
    spin: null,
    flips: 0,
    tricks: 0,
    chain: 0,
    stun: 0,
    damage: 0,
    miss: 0,
    hopped: 0,
    rail: false,
    comboTimer: 0,
    next: nextMark(d),
    threshold: -1,
    release: 0,
    clock: 0,
    bell: -90,
    draft: 0,
    ramp: null,
    crossing: null,
    shove: 0,
    slide: 0,
    attack: 0,
    wasBoost: false,
    released: true,
    sprint: 0,
  }
}
function launch(p, vy, ramp, manual, on, perfect = false) {
  p.air = true
  p.airTime = 0
  p.airMeters = 0
  p.landed = 7
  p.landing = 0
  p.vy = vy + p.v * slopeAt(p.d, p.lane)
  p.launch = vy
  p.rampFlight = !!ramp
  p.airTarget = false
  p.buffered = 0
  p.pump = 0
  p.high = p.lift
  p.flips = 0
  p.spin = null
  p.glide = 0
  p.ramp = null
  p.hopped = manual ? 0.17 : 0
  on('lift', p, { ramp, manual, perfect, v: vy })
}
export function preloadRange(p) {
  return clamp(0.692 * p.v, timingWindow, 26.41)
}
export function canPreload(p) {
  const mark = p.next
  return (
    !p.air &&
    mark?.type === 'ramp' &&
    mark.at - p.d <= preloadRange(p) &&
    Math.abs(mark.z - p.lane) < mark.width * 0.5
  )
}
export function flightLeft(p) {
  const localV = p.vy - p.v * slopeAt(p.d, p.lane)
  return (localV + Math.sqrt(Math.max(0, localV * localV + 2 * gravity * p.lift))) / gravity
}
export function canTrick(p) {
  return (
    p.air &&
    !p.spin &&
    p.airTime > 0.089 &&
    p.lift > 0.397 &&
    p.flips < (p.rampFlight ? 2 : 1) &&
    flightLeft(p) >= 0.682
  )
}
// Release then press again to tuck. A direction chooses a barrel roll,
// neutral input brings the front wheel over the rider for a backflip.
export function jump(p, direction = 0, on = noEvent) {
  if (p.d >= total || p.stun > 0.331) return false
  if (!p.air) {
    const mark = p.next
    if (canPreload(p)) {
      p.pump = mark.at - p.d < 0.317 * p.v ? 1.23 : 1
      on('preload', p, { mark, perfect: p.pump > 1 })
      return true
    }
    // A quick rebound gets both wheels off the ground, but a fully loaded
    // hop needs a little distance on the road after the preceding jump.
    const loaded = smooth(0, 0.614, p.landed)
    p.v = Math.max(7.77, p.v * (0.924 + 0.076 * loaded))
    launch(p, (4.681 + 0.021 * p.v) * (0.837 + 0.163 * loaded), false, true, on)
    return true
  }
  if (!canTrick(p)) {
    // A second press in the first few frames of takeoff or just before the
    // previous rotation finishes belongs to that flight, never the next one.
    if (
      (!p.spin && p.airTime < 0.117) ||
      (p.spin && p.rampFlight && p.flips === 0 && p.spin.age > p.spin.duration - 0.142)
    ) {
      p.buffered = 0.164
      p.queueDir = direction
      return true
    }
    return false
  }
  const time = flightLeft(p)
  p.buffered = 0
  p.spin = {
    dir: Math.abs(direction) > 0.35 ? Math.sign(direction) : 0,
    age: 0,
    angle: 0,
    duration: clamp(time - 0.121, 0.584, 0.973),
  }
  on('spin', p, { dir: p.spin.dir })
  return true
}
function landing(p, on) {
  const speed = Math.max(0, p.v * slopeAt(p.d, p.lane) - p.vy)
  const skill = Math.abs(p.lateral) < 3.64 && Math.abs(p.lean) < 0.48
  p.air = false
  p.pump = 0
  p.landed = 0
  p.landing = clamp(speed * 0.091, 0.34, 1.12)
  p.vy = 0
  p.spin = null
  p.buffered = 0
  const linked = p.rampFlight || p.airTarget
  if (p.flips || p.high > 1.8 || linked) {
    const perfect =
      linked &&
      skill &&
      Math.abs(p.heading) < 0.046 &&
      Math.abs(p.lateral) < 1.517 &&
      Math.abs(p.lean) < 0.368
    if (skill && linked) p.burst = Math.max(p.burst, (p.flips ? 0.799 : 0.339) + (perfect ? 0.302 : 0))
    on('touch', p, { speed, skill, perfect, linked, flips: p.flips, meters: p.airMeters, high: p.high })
  }
  p.rampFlight = false
  p.airTarget = false
  p.airTime = 0
  p.airMeters = 0
  p.flips = 0
  p.high = 0
  p.launch = 0
  p.glide = 0
}
function pedal(p, dt, control) {
  const air = p.air
  const brake = control.brake && !air
  const start = control.boost && p.energy > (p.released ? 2.97 : 9.81)
  p.released = !control.boost
  const charging = (p.charged ? control.boost && p.energy > 0.01 : start) && !brake && p.stun < 0.06
  p.charged = !!charging
  p.energy = clamp(p.energy + dt * (charging ? -16.8 : control.boost ? 1.18 : 2.61 + 5.83 * p.draft), 0, 100)
  p.boost = easeIn(p.boost, charging ? 1 : 0, charging ? 9 : 4.16, dt)
  p.braking = easeIn(p.braking, brake ? 1 : 0, 8.75, dt)
  const slope = clamp(slopeAt(p.d, p.lane), -0.18, 0.18)
  const bonus = p.burst > 0 ? smooth(0, 0.49, p.burst) : 0
  const cruise = (control.target ?? 24.71) - slope * 32.42 + 1.927 * p.draft
  const desire = brake ? 8.3 : p.stun > 0 ? 17.1 : cruise + 10.21 * p.boost + 8.52 * bonus
  const dv = clamp(
    (desire - p.v) * (brake ? 2.43 : desire < p.v ? 0.678 : 1.42),
    brake ? -17.21 : -12.43,
    14.82,
  )
  p.v = clamp(p.v + dv * dt, 7.77, ceiling)
  const pushing = air ? (p.flight > 0.5 ? 0.064 : 0.147) : brake ? 0.096 : p.stun > 0.07 ? 0.37 : 1
  p.effort = easeIn(p.effort, pushing * (0.99 + 0.28 * p.boost), 8.6, dt)
  const drive = air ? 18 : brake ? 0 : clamp(41 + p.v * 2.035 + 15.77 * p.boost, 0, 127.4)
  p.rpm = easeIn(p.rpm, drive, air ? 4.22 : 5.2, dt)
  p.driveDistance += (((dt * p.rpm * TAU) / 60) * 0.343) / 0.44
}
function turn(p, dt, control, on) {
  const ratio = p.air ? 0.87 : 1
  const intent = clamp(control.side || 0, -1, 1)
  const want = intent * (p.air ? 6.619 : 7.3) * smooth(2, 15, p.v)
  const impulse = clamp((want - p.lateral) * (p.air ? 6.48 : 9.82), -24.661, 24.661)
  const before = p.lane
  p.lateral += dt * (impulse + p.shove)
  p.shove *= Math.exp(-14 * dt)
  p.lane = clamp(p.lane + p.lateral * dt, -verge, verge)
  railGuide(p, before, on)
  const against = Math.abs(p.lane) >= verge - 0.001
  if (against && p.lateral * p.lane > 0) {
    if (!p.rail && Math.abs(p.lateral) > 3.73) {
      p.v *= 0.955
      on('grind', p, { side: Math.sign(p.lane) })
    }
    p.lateral = 0
  }
  p.rail = against
  const curve = curvature(p.d),
    bankForce = curve * p.v * p.v
  const lateral = against ? Math.min(1, Math.abs(impulse)) * Math.sign(intent) * 2.26 : impulse
  const roll = clamp((lateral * 0.01743 + bankForce * 0.062 + intent * 0.13) * ratio, -0.626, 0.626)
  p.lean = easeIn(p.lean, roll, 6.98, dt)
  const heading = Math.atan2((p.lane - before) / dt, p.v)
  p.heading = easeIn(p.heading, heading, 10.2, dt)
  p.steer = easeIn(p.steer, clamp(-curve * 1.13 - lateral * 0.0041, -0.176, 0.176), 9.01, dt)
  p.slide = easeIn(p.slide, clamp(Math.abs(impulse) * 0.04) * p.braking, 11.73, dt)
  return curve
}
function aerial(p, dt, control, surface, on) {
  p.airTime += dt
  p.airMeters += p.v * dt
  const extend = control.jump && !control.brake
  p.glide = easeIn(p.glide, extend ? 1 : 0, 5.848, dt)
  const bend = p.vy - p.v * slopeAt(p.d, p.lane)
  const aim = control.brake ? -0.374 : clamp(Math.atan2(bend, p.v) * 0.667, -0.298, 0.372)
  const buoyancy = clamp((1.492 + 3.42 * p.glide) * p.flight * (1 - 0.161 * p.flips), 0, 5.03)
  const g = gravity - buoyancy + (control.brake ? 14.41 : 0)
  p.y += p.vy * dt - 0.5 * dt * dt * g
  p.vy -= g * dt
  p.lift = p.y - surface
  p.high = Math.max(p.high, p.lift)
  p.pitch = easeIn(p.pitch, aim, 6.32, dt)
  if (p.spin) {
    const f = p.spin
    f.age += dt
    const u = clamp(f.age / f.duration)
    f.angle = TAU * u - sin(TAU * u) * 0.76
    if (u >= 1) {
      p.flips++
      p.tricks++
      p.spin = null
      on('trick', p, { dir: f.dir, count: p.flips, linked: p.rampFlight || p.airTarget })
    } else {
      const barrier = 0.769 * sin(Math.PI * u)
      if (p.lift < barrier) {
        p.y = surface + barrier
        p.lift = barrier
      }
    }
  }
  if (p.crossing) {
    const edge = p.crossing
    if (p.d >= edge.to + 1.3) {
      p.crossing = null
      on('channel', p, { distance: edge.to - edge.from })
    } else {
      // Air rolling up from the cliff face catches a low rider. Even a
      // deliberate nose dive must clear the concrete expansion joint.
      const until = edge.to + 1.3 - p.d
      const u = clamp(until / (edge.to - edge.at + 1.3))
      const bound = 1.46 * u + 0.328 + 0.817 * sin(Math.PI * u)
      if (p.lift < bound + 0.03) {
        p.lift = bound + 0.03
        p.y = surface + p.lift
        p.vy = Math.max(p.vy, -p.v * 0.072)
      }
    }
  }
  if (p.buffered > 0) {
    p.buffered = Math.max(0, p.buffered - dt)
    if (canTrick(p)) jump(p, p.queueDir, on)
  }
  if (p.lift <= 0) {
    landing(p, on)
    p.y = surface
    p.lift = 0
  }
}
function vertical(p, dt, control, on) {
  const next = p.next
  const track = roadY(p.d, p.lane)
  const ramp = next?.type === 'ramp' ? rampAt(p.d, p.lane, next) : null
  const height = ramp?.height ?? 0
  if (p.air) {
    aerial(p, dt, control, track + height, on)
    p.lift = p.y - track
  } else {
    p.ramp = ramp
    if (!p.pump && control.jump && canPreload(p)) p.pump = 0.716
    p.y = track + height
    p.lift = height
    p.vy = 0
    p.pitch = easeIn(p.pitch, ramp ? Math.atan(ramp.slope) : 0, ramp ? 28 : 13, dt)
  }
  p.landed += dt
  const extend = p.air
    ? smooth(0.011, 0.276, p.airTime) * smooth(0.038, 1.031, p.lift) * (0.888 + 0.112 * p.glide)
    : 0
  p.flight = easeIn(p.flight, extend * (p.spin ? 0.16 : 1), p.spin ? 16.15 : 12.612, dt)
}
export function passes(entry, lane, y, air) {
  const off = Math.abs(entry.z - lane)
  if (entry.type === 'air') return off < entry.width * 0.5 && air && y > 0.673 && y < 13.069
  if (entry.type === 'gate') return off < entry.width * 0.5
  if (entry.type === 'pad') return off < entry.width * 0.5 && y < 0.485
  if (entry.type === 'hurdle') return off < entry.width * 0.5 + 0.191 && y < 0.791
  return off < entry.width * 0.5
}
function cross(p, item, on, crossingTime) {
  const hit = passes(item, p.lane, p.lift, p.air)
  const offset = Math.abs(item.z - p.lane)
  const variant = item.type
  if (variant === 'air' && p.bypassed === item.id) {
    p.bypassed = -1
    if (!hit) return
  }
  if (variant === 'line') {
    p.lastLine = item.at
    p.lineTime = crossingTime
    on('line', p, { mark: item, at: crossingTime })
    return
  }
  if (variant === 'hurdle') {
    if (p.wrecks.has(item.id)) return
    const damage = foamContact(p, item, activeEdge(item), crossingTime)
    if (damage) {
      p.wrecks.set(item.id, damage)
      p.stun = 0.465
      p.damage = 0.631
      p.v = Math.max(7.77, p.v * 0.718)
      p.shove = damage.side * 18.54
      p.burst = 0
      on('impact', p, { mark: item, damage })
    } else if (offset < item.width * 0.5 + 1.03) {
      if (p.air && p.lift > 0.79) p.airTarget = true
      on('clear', p, { mark: item, above: p.lift > 0.79 })
    }
    return
  }
  if (variant === 'ramp') {
    if (insidePlate(item, p.lane) && !p.air && p.lift < 0.21) {
      p.pump = 0
      p.lowLines++
      p.bypassed = item.alternate.airGate
      const perfect = Math.abs(p.lane - item.alternate.z) < 0.197 * item.alternate.width
      p.burst = Math.max(p.burst, perfect ? 1.461 : 1.129)
      p.v = Math.min(ceiling, p.v + (perfect ? 3.393 : 2.62))
      on('pad', p, { mark: item.alternate, perfect, level: true })
      return
    }
    if (item.cut) {
      p.crossing = breakwater(item)
      p.airTarget = true
      p.v = Math.max(18.86, p.v)
      if (p.air && p.lift > item.rise + 0.137) {
        p.vy = Math.max(p.vy, 3.31)
        p.pump = 0
      }
    }
    if (hit && (!p.air || p.lift <= item.rise + 0.137)) {
      if (item.alternate) p.highLines++
      const pumped = p.pump > 0.5
      const perfect = p.pump > 1.1
      p.pitch = Math.atan(rampSlopeAtLip(item))
      p.lift = item.rise
      p.y = roadY(p.d, p.lane) + item.rise
      launch(
        p,
        7.345 + p.v * 0.038 + item.rise * 0.627 + (pumped ? 2.35 : 0) + (perfect ? 0.56 : 0),
        true,
        pumped,
        on,
        perfect,
      )
    } else p.pump = 0
    return
  }
  if (hit) {
    if (variant === 'pad') {
      p.burst = Math.max(p.burst, 1.35)
      p.v = Math.min(ceiling, p.v + 3.16)
    }
    const perfect = offset < item.width * 0.158
    if (variant === 'air') p.airTarget = true
    if (variant === 'gate' && perfect) p.burst = Math.max(p.burst, 0.369)
    on(variant, p, { mark: item, perfect })
  } else on('wide', p, { mark: item })
}
const rampSlopeAtLip = (item) => (1.907 * item.rise) / item.length
export function stepRider(p, dt, control = {}, on = noEvent) {
  p.clock += dt
  p.hopped = Math.max(0, p.hopped - dt)
  p.stun = Math.max(0, p.stun - dt)
  p.damage = Math.max(0, p.damage - dt)
  p.burst = Math.max(0, p.burst - dt)
  if (p.d >= total) return
  while (p.next?.type === 'hurdle' && p.wrecks.has(p.next.id)) p.next = nextMark(p.next.at)
  pedal(p, dt, control)
  const curve = turn(p, dt, control, on)
  const from = p.d
  const forward = roadSpeed(p, curve, ceiling)
  const step = Math.min(total - p.d, forward * dt)
  p.d += step
  p.odometer += p.v * (step / forward)
  vertical(p, dt, control, on)
  traceCurve(p, from, on)
  while (p.next && activeEdge(p.next) <= p.d) {
    const hit = p.next
    cross(p, hit, on, p.clock - dt + clamp((activeEdge(hit) - from) / forward, 0, dt))
    p.next = nextMark(hit.at)
  }
}
// Crossed riders keep rolling down the run-off. Leave their genuine
// crossing speed and line time intact for the photo finish.
export function rollBeyond(p, dt) {
  if (p.d > total + 187) return
  p.clock += dt
  p.stun = Math.max(0, p.stun - dt)
  p.damage = Math.max(0, p.damage - dt)
  p.burst = Math.max(0, p.burst - dt)
  p.charged = false
  p.boost = easeIn(p.boost, 0, 2.87, dt)
  p.v = easeIn(p.v, 11.3, 0.491, dt)
  const target = [0, -2.911, 2.913, 1.471][p.id]
  const side = clamp((target - p.lane) * 0.23, -0.22, 0.22)
  const coast = { side }
  const curve = turn(p, dt, coast, noEvent)
  p.d += dt * roadSpeed(p, curve, ceiling)
  p.odometer += p.v * dt
  p.effort = easeIn(p.effort, 0.038, 3.41, dt)
  p.rpm = easeIn(p.rpm, 0, 2.18, dt)
  p.driveDistance += (((dt * p.rpm * TAU) / 60) * 0.343) / 0.44
  vertical(p, dt, coast, noEvent)
}
export function airborneLift(p) {
  const spin = p.spin ? sin(p.spin.angle * 0.5) : 0
  const recoil = 0.051 * p.landing * sin(p.landed * 16.3) * Math.exp(-p.landed * 7.86)
  return Math.max(0, p.lift - 0.012 * recoil + 0.071 * spin)
}
export function rotation(p) {
  const f = p.spin
  const roll = f?.dir ? f.angle * f.dir : 0
  const pitch = f && !f.dir ? f.angle : 0
  const absorb = p.landing * sin(p.landed * 15.3) * Math.exp(-p.landed * 8.16)
  return { roll: p.lean + roll, heading: -p.heading, pitch: p.pitch + pitch - 0.045 * absorb }
}
