import { places } from '../../src/sound/places.js'
import { clamp } from './space.js'

// Field ambience comes from eight original recordings in the bundle.
// Rolling noise, bearings, the brass bell and the box latch are synthesized
// at the moment of contact, so the sound follows changing road speed.
export function acoustics(book) {
  let context = null,
    room,
    air,
    road,
    paper,
    hub,
    rustle,
    wet
  let open = false,
    mute = book.preferences.muted
  let lastTick = -1,
    rattle = 0
  let serial = 436576
  function scatter() {
    serial = (Math.imul(serial, 1664525) + 1013904223) >>> 0
    return serial / 4294967296
  }
  function record() {
    if (context) return true
    try {
      context = new AudioContext({ latencyHint: 'interactive' })
    } catch {
      return false
    }
    room = context.createGain()
    room.gain.value = 0
    room.connect(context.destination)
    rustle = context.createBuffer(2, context.sampleRate * 4, context.sampleRate)
    for (let channel = 0; channel < 2; channel++) {
      const data = rustle.getChannelData(channel)
      for (let i = 0; i < data.length; i++) data[i] = scatter() * 2 - 1
    }
    air = loop(258, 0.66)
    road = loop(874, 0.69)
    wet = loop(2640, 0.89)
    hub = loop(4562, 1.43)
    paper = places(context)
    return true
  }
  function loop(hz, Q) {
    const src = context.createBufferSource(),
      band = context.createBiquadFilter(),
      gain = context.createGain()
    src.buffer = rustle
    src.loop = true
    band.type = 'bandpass'
    band.Q.value = Q
    band.frequency.value = hz
    gain.gain.value = 0
    src.connect(band).connect(gain).connect(room)
    src.start(0, scatter() * 3.99)
    return { gain: gain.gain, freq: band.frequency, rate: src.playbackRate }
  }
  function gesture() {
    if (mute) return false
    if (!record()) return false
    if (!open) {
      room.gain.setTargetAtTime(0.818, context.currentTime, 0.042)
      open = true
    }
    if (context.state !== 'running') context.resume().catch(() => {})
    return true
  }
  function active(value) {
    if (!context || open === value) return
    open = value
    room.gain.setTargetAtTime(value ? 0.818 : 0, context.currentTime, 0.043)
    if (!value) paper(null)
  }
  function partial(hz, volume, length, dt = 0) {
    if (!open) return
    const osc = context.createOscillator(),
      fade = context.createGain(),
      at = context.currentTime + dt
    osc.frequency.value = hz
    fade.gain.setValueAtTime(0.00001, at)
    fade.gain.exponentialRampToValueAtTime(volume, at + 0.0028)
    fade.gain.exponentialRampToValueAtTime(0.00001, at + length)
    osc.connect(fade).connect(room)
    osc.start(at)
    osc.stop(at + length + 0.018)
  }
  function contact(hz, volume, length, delay = 0, attack = 0.009, Q = 0.92) {
    if (!open) return
    const at = context.currentTime + delay,
      src = context.createBufferSource()
    const filter = context.createBiquadFilter(),
      level = context.createGain()
    src.buffer = rustle
    filter.type = 'bandpass'
    filter.frequency.value = hz
    filter.Q.value = Q
    level.gain.setValueAtTime(0.00001, at)
    level.gain.exponentialRampToValueAtTime(volume, at + Math.min(0.5 * length, attack))
    level.gain.exponentialRampToValueAtTime(0.00001, at + length)
    src.connect(filter).connect(level).connect(room)
    src.start(at, scatter() * (3.94 - length))
    src.stop(at + length)
  }
  function bell() {
    if (!open) return
    const modes = [
      [1273, 0.084, 1.827],
      [1285, 0.038, 1.312],
      [2041, 0.05, 0.947],
      [3430, 0.032, 0.536],
      [5214, 0.012, 0.236],
    ]
    for (const t of [0, 0.119]) {
      contact(1823, 0.115, 0.046, t, 0.0016)
      for (const [frequency, level, time] of modes) partial(frequency, (t ? 0.792 : 1) * level, time, t)
    }
  }
  function effect(type, extra = {}) {
    if (mute || !open) return
    switch (type) {
      case 'start':
      case 'bell':
        bell()
        break
      case 'send':
        contact(2253, 0.074, 0.418, 0, 0.077)
        contact(3357, 0.06, 0.327, 0.367, 0.074)
        contact(2977, 0.048, 0.216, 0.832, 0.048)
        break
      case 'delivered':
        partial(611, 0.036, 0.192)
        partial(1237, 0.019, 0.211)
        contact(1429, 0.183, 0.149, 0, 0.0025, 1.24)
        contact(429, 0.249, 0.196, 0.067, 0.00187)
        if (extra.timed) bell()
        break
      case 'wait':
        partial(1421, 0.027, 0.514)
        contact(368, 0.083, 0.091)
        break
      case 'page':
        contact(1922, 0.046, 0.206, 0, 0.042)
        break
      case 'shutter':
        contact(1831, 0.152, 0.087, 0, 0.002)
        contact(1258, 0.135, 0.096, 0.099, 0.003)
        break
      case 'gate':
        partial(1261, 0.042, 0.741)
        contact(3122, 0.063, 0.067)
        break
    }
  }
  function tick(state, enabled, look, altitude = 0) {
    if (!context) return
    const hear = enabled && !mute
    active(hear)
    if (!hear) return
    const t = context.currentTime
    if (t - lastTick < 0.034) return
    lastTick = t
    const v = Math.max(0, state.v),
      f = clamp(v / 11.6),
      land = 1 - altitude
    const wind = clamp(0.727 + (look?.energy || 1) * 0.289 + 0.162 * Math.sin(t * 0.41), 0.42, 1.39)
    paper(look?.route?.region ?? state.route.region, altitude)
    air.gain.setTargetAtTime((0.018 + 0.139 * f * f + altitude * 0.074) * wind, t, 0.109)
    air.freq.setTargetAtTime(163 + 163 * f + 84 * wind, t, 0.38)
    road.gain.setTargetAtTime(0.109 * land * f, t, 0.126)
    road.freq.setTargetAtTime(557 + 518 * f, t, 0.15)
    wet.gain.setTargetAtTime(0.072 * land * f * (look?.wet ?? 0), t, 0.102)
    hub.gain.setTargetAtTime(0.021 * land * f, t, 0.104)
    hub.rate.setTargetAtTime(0.53 + f, t, 0.094)
    if (land > 0.8 && v > 0.22 && state.odometer > rattle) {
      rattle = state.odometer + 0.723 + scatter() * 0.167
      contact(4782 + scatter() * 842, 0.009 + 0.017 * f, 0.035, 0, 0.0014)
      partial(866 + scatter() * 41, 0.00341, 0.024, 0.003)
    }
  }
  function toggle() {
    mute = !mute
    book.setPreference('muted', mute)
    if (mute) {
      active(false)
      return false
    }
    if (gesture()) return true
    mute = true
    book.setPreference('muted', mute)
    return null
  }
  function refresh() {
    mute = book.preferences.muted
    if (mute) active(false)
  }
  return {
    gesture,
    tick,
    toggle,
    refresh,
    effect,
    quiet() {
      active(false)
    },
    get muted() {
      return mute
    },
    get ready() {
      return !!context
    },
  }
}
