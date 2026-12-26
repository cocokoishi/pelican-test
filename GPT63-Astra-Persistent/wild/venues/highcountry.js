// The tents, stone terraces and waterfalls claim a footprint before
// individual trees are planted. Sites are reproducible across restarts.
import { V, T, PI, seed, signed, axisY } from '../lib/space.js'
import { track } from '../coast/track.js'
import { terrainContact } from '../coast/terrain.js'
import { landform } from '../coast/headlands.js'
import { coveAt } from '../race/lines.js'
import { routeAt, LEG } from '../race/course.js'
import { nearestCrossing } from './viaduct.js'
import { cell, frontage } from './survey.js'

const program = {
  maple: ['forest', 'camp', 'forest', 'falls', 'forest', 'forest', 'forest'],
  tent: ['camp', 'forest', 'camp', 'camp', 'forest', 'falls', 'forest', 'camp', 'forest'],
  falls: ['falls', 'forest', 'falls', 'forest', 'camp', 'falls', 'forest'],
  sakura: ['gate', 'forest', 'forest', 'pagoda', 'forest', 'gate', 'forest', 'forest', 'forest'],
  pagoda: ['pagoda', 'forest', 'gate', 'forest', 'forest', 'pagoda', 'forest', 'forest'],
  dome: ['scope', 'forest', 'forest', 'forest', 'gate', 'forest', 'forest', 'forest', 'forest'],
  aurora: ['forest', 'scope', 'forest', 'forest', 'forest', 'forest', 'forest', 'forest'],
}
const specs = {
  // Half width, half depth and preferred setback from the shoulder.
  camp: [9.717, 4.147, 8.483],
  falls: [17.111, 9.627, 13.316],
  gate: [6.921, 6.034, 8.361],
  pagoda: [9.017, 10.362, 16.819],
  scope: [10.96, 10.96, 19.171],
}
const cache = new Map()
function stake(index, kind) {
  const r = seed(636893 + index * 452941)
  const width = specs[kind][0]
  const depth = specs[kind][1]
  const scale = kind === 'falls' ? 0.763 + 0.544 * r() : 0.882 + 0.231 * r()
  const roadBase = index * frontage
  const first = roadBase + 109 + 97 * r()
  const trial =
    kind === 'falls' || (kind === 'scope' && index % 2) || (kind === 'pagoda' && index % 3 === 2) ? 1 : -1
  for (let i = 0; i < 11; i++) {
    const side = i < 8 ? trial : -trial
    const at = i === 0 ? first : roadBase + 42 + r() * (frontage - 84)
    const behind = at - width * scale,
      ahead = at + width * scale
    if (Math.abs((nearestCrossing(at)?.at ?? -9000) - at) < width * scale + 48) continue
    if (coveAt(at) || coveAt(behind) || coveAt(ahead)) continue
    if (side < 0 && [at, behind, ahead].some((s) => landform(s).shelf < 0.86)) continue
    const frame = track(at)
    const distance = specs[kind][2] * scale + 1.171 + 2.673 * r()
    const yaw = -frame.yaw + (side === 1 ? PI : 0) + 0.031 * signed(r)
    const turn = new T.Quaternion().setFromAxisAngle(axisY, yaw)
    const center = terrainContact(at, distance, side)
    let top = -Infinity,
      bottom = Infinity
    for (const dx of [-0.867, -0.46, 0, 0.46, 0.867])
      for (const dz of [-0.771, 0, 0.771]) {
        const p = terrainContact(at + dx * scale * width, distance + dz * depth * scale, side)
        top = Math.max(top, p.y)
        bottom = Math.min(bottom, p.y)
      }
    const base = center.clone()
    if (kind === 'camp') {
      if (top - bottom > 4.876 && i < 10) continue
      base.y = top + 0.424
    } else if (kind === 'falls') {
      base.y = terrainContact(at, distance - 0.71 * depth * scale, side).y + 1.024
    } else {
      base.y = top + (kind === 'gate' ? 0.271 : 1.196)
      if (top - bottom > 9.1 && i < 10) continue
    }
    const reach = width * scale
    return {
      index,
      kind,
      at,
      side,
      distance,
      turn,
      base,
      scale,
      yaw,
      width: reach,
      depth: depth * scale,
      ridge: top,
      span: V(scale, scale, scale),
      variant: Math.floor(3 * r()),
      seed: Math.floor(17973 * r()),
      route: routeAt(at),
    }
  }
  return null
}
export function highSite(index) {
  const route = routeAt(frontage * (index + 0.5))
  const list = program[route.kind]
  if (!list) return null
  if (cache.has(index)) return cache.get(index)
  const k = index % (LEG / frontage)
  const key = list[(k + Math.floor(k / list.length) * 3) % list.length]
  const site = key === 'forest' ? null : stake(index, key)
  cache.set(index, site)
  return site
}
export function clearing(s, distance, side, give = 0) {
  const site = highSite(cell(s))
  if (!site || site.side !== side) return false
  return Math.abs(site.at - s) < site.width + give && Math.abs(distance - site.distance) < site.depth + give
}
export function outposts(d, range = 1) {
  const k = cell(d)
  const found = []
  for (let j = k - range; j <= k + range; j++) {
    const site = highSite(j)
    if (site) found.push(site)
  }
  return found
}
export function atSite(site, x, y, z) {
  return V(x, y, z).multiplyScalar(site.scale).applyQuaternion(site.turn).add(site.base)
}
