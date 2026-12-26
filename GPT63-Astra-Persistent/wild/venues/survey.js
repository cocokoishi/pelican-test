// A surveyed stretch is 320 metres. Each district has 60 stretches,
// landmarks, working shorelines and quiet open views between settlements.
import { V, seed, cos, signed } from '../lib/space.js'
import { track, centre } from '../coast/track.js'
import { LEG, routes, total, routeAt } from '../race/course.js'
import { firstPromontory } from '../coast/beacon.js'

export const frontage = 320
const segments = LEG / frontage
export const cell = (d) => Math.floor(d / frontage)
const patterns = {
  beacon: [
    'light',
    'boat',
    'clear',
    'shed',
    'quay',
    'clear',
    'village',
    'clear',
    'boat',
    'shed',
    'clear',
    'clear',
  ],
  regatta: ['clear', 'boat', 'shed', 'clear', 'clear', 'clear', 'boat', 'clear', 'clear', 'clear'],
  whale: ['clear', 'clear', 'keeper', 'clear', 'clear', 'clear', 'quay', 'clear', 'shed'],
  citrus: ['shed', 'clear', 'village', 'clear', 'shed', 'quay', 'village', 'boat', 'clear', 'clear'],
  village: ['village', 'quay', 'village', 'shed', 'clear', 'village', 'village', 'boat', 'quay', 'village'],
  arches: ['clear', 'quay', 'clear', 'village', 'clear', 'boat', 'clear', 'shed', 'clear', 'clear'],
  farm: ['clear', 'boat', 'clear', 'shed', 'clear', 'quay', 'clear', 'clear', 'village'],
  mill: ['shed', 'village', 'clear', 'boat', 'clear', 'clear', 'quay', 'clear'],
  balloon: ['clear', 'village', 'clear', 'shed', 'clear', 'boat', 'clear', 'clear'],
  cactus: ['clear', 'clear', 'clear', 'shed', 'clear', 'clear', 'boat', 'clear', 'clear'],
  mesa: ['clear', 'clear', 'clear', 'clear', 'boat', 'clear', 'clear', 'clear', 'shed'],
  train: ['shed', 'clear', 'quay', 'clear', 'village', 'clear', 'clear', 'boat', 'clear'],
  maple: ['boat', 'clear', 'village', 'quay', 'clear', 'shed', 'boat', 'clear', 'clear'],
  tent: ['clear', 'boat', 'clear', 'clear', 'keeper', 'clear', 'clear', 'shed', 'clear'],
  falls: ['clear', 'clear', 'quay', 'clear', 'keeper', 'clear', 'clear', 'boat'],
  sakura: ['village', 'clear', 'quay', 'clear', 'shed', 'clear', 'village', 'clear'],
  pagoda: ['clear', 'clear', 'keeper', 'clear', 'boat', 'village', 'clear', 'shed'],
  dome: ['clear', 'clear', 'quay', 'clear', 'clear', 'clear', 'keeper', 'clear'],
  pine: ['clear', 'keeper', 'clear', 'shed', 'clear', 'clear', 'clear', 'boat'],
  ice: ['quay', 'clear', 'clear', 'village', 'boat', 'quay', 'clear', 'clear', 'keeper'],
  aurora: ['clear', 'clear', 'clear', 'quay', 'clear', 'keeper', 'clear', 'clear', 'clear'],
  moon: ['clear', 'boat', 'clear', 'village', 'clear', 'clear', 'keeper', 'clear', 'quay'],
  lantern: ['quay', 'village', 'boat', 'village', 'village', 'keeper', 'clear', 'quay', 'village', 'shed'],
  home: ['keeper', 'clear', 'quay', 'clear', 'boat', 'village', 'clear', 'clear', 'shed', 'quay'],
}
// Distance from the start of each district, in metres. No tower is reused
// until the previous one is behind the atmospheric horizon.
const lighthouses = [
  [0, 1925, 5738, 10079, 14307, 18299],
  [4326, 14848],
  [1685, 9759, 17478],
  [5479],
  [488, 8627, 16885],
  [4213, 18027],
  [11717],
  [3432, 13769],
  [],
  [16893],
  [],
  [8235],
  [2126, 12534],
  [7370],
  [],
  [3487],
  [14615],
  [6917],
  [12362],
  [3160, 13844],
  [4247, 16311],
  [4253, 12645],
  [2043, 8582, 17251],
  [782, 4026, 9372, 15385, LEG - 88],
]
const paints = [0xb33e29, 0x163e4b, 0x963922, 0x27766c, 0x675447, 0x293d53]
export const lightSites = routes.flatMap((route) =>
  lighthouses[route.i].map((s, j) => {
    const at = route.start + s
    const variant = route.i * 11 + j
    if (!at) return { at: 0, shrink: 1, paint: 0xad3723, ...firstPromontory() }
    const r = seed(438411 + variant * 1923)
    const road = track(at)
    const shrink = 0.773 + r() * 0.477
    const offset = route.kind === 'regatta' ? -116 : -(61.881 + r() * 45)
    const origin = road.locate(offset)
    origin.y = 4.79 + r() * 6.73
    return {
      at,
      variant,
      origin,
      shrink,
      scale: 0.958 * shrink,
      yaw: -road.yaw + 0.36 * signed(r),
      paint: paints[Math.floor(r() * paints.length)],
    }
  }),
)
export function nearestLight(d) {
  let lo = 0,
    hi = lightSites.length
  while (lo < hi) {
    const i = (lo + hi) >> 1
    if (lightSites[i].at < d) lo = i + 1
    else hi = i
  }
  const left = lightSites[lo - 1],
    right = lightSites[lo]
  if (!left) return right
  if (!right) return left
  return d - left.at < right.at - d ? left : right
}
export function anchorage(index) {
  if (index < 0 || index * frontage >= total) return null
  const r = seed(index * 7781 + 852346)
  const local = index % segments
  const at = index * frontage + 122 + r() * 86
  const route = routeAt(at)
  const pattern = patterns[route.kind]
  const shift = Math.floor(local / pattern.length)
  let kind = pattern[(local + shift * 3) % pattern.length]
  if (kind === 'light') kind = 'keeper'
  if (index === 0 || Math.abs(nearestLight(at).at - at) < 144) kind = 'clear'
  const harbour = route.kind === 'village' || route.kind === 'lantern'
  const frost = route.region === 6
  const boat = route.kind === 'regatta'
  const setback = boat ? 27.8 : kind === 'village' ? 58.62 + r() * 22 : 32.6 + r() * 22
  const road = track(at)
  // Keep the settlement horizontal, distinct from the bank and the camber.
  const origin = centre(at)
  origin.z -= setback / Math.max(0.779, cos(road.yaw))
  origin.y = harbour ? 1.71 + r() * 1.33 : 2.072 + r() * 1.713
  const yaw = -road.yaw + 0.077 * signed(r)
  return { index, route, kind, at, origin, yaw, harbour, frost, boat }
}
export function reservedWater(d) {
  if (Math.abs(nearestLight(d).at - d) < 113) return true
  const port = anchorage(cell(d))
  return !!port && port.kind !== 'clear' && Math.abs(port.at - d) < 125
}
export function transform(site) {
  const axis = V(0, 1, 0)
  return (x, y, z) => V(x, y, z).applyAxisAngle(axis, site.yaw).add(site.origin)
}
export function shoreline(d, draw, behind = 2, forward = 2) {
  const tile = cell(d)
  for (let k = tile - behind; k <= tile + forward; k++) {
    const item = anchorage(k)
    if (item && item.kind !== 'clear') draw(item)
  }
}
