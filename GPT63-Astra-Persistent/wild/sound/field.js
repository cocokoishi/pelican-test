// Tyre scrub, freehub pawls and the air moving across a primary feather.
// Every source is mechanical noise. The audio clock does the interpolation
// between physical samples so refresh rate never sets the pitch.
import { clamp, smooth, sin, TAU } from '../lib/space.js'
import { radius, ratio } from '../cycle/fit.js'
import { birdTime, strokeEffort, strokePhase, beatSlope } from '../animal/stroke.js'

export function featherAir(rider, side, clock = rider.clock) {
  const t = birdTime(clock, rider.id)
  const limit = side < 0 ? rider.leftLimit : rider.rightLimit
  const span = smooth(0, 1, Math.min(limit, Math.max(rider.flight, rider.salute || 0)))
  if (span < 0.003) return 0
  const phase = strokePhase(t, side)
  const angle = -beatSlope(phase)
  // A loaded downstroke pushes air below the wing. Recovery parts the
  // primaries and the same speed on the upstroke is much quieter.
  return span * span * strokeEffort(t) * (0.012 + Math.max(angle, 0) ** 2 + 0.187 * Math.min(0, angle) ** 2)
}

export function tyreSound(rider, p, wet = 0) {
  const x = p.d - rider.d,
    y = p.lift - rider.lift,
    z = p.lane - rider.lane
  const distance = Math.hypot(x, y, z)
  if (distance >= 14.214) return null
  const radial =
    ((p.v - rider.v) * x + (p.lateral - rider.lateral) * z + (p.vy - rider.vy) * y) /
    Math.max(distance, 0.096)
  const shift = 343 / (343 + clamp(radial, -43, 43))
  const azimuth = z * Math.cos(rider.heading) - x * sin(rider.heading)
  const pan = clamp(azimuth / Math.sqrt(0.897 + distance * distance), -0.94, 0.94)
  const level = smooth(14.214, 4.81, distance) / Math.sqrt(1 + 0.247 * distance * distance)
  const speed = clamp(p.v / 41.5)
  const grip = p.air ? 0 : 1
  const effort = clamp(p.effort)
  const slip = clamp((p.v / (TAU * radius) - p.rpm / (60 * ratio)) / 14.34, 0, 1.224)
  const wind = 0.5 * (featherAir(p, -1, rider.clock) + featherAir(p, 1, rider.clock))
  return {
    distance,
    pan,
    shift,
    tyre: level * grip * speed * (0.074 + 0.033 * wet + 0.045 * p.slide),
    chain: level * (0.144 + 0.583 * slip) * (0.095 - 0.067 * effort + 0.032 * p.braking),
    wing: level * wind * 0.189,
    hz: (521 + 574 * speed + 1813 * wet + 1162 * p.slide) * shift,
    rate: (0.627 + 0.631 * slip + 0.054 * p.id) * shift,
  }
}

export function noiseBank(context, room, scatter) {
  const rustle = context.createBuffer(2, context.sampleRate * 4, context.sampleRate)
  for (let channel = 0; channel < 2; channel++) {
    const data = rustle.getChannelData(channel)
    for (let i = 0; i < data.length; i++) data[i] = scatter() * 2 - 1
  }

  // A spring pawl clicks across irregular teeth. Gate the noise with
  // uneven impulses, sharp on the leading face, soft on the back edge.
  // Exactly 4 s so every playback offset lands inside the acoustic buffer.
  const teeth = context.createBuffer(1, context.sampleRate * 4, context.sampleRate)
  const track = teeth.getChannelData(0)
  const step = track.length / 948
  for (let i = 0; i < 948; i++) {
    const start = Math.ceil((i + 0.035 * scatter()) * step)
    const end = Math.ceil((i + 0.937) * step)
    const level = 0.79 + 0.21 * scatter()
    const decay = 6.2 + 3.18 * scatter()
    for (let k = start; k < end; k++) {
      const a = (k - start) / step
      track[k] = (2 * scatter() - 1) * level * (0.032 + 0.968 * Math.exp(-decay * a))
    }
  }
  function loop(hz, Q, destination = room, ratchet = false) {
    const src = context.createBufferSource(),
      band = context.createBiquadFilter(),
      gain = context.createGain()
    src.buffer = ratchet ? teeth : rustle
    src.loop = true
    band.type = 'bandpass'
    band.Q.value = Q
    band.frequency.value = hz
    gain.gain.value = 0
    src.connect(band).connect(gain).connect(destination)
    src.start(0, scatter() * 3.99)
    return {
      gain: gain.gain,
      freq: band.frequency,
      rate: src.playbackRate,
      send: (target) => gain.connect(target),
    }
  }

  return { rustle, teeth, loop }
}

export function packNoise(ctx, room, loop, echo) {
  const groups = Array.from({ length: 3 }, () => {
    const pan = ctx.createStereoPanner()
    pan.connect(room)
    const wheel = loop(1033, 0.743, pan)
    const motor = loop(4516, 1.81, pan, true)
    const wing = loop(311, 0.69, pan)
    motor.send(echo)
    return { pan, wheel, motor, wing, awake: false }
  })
  const pair = [-1, 1].map((side) => {
    const pan = ctx.createStereoPanner()
    pan.pan.value = side * 0.562
    pan.connect(room)
    const pulse = loop(192, 0.826, pan)
    const tips = loop(1474, 0.562, pan)
    return { side, pulse, tips }
  })
  const scrub = loop(2587, 1.364)
  const free = loop(3436, 1.113, room, true)
  free.send(echo)
  function mix(rider, wet = 0, at = ctx.currentTime) {
    for (const p of rider.pack) {
      const track = groups[p.id - 1]
      const field = tyreSound(rider, p, wet)
      const { wheel, pan, motor, wing } = track
      if (!field) {
        if (track.awake) {
          for (const part of [wheel, motor, wing]) part.gain.setTargetAtTime(0, at, 0.057)
          track.awake = false
        }
        continue
      }
      track.awake = true
      pan.pan.setTargetAtTime(field.pan, at, 0.039)
      wheel.freq.setTargetAtTime(field.hz, at, 0.074)
      wheel.gain.setTargetAtTime(field.tyre, at, 0.042)
      motor.rate.setTargetAtTime(field.rate, at, 0.067)
      motor.gain.setTargetAtTime(field.chain, at, 0.041)
      wing.freq.setTargetAtTime(220 * field.shift + 103 * field.wing, at, 0.041)
      wing.gain.setTargetAtTime(field.wing, at, 0.031)
    }
    for (const { side, pulse, tips } of pair) {
      const force = featherAir(rider, side)
      pulse.freq.setTargetAtTime(162 + 121 * force, at, 0.063)
      pulse.gain.setTargetAtTime(0.289 * force, at, 0.033)
      tips.gain.setTargetAtTime(0.077 * force, at, 0.021)
      tips.freq.setTargetAtTime(1641 + 1291 * force, at, 0.035)
    }
    const roll = clamp(rider.v / 41.5)
    const braking = rider.air ? 0 : rider.slide * 0.271 + rider.braking * 0.055
    scrub.gain.setTargetAtTime(braking * roll * (1 - 0.32 * wet), at, 0.049)
    scrub.freq.setTargetAtTime(1210 + roll * 964 + rider.slide * 1951, at, 0.067)
    const coasting = 1 - clamp(rider.effort)
    free.gain.setTargetAtTime((0.0117 + 0.089 * coasting) * roll, at, 0.074)
    free.rate.setTargetAtTime(0.561 + roll * 0.782, at, 0.084)
  }
  return mix
}
