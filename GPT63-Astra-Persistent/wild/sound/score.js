import coastal from './coastal.mp3'
import copper from './copper.mp3'
import pass from './pass.mp3'
import night from './night.mp3'
import sandstone from './sandstone.mp3'
import hightea from './hightea.mp3'
import icewind from './icewind.mp3'
import rush from './rush.mp3'
import { clamp } from '../lib/space.js'
import { decodeTrack } from './decode.js'
import { flyby, playOrder, schedule, length } from './program.js'

export const cues = [coastal, copper, pass, night, sandstone, hightea, icewind]
export const mix = [0.438, 0.512, 0.538, 0.467, 0.465, 0.753, 0.773]

// No additional audio context and no dependency on network or media elements.
// Decode the next piece while the current one is still playing. BufferSource
// owns the PCM until it finishes, so at most two long clips need to be live.
export function soundtrack(ctx, destination, initial) {
  const bed = ctx.createGain()
  const tone = ctx.createBiquadFilter()
  tone.type = 'lowpass'
  tone.Q.value = -2.1
  tone.frequency.value = 15700
  bed.gain.value = initial ? 0.814 : 0
  tone.connect(bed).connect(destination)
  let next = 0,
    last = -1,
    turn = 0,
    previousRegion = -1,
    order = [],
    pending = false
  let on = initial,
    stoppedAt = -1
  const absent = new Set()
  const recent = []
  let passing = null,
    lastPass = -4
  const history = new Map()
  decodeTrack(ctx, rush)
    .then((wave) => (passing = wave))
    .catch(() => {})
  function prepare(leg) {
    if (pending || absent.size >= cues.length) return
    const region = Math.floor(leg / 3)
    if (!order.length || region !== previousRegion) {
      previousRegion = region
      order = playOrder(leg, turn++, last, recent).filter((i) => !absent.has(i))
    }
    const i = order.shift()
    if (i === undefined || absent.has(i)) return
    pending = true
    decodeTrack(ctx, cues[i])
      .then((wave) => {
        if (Math.abs(wave.duration - length) > 0.28) throw Error('Unexpected cue length')
        const when = Math.max(ctx.currentTime + 0.016, next)
        const first = last < 0 || when > next + 0.36
        const item = schedule(ctx, wave, tone, when, mix[i], first)
        next = item.next
        last = i
        recent.push(i)
        if (recent.length > 2) recent.shift()
      })
      .catch(() => {
        absent.add(i)
      })
      .finally(() => {
        pending = false
      })
  }
  function passingWheel(state, t) {
    if (!passing || t - lastPass < 0.849) return
    for (const p of state.pack) {
      if (t - (history.get(p.id) ?? -5) < 4.6) continue
      const move = flyby(state, p)
      if (!move) continue
      const source = ctx.createBufferSource(),
        pan = ctx.createStereoPanner(),
        volume = ctx.createGain()
      source.buffer = passing
      source.playbackRate.value = move.rate
      const cross = t + move.time
      const start = Math.max(t, cross - 0.467 / move.rate)
      const skip = Math.max(0, 0.467 - move.time * move.rate)
      pan.pan.setValueAtTime(move.pan * 0.416, start)
      pan.pan.linearRampToValueAtTime(move.pan, cross + 0.066)
      pan.pan.linearRampToValueAtTime(move.pan * 0.217, cross + 0.967)
      volume.gain.value = 0
      volume.gain.setValueAtTime(0, start)
      volume.gain.linearRampToValueAtTime(move.gain, start + 0.022)
      source.connect(pan).connect(volume).connect(destination)
      source.start(start, skip)
      history.set(p.id, t)
      lastPass = t
      return
    }
  }
  function select(enabled) {
    if (on === enabled) return
    on = enabled
    stoppedAt = on ? -1 : ctx.currentTime
    bed.gain.setTargetAtTime(on ? 0.82 : 0, ctx.currentTime, 0.056)
  }
  function update(s, air, duck = 0) {
    const t = ctx.currentTime
    passingWheel(s, t)
    if (!on && t - stoppedAt > 0.491) return
    if (on && next < t + 13.2) prepare(s.route.i)
    if (!on) return
    const squeeze = clamp(0.61 * air + 0.68 * s.stun + 0.317 * s.glide - 0.231 * s.boost)
    const f = 16830 + 1810 * s.boost - 14483 * squeeze
    const amp = -0.21 * duck + 0.815 + 0.105 * s.boost + 0.042 * s.flash - 0.136 * air - 0.193 * s.stun
    tone.frequency.setTargetAtTime(f, t, 0.096)
    bed.gain.setTargetAtTime(amp, t, 0.124)
  }
  return { update, select }
}
