import { places } from '../sound/places.js'
import { soundEvents } from '../sound/scene.js'
import { soundtrack } from '../sound/score.js'
import { clamp } from './space.js'

// Field ambience comes from eight original recordings in the bundle.
// Rolling noise, bearings, the brass bell and impacts are synthesized
// at the moment of contact, so the sound follows changing road speed.
export function acoustics(book) {
  let context = null,
    room,
    score,
    events,
    echo,
    suspend,
    air,
    road,
    coast,
    hub,
    rustle,
    shower,
    torrent,
    roar,
    spume,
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
    const ceiling = context.createDynamicsCompressor()
    ceiling.threshold.value = -4
    ceiling.knee.value = 5
    ceiling.ratio.value = 12
    ceiling.attack.value = 0.0026
    ceiling.release.value = 0.143
    room.connect(ceiling).connect(context.destination)
    rustle = context.createBuffer(2, context.sampleRate * 4, context.sampleRate)
    for (let channel = 0; channel < 2; channel++) {
      const data = rustle.getChannelData(channel)
      for (let i = 0; i < data.length; i++) data[i] = scatter() * 2 - 1
    }
    air = loop(258, 0.66)
    road = loop(874, 0.69)
    wet = loop(2640, 0.89)
    shower = loop(4136, 0.347)
    torrent = context.createStereoPanner()
    torrent.connect(room)
    roar = loop(248, 0.328, torrent)
    spume = loop(2977, 0.57, torrent)
    hub = loop(4562, 1.43)
    events = soundEvents(context, room)
    // Early reflections from the side walls and the arch. The two
    // returns are uncorrelated and the wind is less reflective than the hub.
    echo = context.createGain()
    echo.gain.value = 0
    for (const [delay, level, pan, hz] of [
      [0.053, 0.588, -0.617, 4261],
      [0.082, 0.486, 0.583, 3240],
      [0.131, 0.217, -0.076, 2340],
    ]) {
      const bounce = context.createDelay(0.31)
      bounce.delayTime.value = delay
      const low = context.createBiquadFilter()
      low.type = 'lowpass'
      low.frequency.value = hz
      const portion = context.createGain()
      portion.gain.value = level
      const side = context.createStereoPanner()
      side.pan.value = pan
      echo.connect(bounce).connect(low).connect(portion).connect(side).connect(room)
    }
    road.send(echo)
    hub.send(echo)
    const wall = context.createGain()
    wall.gain.value = 0.423
    air.send(wall)
    wall.connect(echo)
    coast = places(context, room)
    score = soundtrack(context, room, book.preferences.music)
    return true
  }
  function loop(hz, Q, destination = room) {
    const src = context.createBufferSource(),
      band = context.createBiquadFilter(),
      gain = context.createGain()
    src.buffer = rustle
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
  function gesture() {
    if (mute) return false
    if (!record()) return false
    active(true)
    if (context.state !== 'running') context.resume().catch(() => {})
    return true
  }
  function active(value) {
    if (!context || open === value) return
    open = value
    room.gain.setTargetAtTime(value ? 0.818 : 0, context.currentTime, 0.043)
    clearTimeout(suspend)
    if (!value) {
      suspend = setTimeout(() => {
        if (!open && context.state === 'running') context.suspend().catch(() => {})
      }, 250)
    } else if (context.state !== 'running') context.resume().catch(() => {})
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
  function passBy(from, to, hz, tail, volume, length) {
    const at = context.currentTime
    const src = context.createBufferSource(),
      filter = context.createBiquadFilter()
    const panner = context.createStereoPanner(),
      fade = context.createGain()
    src.buffer = rustle
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(hz, at)
    filter.frequency.exponentialRampToValueAtTime(tail, at + length)
    filter.Q.value = 0.786
    panner.pan.setValueAtTime(from, at)
    panner.pan.linearRampToValueAtTime(to, at + length)
    fade.gain.setValueAtTime(0.0001, at)
    fade.gain.exponentialRampToValueAtTime(volume, at + length * 0.217)
    fade.gain.exponentialRampToValueAtTime(0.0001, at + length)
    src.connect(filter).connect(panner).connect(fade).connect(room)
    src.start(at, scatter() * (3.91 - length))
    src.stop(at + length)
  }
  function effect(type, extra = {}) {
    if (type === 'restart') {
      events?.reset()
      rattle = 0
      return
    }
    if (mute || !open) return
    switch (type) {
      case 'line':
      case 'bell':
        bell()
        break
      case 'boost':
      case 'pad':
        passBy(-0.73, 0.74, 395, 2783, 0.226, 0.724)
        contact(137, 0.38, 0.461, 0.021, 0.043)
        partial(121, 0.052, 0.319)
        if (type === 'pad') partial(1452, 0.019, 0.428, 0.029)
        break
      case 'lift':
        contact(873, 0.103, 0.186, 0, 0.031)
        passBy(0.52, -0.32, 1182, 232, 0.211, 0.77)
        break
      case 'spin':
        passBy(extra.dir || -0.94, -(extra.dir || -0.94), 491, 1859, 0.169, 0.686)
        break
      case 'trick':
        contact(2277, 0.156, 0.163, 0, 0.019)
        partial(2154, 0.027, 0.614)
        break
      case 'touch':
        contact(136, 0.511, 0.351, 0, 0.005)
        contact(838, 0.251, 0.296, 0.015, 0.004)
        partial(81, 0.083, 0.309)
        contact(1907, 0.138, 0.173, 0.089, 0.011)
        break
      case 'salvo':
      case 'finish':
        for (const sign of [-1, 1]) {
          const when = (sign + 1) * 0.019
          contact(164, 0.41, 0.116, when, 0.004)
          contact(893, 0.37, 0.219, when + 0.017, 0.009)
          contact(6473, 0.096, 0.382, when + 0.126, 0.023)
          passBy(sign * 0.912, sign * 0.471, 1482, 4883, 0.097, 0.68)
          if (type === 'finish') {
            contact(142, 0.324, 0.237, when + 0.389, 0.009)
            contact(7124, 0.11, 0.826, when + 0.491, 0.077)
          }
        }
        break
      case 'impact':
        contact(301, 0.49, 0.631, 0, 0.004)
        contact(1231, 0.27, 0.416, 0.026, 0.012)
        partial(192, 0.076, 0.496)
        break
      case 'air':
      case 'gate':
        partial(extra.perfect ? 1593 : 1214, 0.042, 0.592)
        contact(3122, 0.062, 0.067)
        passBy(-0.48, 0.611, 1710, 440, 0.138, 0.466)
        break
      case 'pass': {
        const pan = clamp(extra.side * 0.641, -0.946, 0.946)
        const cut = extra.launch || extra.airborne || extra.close
        passBy(0.276 * pan, pan, cut ? 1869 : 1490, extra.airborne ? 376 : 201, cut ? 0.221 : 0.16, 0.448)
        if (extra.launch) {
          passBy(-pan, -0.174 * pan, 376, 2244, 0.144, 0.728)
          contact(136, 0.327, 0.529, 0.036, 0.071)
        }
        if (extra.count > 1) contact(762, 0.091, 0.344, 0.042, 0.066)
        break
      }
      case 'corner': {
        const pan = 0.836 * extra.side
        passBy(pan, -pan * 0.633, 576, 2828, 0.133, 0.673)
        contact(126, 0.321, 0.49, 0, 0.051)
        if (extra.perfect) partial(1622, 0.029, 0.42)
        break
      }
      case 'skim':
      case 'vault':
        passBy(0.742, -0.412, 1267, 219, 0.175, 0.438)
        break
      case 'shutter':
        contact(1831, 0.152, 0.087, 0, 0.002)
        contact(1258, 0.135, 0.096, 0.099, 0.003)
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
      f = clamp(v / 40.5),
      land = 1 - altitude
    echo.gain.setTargetAtTime((look?.underpass || 0) * 0.873, t, 0.044)
    const fall = look?.cascade
    torrent.pan.setTargetAtTime(fall?.pan || 0, t, 0.107)
    roar.gain.setTargetAtTime(0.427 * (fall?.gain || 0) * (0.894 + 0.074 * Math.sin(t * 1.572)), t, 0.182)
    spume.gain.setTargetAtTime(0.173 * (fall?.gain || 0) * (0.896 + 0.093 * Math.cos(t * 2.567)), t, 0.126)
    const rain = look?.rain || 0
    shower.gain.setTargetAtTime(0.137 * rain * (0.821 + 0.117 * f + 0.068 * Math.sin(t * 1.72)), t, 0.139)
    shower.freq.setTargetAtTime(3257 + 1137 * rain + 144 * Math.sin(t * 0.471), t, 0.251)
    score.update(state, altitude, events.update(look))
    const wind = clamp(0.727 + (look?.energy || 1) * 0.289 + 0.162 * Math.sin(t * 0.41), 0.42, 1.39)
    coast(look?.route?.region ?? state.route.region, altitude)
    air.gain.setTargetAtTime(
      (0.018 + 0.144 * f * f + altitude * 0.058 + state.thrust * 0.11) * wind,
      t,
      0.109,
    )
    air.freq.setTargetAtTime(163 + 163 * f + 84 * wind, t, 0.38)
    road.gain.setTargetAtTime(0.109 * land * f, t, 0.126)
    road.freq.setTargetAtTime(557 + 518 * f, t, 0.15)
    wet.gain.setTargetAtTime(0.072 * land * f * (look?.wet ?? 0), t, 0.102)
    hub.gain.setTargetAtTime(0.021 * land * f, t, 0.104)
    hub.rate.setTargetAtTime(0.53 + f, t, 0.094)
    if (land > 0.8 && v > 0.22 && state.odometer > rattle) {
      rattle = state.odometer + 1.405 + scatter() * 0.167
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
  function music() {
    const enabled = !book.preferences.music
    book.setPreference('music', enabled)
    score?.select(enabled)
    return enabled
  }
  function refresh() {
    score?.select(book.preferences.music)
    mute = book.preferences.muted
    if (mute) active(false)
  }
  return {
    gesture,
    tick,
    toggle,
    refresh,
    music,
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
