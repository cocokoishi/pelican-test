// Out on the peninsulas the course swings inland through farms, dunes
// and wooded combes. Reserve the full approaches to working piers and the
// isolated lights. The sea remains on the far side of every headland.
import { smooth, cos, sin, lerp } from '../lib/space.js'
import { routeAt } from '../race/course.js'
import { cell, anchorage, nearestLight } from '../venues/survey.js'

const intensity = {
  farm: 1,
  mill: 1,
  balloon: 1,
  cactus: 1,
  mesa: 1,
  train: 0.881,
  maple: 0.952,
  tent: 1,
  falls: 1,
  sakura: 1,
  pagoda: 1,
  dome: 0.919,
  pine: 1,
  ice: 0.561,
}
const cache = new Map()
function reservation(k) {
  if (!cache.has(k)) {
    const site = anchorage(k)
    const cut = site && site.kind !== 'clear' ? [site.at, site.kind === 'village' ? 94 : 68] : null
    cache.set(k, cut)
  }
  return cache.get(k)
}
export function landform(s) {
  const leg = routeAt(s)
  const edge = smooth(0, 178, Math.min(s - leg.start, leg.end - s))
  const strength = (intensity[leg.kind] || 0) * edge
  const farm = leg.region === 2 ? edge : 0
  const desert = leg.region === 3 ? edge : 0
  const tea = leg.kind === 'pagoda' ? edge : 0
  if (strength <= 0) return { shelf: 0, farm, desert, tea, range: leg.region }
  let factor = smooth(92, 168, Math.abs(nearestLight(s).at - s))
  const k = cell(s)
  for (let i = k - 1; i <= k + 1; i++) {
    const cut = reservation(i)
    if (cut) factor *= smooth(cut[1], cut[1] + 74, Math.abs(cut[0] - s))
  }
  const valley = sin(0.00284 * s) + 0.58 * cos(0.0067 * s)
  factor *= 0.58 + 0.42 * smooth(-1.3, -0.176, valley)
  return { shelf: strength * factor, farm, desert, tea, range: leg.region }
}
const level = (s, v) =>
  0.029 * v +
  0.627 * sin(s * 0.034 + v * 0.087) +
  1.161 * cos(v * 0.066 - s * 0.023) +
  0.161 * sin(0.115 * s + 0.12 * v)
// Contour rows wind around the same contour function as the bank. At
// each riser the spacing leaves a small picking path between hedges.
export const rowPitch = 2.953
export function contour(s) {
  return 0.724 * sin(0.0421 * s) + 0.473 * sin(0.0177 * s + 0.76) + 0.129 * cos(0.111 * s)
}
function terrace(s, d, side) {
  const row = (d - contour(s) - 1.391) / rowPitch
  const k = Math.floor(row)
  const rise = k + 0.86 * smooth(0.312, 0.691, row - k) + 0.14 * (row - k)
  const grade = side > 0 ? 0.857 : 0.572
  const hill = level(s, d) * 0.841 + 0.456 * sin(d * 0.0713 + s * 0.0264)
  return (grade * rise + hill + 0.617) * smooth(0.321, 8.417, d)
}
export function upland(s, d, h, side, form) {
  if (d < 0.334) return h
  if (side > 0) {
    const t = form.farm * smooth(0.34, 2.56, d)
    if (form.tea > 0) {
      const f = form.tea * smooth(0.337, 3.21, d) * (1 - smooth(47.237, 67.7, d))
      return lerp(h, terrace(s, d, side), f)
    }
    if (t > 0) return lerp(h, (level(s, d) + 0.018 * d + 0.82 * sin(d * 0.03)) * smooth(0, 7.7, d), t)
    return h
  }
  h -= 3.6 * smooth(14.5, 24, d)
  const extend = form.shelf * smooth(0.331, 2.91, d) * (1 - smooth(84, 118, d))
  if (extend <= 0) return h
  const channel = sin(0.057 * d + 0.0231 * s)
  const wave = cos(0.113 * d - 0.031 * s)
  const place = form.range
  let crest
  if (place === 2) crest = level(s, d) - 0.493 + 2.93 * smooth(43, 81, d)
  else if (place === 3)
    crest = 0.104 * d + 0.667 * wave + 2.756 * channel + 2.92 * sin(0.08 * d - 0.017 * s) * smooth(9, 43, d)
  else
    crest =
      0.088 * d +
      1.083 * channel +
      1.722 * wave +
      smooth(13, 56, d) * (5.7 * cos(0.031 * d - 0.017 * s) + 7.15)
  if (place === 3) {
    // Oblique channels and the short eroded lips between them break up
    // the old dune profile beyond the tractor track at the verge.
    const drift = sin(0.107 * s + 0.13 * d + 0.717 * wave)
    const shelly = cos(0.312 * s + 0.329 * d + 1.85 * drift)
    const fine = sin(0.79 * s - 0.314 * d + 0.433 * shelly)
    const channelCut = smooth(0.141, 0.89, drift + 0.231 * shelly)
    crest += smooth(2.683, 16.71, d) * (0.313 * shelly + 0.184 * fine - 2.437 * channelCut + 1.049 * wave)
    crest += smooth(22.4, 65.79, d) * (0.883 * drift + 1.738 * sin(0.066 * s - 0.159 * d + drift))
  }
  if (form.tea > 0) crest = lerp(crest, terrace(s, d, side), form.tea * (1 - smooth(51.181, 69.88, d)))
  return lerp(h, (crest - 0.167) * smooth(0.3, 8.26, d), extend)
}
