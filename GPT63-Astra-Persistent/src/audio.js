import { places } from './sound/places.js'
// The bell and drivetrain are procedural. Place ambience is decoded from
// the HTML's embedded audio only after the player opts in.
export function audio() {
  let ctx,
    wind,
    ambient,
    surf,
    enabled = false,
    last = -1,
    playing = false
  function init() {
    if (!ctx) {
      try {
        ctx = new AudioContext()
      } catch {
        return false
      }
      const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
      const data = buf.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      function breeze(hz) {
        const src = ctx.createBufferSource(),
          filter = ctx.createBiquadFilter(),
          gain = ctx.createGain()
        src.buffer = buf
        src.loop = true
        filter.type = 'bandpass'
        filter.frequency.value = hz
        filter.Q.value = 0.48
        gain.gain.value = 0
        src.connect(filter).connect(gain).connect(ctx.destination)
        src.start()
        return gain.gain
      }
      ambient = places(ctx)
      wind = breeze(314)
      surf = breeze(1250)
    }
    ctx.resume().catch(() => {})
    return true
  }
  function note(hz, n, d, delay) {
    const at = ctx.currentTime + delay,
      osc = ctx.createOscillator(),
      gain = ctx.createGain()
    osc.frequency.value = hz
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(n, at + 0.003)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + d)
    osc.connect(gain).connect(ctx.destination)
    osc.start(at)
    osc.stop(at + d + 0.02)
  }
  function bell() {
    if (!init()) return
    for (const dt of [0, 0.118]) {
      note(1184, 0.081, 0.98, dt)
      note(1632, 0.045, 0.64, dt)
      note(3375, 0.031, 0.376, dt)
    }
  }
  function tick(t, active, water, air = 0, region = null) {
    if (!ctx) return
    const on = enabled && active
    if (!on && !playing) return
    playing = on
    ambient(on ? region : null, air)
    wind.setTargetAtTime(on ? 0.083 + air * 0.079 + 0.019 * Math.sin(t * 0.53) : 0, ctx.currentTime, 0.26)
    surf.setTargetAtTime(on && water ? 0.026 + 0.018 * Math.sin(t * 1.1) : 0, ctx.currentTime, 0.35)
    if (on && air < 0.7 && Math.floor(t * 6) !== last) {
      last = Math.floor(t * 6)
      note(572 + Math.random() * 70, 0.005, 0.017, 0)
    }
  }
  return {
    bell,
    tick,
    get enabled() {
      return enabled
    },
    gate(perfect) {
      if (!ctx || !enabled) return
      note(perfect ? 1490 : 1022, 0.066, 0.62, 0)
      note(perfect ? 3090 : 2112, 0.019, 0.381, 0.004)
    },
    toggle() {
      if (!init()) return null
      enabled = !enabled
      return enabled
    },
  }
}
