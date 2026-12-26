import { sectorPlan } from './sectors.js'
import { sidePlate } from './fork.js'
import { clamp, seed } from '../lib/space.js'
import { splitLength, splits, routeAt, total, splitAt } from './course.js'

export const verge = 4.44
export const gateRadius = 1.303
export const timingWindow = 12.4
export const rampHeight = (u, h) => h * u * (0.093 + 0.907 * u)
export const rampSlope = (u, h, L) => (h * (0.093 + 1.814 * u)) / L

// Entries are in metres, not seconds. Each four-hundred metre phrase
// has a visual tell on the road, a choice of line and a clear exit.
// Positive transverse distances are screen-right in the chase camera.
const patterns = [
  // Fast outside switchback
  [
    [45, 'pad', -1.4],
    [118, 'gate', -2.96],
    [195, 'gate', 0.24],
    [252, 'ramp', 2.41, 3.82],
    [337, 'gate', 1.79],
  ],
  // Double chicane
  [
    [39, 'gate', -2.11],
    [93, 'hurdle', 1.17],
    [157, 'pad', -2.31],
    [244, 'hurdle', -2.81],
    [308, 'pad', 1.63],
    [367, 'gate', 2.53],
  ],
  // Long air
  [
    [49, 'gate', 1.77],
    [116, 'pad', 0.06],
    [193, 'ramp', 0, 8.56, 2.13, 15.72],
    [237, 'air', -0.37],
    [318, 'gate', -2.16],
  ],
  // Hedge hop
  [
    [38, 'pad', 1.876],
    [125, 'hurdle', 1.07],
    [211, 'hurdle', -0.19],
    [275, 'gate', -2.594],
    [339, 'gate', 0.976],
  ],
  // Wide s-turn
  [
    [53, 'gate', 2.49],
    [134, 'gate', -0.693],
    [211, 'gate', -2.728],
    [274, 'ramp', -1.052, 3.94],
    [355, 'pad', 1.737],
  ],
  // Apex
  [
    [51, 'hurdle', -1.61],
    [89, 'pad', 2.427],
    [169, 'gate', 1.52],
    [250, 'gate', -2.48],
    [313, 'hurdle', -0.367],
    [358, 'pad', 2.743],
  ],
  // Crest combo
  [
    [64, 'ramp', -0.5, 5.232],
    [103, 'air', -0.825],
    [172, 'pad', 0.043],
    [235, 'gate', 2.93],
    [302, 'gate', 0.447],
    [351, 'gate', -2.362],
  ],
  // Tight rhythm
  [
    [51, 'pad', 0],
    [107, 'gate', -2.04],
    [171, 'gate', 0.68],
    [240, 'gate', 2.784],
    [304, 'gate', 0.582],
    [362, 'pad', -1.854],
  ],
  // Double takeoff
  [
    [48, 'ramp', 1.518, 4.58],
    [138, 'gate', 1.243],
    [202, 'pad', 0.6],
    [276, 'ramp', -0.23, 6.82, 1.825, 13.97],
    [321, 'air', 0.031],
  ],
  // Shore jump
  [
    [32, 'gate', 2.361],
    [105, 'hurdle', 2.177],
    [182, 'ramp', -2.171, 3.73],
    [222, 'air', -1.152],
    [281, 'pad', 1.074],
    [352, 'gate', 2.51],
  ],
  // Breakaway
  [
    [56, 'gate', -1.073],
    [135, 'pad', 1.24],
    [214, 'pad', -0.382],
    [279, 'pad', 1.083],
    [357, 'hurdle', 0.22],
  ],
  // Fast inside line
  [
    [39, 'gate', -2.68],
    [102, 'gate', 0.185],
    [156, 'gate', 2.336],
    [225, 'hurdle', -1.31],
    [277, 'ramp', 1.281, 4.096],
    [321, 'air', 0.44],
  ],
]
const opening = [
  [36, 'pad', 0, 4.15],
  [84, 'ramp', 0, 9.19, 1.762, 13.267],
  [123, 'air', 0, 5.42],
  [187, 'gate', 1.913],
  [252, 'pad', 0.07, 3.19],
  [328, 'gate', -2.04],
  [397, 'hurdle', 0.132],
  [462, 'pad', 2.15],
  [529, 'ramp', 1.26, 6.09, 1.91, 14.05],
  [566, 'air', 0.635],
  [651, 'gate', -1.84],
  [718, 'gate', 1.28],
  [776, 'pad', 2.144],
]
const widthByType = { pad: 2.547, gate: 2 * gateRadius, air: 3.21, ramp: 4.13, hurdle: 2.553, line: 10.16 }
const slots = new Map()
export function sprint(index) {
  if (index < 0 || index >= splits) return []
  if (slots.has(index)) return slots.get(index)
  const base = index * splitLength
  const r = seed((index + 31) * 2927321)
  const leg = routeAt(base).i
  const entries = []
  const add = (offset, type, z, w = widthByType[type], rise = 1.54, length = 12.91) => {
    const id = index * 100 + entries.length
    const entry = { at: base + offset, type, z, width: w, id, split: index, rise, length }
    entries.push(entry)
  }
  if (index === 0) for (const row of opening) add(...row)
  let last = -1
  for (let j = index === 0 ? 2 : 0; j < 4; j++) {
    let choice = Math.floor(r() * patterns.length)
    if (choice === last) choice = (choice + 5) % patterns.length
    if (index === 0) choice = j === 2 ? 2 : 4
    last = choice
    const shape = patterns[choice]
    const orientation = r() < 0.5 ? -1 : 1
    const shift = (r() - 0.5) * 0.723
    const intensity = (0.902 + 0.092 * r()) * (0.966 + leg * 0.0023)
    const feature = sectorPlan(
      index,
      j,
      shape.some((q) => q[1] === 'ramp' && q[3] > 8.333),
    )
    if (feature) {
      // Preserve the remaining sections' random stream, in particular
      // the survey and timing of every full-width water launch.
      for (let k = 0; k < shape.length; k++) r()
      for (const [at, type, lane, width, rise, L] of feature.plan) {
        const span = width ?? widthByType[type]
        const edge = Math.min(3.07, 4.844 - span * 0.5)
        add(j * 400 + at, type, clamp(lane, -edge, edge), span, rise, L)
        entries.at(-1).theme = feature.kind
      }
      continue
    }
    for (const [at, type, lane, width, rise, L] of shape) {
      const offset = 400 * j + at + Math.floor(19 * r() - 9)
      if (offset > splitLength - 75) continue
      const span = width ?? widthByType[type]
      const edge = Math.min(3.02, 4.844 - span * 0.5)
      const z = clamp((lane * intensity + shift) * orientation, -edge, edge)
      add(offset, type, z, span, rise, L)
    }
  }
  add(splitLength, 'line', 0)
  // The big launch ramps span the whole carriageway. Leave the narrow
  // takeoffs optional, so a racing line can go around the outside.
  for (let i = 0; i < entries.length - 1; i++) {
    const ramp = entries[i]
    if (ramp.type !== 'ramp' || ramp.width < 8.333) continue
    ramp.z = 0
    ramp.width = 9.784
    ramp.cut = Math.min(ramp.id === 1 ? 30 : 28 + (index % 5), entries[i + 1].at - ramp.at - 6.94)
  }
  for (let i = 0; i < entries.length - 1; i++) {
    const mark = entries[i]
    if (mark.type !== 'ramp' || mark.cut || mark.id % 5 === 2) continue
    const pad = sidePlate(mark, entries[i + 1])
    if (pad) mark.alternate = pad
  }
  if (slots.size > 9) slots.delete(slots.keys().next().value)
  slots.set(index, entries)
  return entries
}
export function along(a, b) {
  const items = []
  if (b <= 0 || a > total) return items
  const from = splitAt(Math.max(0, a - 0.0001)),
    to = splitAt(b)
  for (let i = from; i <= to; i++) {
    for (const item of sprint(i)) {
      if (item.at >= a && item.at <= b) items.push(item)
    }
  }
  return items
}
export function nextMark(d) {
  const run = sprint(splitAt(d))
  for (const target of run) if (target.at > d + 0.000001) return target
  return null
}
export function rampAt(d, z, item) {
  const start = item.at - item.length
  if (d < start || d > item.at || Math.abs(z - item.z) > item.width * 0.5) return null
  const u = (d - start) / item.length
  return { height: rampHeight(u, item.rise), slope: rampSlope(u, item.rise, item.length), u }
}

// Coordinates are snapped to the asphalt's longitudinal sample grid.
const snap = (d) => (Math.round((d * 7) / 3) * 3) / 7
export function breakwater(mark) {
  if (!mark?.cut) return null
  return { from: snap(mark.at + 0.703), to: snap(mark.at + mark.cut), at: mark.at }
}
const coves = new Map()
export function passages(index) {
  if (coves.has(index)) return coves.get(index)
  const gaps = sprint(index)
    .filter((m) => m.cut)
    .map(breakwater)
  coves.set(index, gaps)
  return gaps
}
export function coveAt(d) {
  if (d < 0 || d >= total) return null
  for (const piece of passages(splitAt(d))) {
    if (d >= piece.from - 13.3 && d <= piece.to + 12.8) return piece
  }
  return null
}
export function inChannel(d) {
  const cut = coveAt(d)
  return cut && d >= cut.from && d < cut.to
}
