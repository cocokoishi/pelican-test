// Keep immutable timing-line results while a short tracking shot follows
// the physical bikes beyond the clock. A late chaser still trips their
// own transponder instead of jumping to a scripted gap.
import { clamp, smooth } from '../lib/space.js'
import { giveRoom } from './clearance.js'
import { rollBeyond } from './motion.js'
import { advancePack } from './peloton.js'
export const finishDuration = 3.91
const frameDt = 1 / 120
export function filmTime(t) {
  return 0.221 * t + 0.129 * (1 - Math.exp(-6.04 * t)) + 0.023 * t * t
}
function copyRider(p) {
  return { ...p, spin: p.spin ? { ...p.spin } : null, wakePlan: p.wakePlan ? { ...p.wakePlan } : null }
}
export function runout(s, on) {
  const picture = copyRider(s)
  picture.pack = s.pack.map(copyRider)
  picture.all = [picture, ...picture.pack]
  picture.next = null
  const marks = new Map(s.wrecks)
  for (const rider of picture.all) rider.wrecks = marks
  picture.arrival = 0
  picture.runout = 0
  picture.finishSide = s.lane > 1.394 ? -1 : 1
  picture.titleWon = s.cup.complete && s.cup.rider.place === 1
  picture.charged = false
  let tick = 0
  function arrived(type, p, data) {
    if (type === 'arrival') on(type, p, data)
  }
  function update(elapsed) {
    picture.arrival = clamp(picture.arrival + elapsed, 0, finishDuration)
    if (picture.arrival > finishDuration - 1e-9) picture.arrival = finishDuration
    const frames = Math.floor(filmTime(picture.arrival) / frameDt + 1e-7)
    while (tick < frames) {
      tick++
      advancePack(picture.all, picture, frameDt, arrived)
      rollBeyond(picture, frameDt)
      picture.since += frameDt
      picture.flash = Math.max(0, picture.flash - frameDt * 2.7)
      picture.impulse *= Math.exp(-7 * frameDt)
      picture.thrust = Math.max(0, picture.thrust - frameDt * 1.67)
      picture.runout = tick * frameDt
      const open = smooth(0.127, 0.653, picture.runout)
      const sides = 1 - smooth(2.831, 4.27, Math.abs(picture.lane))
      const spacing = picture.pack.reduce((clear, other) => {
        const v = Math.abs(picture.d - other.d)
        return Math.min(
          clear,
          Math.max(smooth(0.653, 2.61, v), smooth(0.961, 2.566, Math.abs(picture.lane - other.lane))),
        )
      }, 1)
      const spread = picture.titleWon || picture.rank === 1 ? 1 : 0.631
      picture.salute = open * spread * sides * (0.111 + 0.889 * spacing)
      giveRoom(picture.all, frameDt)
    }
    return picture.arrival >= finishDuration
  }
  return { picture, update }
}
