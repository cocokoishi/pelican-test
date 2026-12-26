// Breakaway foam blocks clipping together across a lane. Approach distances
// are measured to the first tyre contact rather than the crank spindle.
import { axle, radius } from '../cycle/fit.js'
import { clamp, cos, sin, TAU } from '../lib/space.js'
export const padCount = 6
export const settled = 3.12
export const frontEdge = axle + radius + 0.155
export const unitHeight = 0.345
export function activeEdge(mark) {
  return mark.type === 'hurdle' ? mark.at - frontEdge : mark.at
}
export function foamContact(p, mark, progress, time) {
  const limit = mark.width * 0.5
  const x = p.lane - mark.z + axle * sin(p.heading)
  const offset = Math.abs(x)
  // The tyres, two beacon lenses and the low skirt have distinct clearances.
  const beacon = Math.abs(offset - 0.416 * mark.width) < 0.092
  const height = beacon ? 0.88 : 0.721
  const leading = p.lift + axle * sin(p.pitch)
  const clip = offset < limit + 0.115 && leading < height
  if (!clip) return null
  return {
    who: p.id,
    clock: time,
    along: progress,
    z: x,
    speed: p.v,
    at: mark.at,
    id: mark.id,
    width: mark.width,
    side: x >= 0 ? 1 : -1,
  }
}
export function partCentre(width, k) {
  return width * ((k + 0.5) / padCount - 0.5)
}
// Integrate a short flight, followed by smaller bounces with a fixed
// coefficient of restitution. Horizontal friction persists across bounces.
export function rebound(age, up) {
  let time = age
  for (let b = 0; b < 4; b++) {
    const period = (2 * up) / 9.81
    if (time <= period) return [Math.max(0, time * (up - 4.905 * time)), b]
    time -= period
    up *= 0.381
  }
  return [0, 4]
}
export function pieceMotion(hit, k, seconds) {
  const t = clamp(seconds, 0, settled)
  const center = partCentre(hit.width, k)
  const difference = center - hit.z
  const direct = Math.exp(-2.19 * difference * difference)
  const side = difference >= 0 ? 1 : -1
  const surge = clamp(hit.speed / 33, 0.4, 1.28)
  const along = hit.speed * (0.221 + 0.698 * direct)
  const across = side * (3.97 + surge * 6.239 + 1.768 * direct)
  const variance = 0.5 + 0.5 * sin(23.83 * k + 2.712 * hit.id)
  const up = (2.46 + 2.63 * variance + direct * 1.937) * surge
  const [bounce] = rebound(t, up)
  const drag = (1 - Math.exp(-t * 2.241)) / 2.241
  const slide = (1 - Math.exp(-t * 1.867)) / 1.867
  const lifetime = 1.572 * ((2 * up) / 9.81)
  const maximum = (1 - Math.exp(-lifetime * 1.171)) * 0.857
  const spin = (1 - Math.exp(-Math.min(t, lifetime) * 1.171)) * 0.857
  const stop = clamp((t / lifetime - 0.481) / 0.518)
  const land = stop * stop * (3 - 2 * stop)
  const settle = (rate) =>
    rate * spin + land * (Math.round((rate * maximum) / Math.PI) * Math.PI - rate * spin)
  const rx = settle(side * (0.644 + 0.57 * variance) * TAU)
  const ry = side * spin * TAU * (1.31 + 0.741 * variance)
  const rz = settle(-TAU * (1.682 - variance * 0.71))
  const floor =
    unitHeight * Math.abs(cos(rx) * cos(rz)) + 0.214 * Math.abs(sin(rx)) + 0.199 * Math.abs(cos(rx) * sin(rz))
  const y = Math.max(floor, unitHeight + bounce)
  return { x: drag * along, y, z: center + across * slide, rx, ry, rz }
}
