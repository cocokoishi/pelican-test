import { layout, track, hz, dt } from './road.js'
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))

function rider(c) {
  const { speed } = c
  const ground = c.road.at(0)
  const s = {
    ...ground,
    t: 0,
    tick: 0,
    x: 0,
    airtime: 0,
    landed: 0,
    up: false,
    spread: 0,
    gliding: false,
    jumps: 0,
    altitude: 0,
  }
  let takeoff,
    buffer = 0
  function step(press, held) {
    if (press) buffer = 15
    if (buffer > 0 && !s.up) {
      s.up = true
      s.airtime = 0
      s.vy += 10.13
      s.jumps++
      s.gliding = false
      takeoff = s.tick
      buffer = 0
    } else if (buffer) buffer--
    s.tick++
    s.t = s.tick / hz
    s.x = s.t * speed
    const road = c.road.at(s.x)
    s.roll = road.roll
    s.frontRoll = road.frontRoll
    s.landed = Math.max(0, s.landed - dt * 3.4)
    if (s.up) {
      const k = s.tick - takeoff
      s.airtime = k / hz
      // A deliberate downstroke provides extra lift, followed by a
      // drag-limited descent for as long as the jump control is held.
      if (k === 26 && held) {
        s.gliding = true
        s.vy += 1.95
      }
      if (!held || k > 202) s.gliding = false
      const gravity = s.gliding ? 12.91 : 23.61
      const v = s.vy - gravity * dt
      const next = s.gliding ? Math.max(-3.1, v) : v
      s.cy += 0.5 * dt * (s.vy + next)
      s.vy = next
      if (s.cy <= road.cy) {
        s.up = false
        s.landed = clamp((road.vy - s.vy) * 0.12, 0.31, 1)
        s.gliding = false
      }
    }
    s.spread += ((s.gliding ? 1 : 0) - s.spread) * (1 - Math.exp(-dt * 16))
    if (s.spread < 0.001) s.spread = 0
    if (!s.up) {
      s.cy = road.cy
      s.vy = road.vy
      s.pitch = road.pitch
      s.altitude = 0
    } else {
      s.altitude = s.cy - road.cy
      const target = clamp(0.63 * Math.atan2(s.vy, speed), -0.456, 0.495)
      const relative = clamp(target - road.pitch, -0.36 * s.altitude, 0.36 * s.altitude)
      s.pitch = road.pitch + relative
    }
    return s
  }
  return { state: s, step }
}

// Construct the stamped line in the air with the same dynamics used by
// the player. Keep the takeoff / release times independent of render rate.
function follows(r, beat) {
  const tick = r.state.tick
  const kick = beat && beat.kind !== 'T' && tick === beat.start
  const hold = beat?.kind === 'W' && tick >= beat.start && tick < beat.aim + 3
  return r.step(kick, hold)
}
export function stage(i) {
  const c = layout(i)
  c.road = track(c)
  const ref = rider(c)
  for (const beat of c.beats) {
    const points = []
    beat.x = (beat.aim * c.speed) / hz
    beat.launch = (beat.start * c.speed) / hz
    while (ref.state.tick < beat.aim) {
      const s = follows(ref, beat)
      if (s.tick >= beat.start && (s.tick - beat.start) % 6 === 0) points.push([s.x, s.cy])
    }
    beat.y = ref.state.cy
    beat.arc = points
    beat.peak = ref.state.altitude
  }
  return c
}
export function runTrail(c, demo = false) {
  const r = rider(c)
  const s = Object.assign(r.state, {
    course: c,
    demo,
    score: 0,
    index: 0,
    hits: 0,
    streak: 0,
    best: 0,
    perfect: 0,
    log: [],
    done: false,
  })
  let elapsed = 0,
    press = false,
    held = false
  function input(next) {
    if (demo || s.done) return
    if (next && !held) press = true
    held = next
  }
  function step() {
    const beat = c.beats[s.index]
    if (demo) follows(r, beat)
    else r.step(press, held)
    press = false
    if (beat && beat.aim === s.tick) {
      const miss = Math.abs(beat.y - s.cy)
      const perfect = miss <= 0.4 - 0.17 * c.level
      const success = miss <= 1.02 - 0.23 * c.level
      const award = demo ? 0 : perfect ? 100 : success ? 60 : 0
      s.log.push({ miss, perfect, success, award })
      s.score += award
      s.index++
      if (success) {
        s.hits++
        if (perfect) s.perfect++
        s.best = Math.max(++s.streak, s.best)
      } else s.streak = 0
    }
    if (s.tick === c.ticks) s.done = true
  }
  function advance(seconds) {
    if (!(seconds > 0)) return s
    elapsed = Math.min(c.duration, elapsed + seconds)
    const target = Math.floor(elapsed * hz + 1e-7)
    while (s.tick < target) step()
    return s
  }
  return { state: s, advance, input }
}
