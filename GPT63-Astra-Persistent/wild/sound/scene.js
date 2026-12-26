import rail from './crossing.mp3'
import wave from './breach.mp3'
import { decodeTrack } from './decode.js'
import { clamp, smooth } from '../lib/space.js'

// The time origin of each recording is a measured transient. Jumping to a
// checkpoint or opening audio halfway through a pass seeks into that cue.
export function soundEvents(ctx, destination) {
  const events = [
    { field: 'rail', source: rail, peak: 7.971, level: 1.16 },
    { field: 'whale', source: wave, peak: 0.059, level: 0.936 },
    { field: 'dolphins', source: wave, peak: 0.067, level: 0.318, speed: 1.764 },
  ]
  const sounds = new Map()
  for (const event of events) {
    if (!sounds.has(event.source)) sounds.set(event.source, decodeTrack(ctx, event.source))
    sounds
      .get(event.source)
      .then((buffer) => (event.wave = buffer))
      .catch(() => {})
  }
  function stop(e) {
    if (e.live) {
      const t = ctx.currentTime
      e.live.volume.gain.setTargetAtTime(0, t, 0.046)
      e.live.node.stop(t + 0.19)
      e.live = null
    }
  }
  function reset() {
    for (const e of events) {
      stop(e)
      e.played = null
    }
  }
  function begin(e, pos, key) {
    if (!e.wave || pos < 0 || pos >= e.wave.duration - 0.071 || e.played === key) return
    stop(e)
    const node = ctx.createBufferSource()
    const volume = ctx.createGain()
    const pan = ctx.createStereoPanner()
    node.buffer = e.wave
    if (e.speed) node.playbackRate.value = e.speed
    const t = ctx.currentTime
    volume.gain.value = 0
    volume.gain.setTargetAtTime(e.level, t, 0.019)
    node.connect(pan).connect(volume).connect(destination)
    node.onended = () => {
      if (node === e.live?.node) e.live = null
      node.disconnect()
      volume.disconnect()
      pan.disconnect()
    }
    node.start(t, pos)
    e.live = { node, pan, volume }
    e.played = key
  }
  function update(world) {
    const now = ctx.currentTime
    let duck = 0
    for (const e of events) {
      const cue = world?.[e.field]
      if (!cue) continue
      const age = cue.age
      begin(e, age * (e.speed || 1) + e.peak, cue.index)
      if (!e.live) continue
      const train = e.field === 'rail'
      const balance = train ? clamp((age + 1.513) * 0.352, -0.861, 0.812) : -0.533
      e.live.pan.pan.setTargetAtTime(balance, now, 0.183)
      const strong = train
        ? 1 - smooth(1.26, 4.581, Math.abs(age))
        : 1 - smooth(0.944, 2.991, Math.abs(age - 0.861))
      duck = Math.max(duck, strong * (e.field === 'dolphins' ? 0.331 : 1))
    }
    return duck
  }
  return { reset, update }
}
