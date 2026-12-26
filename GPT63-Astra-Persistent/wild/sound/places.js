import surf from './surf.mp3'
import dock from './dock.mp3'
import prairie from './prairie.mp3'
import canyon from './canyon.mp3'
import brook from './brook.mp3'
import orchard from './orchard.mp3'
import snow from './snow.mp3'
import dusk from './dusk.mp3'
import { spliceLoop } from './loop.js'
const beds = [surf, dock, prairie, canyon, brook, orchard, snow, dusk]
const balance = [0.177, 0.105, 0.163, 0.118, 0.145, 0.146, 0.1, 0.14]
export function places(ctx) {
  let selected = -1,
    current = null,
    requested = 0,
    last = -1
  const cache = new Map()
  const load = async (i) => {
    const s = beds[i]
    const bytes = Uint8Array.from(atob(s.slice(s.indexOf(',') + 1)), (c) => c.charCodeAt(0))
    const source = await ctx.decodeAudioData(bytes.buffer)
    return spliceLoop(ctx, source)
  }
  function turn(i) {
    const stamp = ++requested
    const now = ctx.currentTime
    if (current) {
      const { source, gain } = current
      gain.gain.setTargetAtTime(0, now, i < 0 ? 0.062 : 0.566)
      source.stop(now + (i < 0 ? 0.48 : 3.8))
      current = null
    }
    selected = i
    if (i < 0) return
    if (!cache.has(i)) {
      if (cache.size >= 3) cache.delete(cache.keys().next().value)
      cache.set(i, load(i))
    }
    cache
      .get(i)
      .then((buffer) => {
        if (stamp !== requested) return
        const gain = ctx.createGain(),
          source = ctx.createBufferSource()
        const color = ctx.createBiquadFilter()
        source.buffer = buffer
        source.loop = true
        source.playbackRate.value = 0.973
        color.type = 'lowpass'
        color.frequency.value = 9600
        gain.gain.value = 0
        gain.gain.setTargetAtTime(balance[i], ctx.currentTime, 0.38)
        source.connect(color).connect(gain).connect(ctx.destination)
        // Stagger the sample at each new location or return visit.
        source.start(ctx.currentTime, (ctx.currentTime * 0.383 + i * 0.877) % buffer.duration)
        current = { source, color, gain }
        last = -1
      })
      .catch(() => {
        // Web Audio wind, chain and bell stay available without an MP3 decoder.
        cache.delete(i)
      })
  }
  return (region, air = 0) => {
    const i = Number.isInteger(region) && region >= 0 && region < beds.length ? region : -1
    if (i !== selected) turn(i)
    const t = ctx.currentTime
    if (!current || t - last < 0.17) return
    last = t
    // The bridge changes direction and the wind carries an irregular swell
    // of ambient detail past the rider. Airborne, the shore recedes.
    const flow = 0.738 + 0.181 * Math.sin(t * 0.226 + 1.463 * i) + 0.133 * Math.cos(t * 0.413 + i)
    const distant = 1 - 0.738 * air
    current.gain.gain.setTargetAtTime(distant * balance[i] * flow, t, 0.404)
    current.color.frequency.setTargetAtTime(2430 + flow * 9860 * distant, t, 0.73)
    current.source.playbackRate.setTargetAtTime(0.981 + 0.046 * Math.sin(t * 0.153 + i), t, 1.5)
  }
}
