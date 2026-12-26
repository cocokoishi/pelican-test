// A coastal pod hunts clear of working piers and rail arches. Each
// individual follows its own trajectory and launches from the displaced
// water surface. A sprint or hard brake cannot rewind the jump.
import { V, TAU, cos, sin, smooth, clamp, part, group, seed, signed } from '../lib/space.js'
import { track } from '../coast/track.js'
import { landform } from '../coast/headlands.js'
import { swellAt } from '../coast/ocean.js'
import { splitLength, splitAt, splits, routeAt } from '../race/course.js'
import { sprint } from '../race/lines.js'
import { emergence } from './humpback.js'
import { reservedWater } from './survey.js'
import { nearestCrossing } from './viaduct.js'
import { dolphinMesh, dolphinSkin } from './dolphin.js'
import { sprayBanks } from '../effects/skip.js'

const suitable = ['beacon', 'regatta', 'whale', 'arches', 'village', 'citrus', 'moon', 'home']
export const capacity = 6
const stations = new Map()
function findWater(index) {
  const start = index * splitLength
  if (index < 0 || index >= splits || !suitable.includes(routeAt(start).kind)) return null
  const r = seed(749321 + 827557 * index)
  if (index % 6 === 5) return null
  const whale = emergence(index)
  const flight = sprint(index)
    .filter((m) => m.type === 'ramp')
    .map((m) => m.at + 24)
  // A pass between the shoals. Keep the second jump of the opening sprint
  // available, and leave the first launch to the humpback.
  const choices = [...flight, ...Array.from({ length: 25 }, () => start + 138 + r() * 1287)]
  const center = choices.find((d) => {
    const aim = d + 41.67
    if (d - start < 153 || d - start > 1391) return false
    if (whale && Math.abs(whale.at - d) < 284) return false
    if (Math.abs((nearestCrossing(aim)?.at ?? -9081) - aim) < 79) return false
    return [-27, 0, 27].every((v) => !reservedWater(aim + v) && landform(aim + v).shelf < 0.08)
  })
  if (center === undefined) return null
  const at = center + 41.67
  const tangent = track(at)
  const yaw = tangent.yaw
  const swim = V(cos(yaw), 0, sin(yaw))
  const bank = V(-sin(yaw), 0, cos(yaw))
  const count = 4 + Math.floor(2.9999 * r())
  const individuals = []
  const reverse = index % 4 === 3
  for (let j = 0; j < count; j++) {
    const lane = -18.71 - (j % 3) * 4.091 - 0.47 * signed(r)
    const dx = ((j % 3) - 1) * 4.813 + (j < 3 ? -6.29 : 6.29) + signed(r) * 0.763
    const pos = tangent.origin.clone().addScaledVector(bank, lane).addScaledVector(swim, dx)
    pos.y = 0
    const yawJump = yaw + 0.071 * signed(r) + (reverse ? Math.PI : 0)
    const axis = V(cos(yawJump), 0, sin(yawJump))
    const size = 0.947 + 0.331 * r() - (j === count - 1 ? 0.313 : 0)
    const rise = 1.183 + r() * 0.934 + (j === 1 ? 1.181 : 0)
    const speed = 7.61 + r() * 1.307
    const delay = (j % 3) * 0.211 + (j < 3 ? -0.492 : 0.211) + 0.071 * signed(r)
    const start = Math.sqrt((2 * rise) / 9.81)
    individuals.push({ j, axis, pos, yaw: yawJump, delay, size, rise, speed, phase: TAU * r(), start })
  }
  return { index, at: center, individuals }
}
export function podAt(index) {
  if (!stations.has(index)) stations.set(index, findWater(index))
  return stations.get(index)
}
// Calculate entry and re-entry by intersecting the airborne centre with
// the local swell. The flukes stay submerged after the body clears it.
function pulseAt(b, epoch, t, energy) {
  const p = b.pos.clone().addScaledVector(b.axis, b.speed * t)
  p.y = swellAt(p.x, p.z, epoch + t, energy, 38).h
  return p
}
export function launchPod(site, clock, energy = 1) {
  return site.individuals.map((b) => {
    const epoch = clock + b.delay
    const base = pulseAt(b, epoch, -b.start, energy).y
    const at = (t) => b.pos.clone().addScaledVector(b.axis, b.speed * t)
    let below = 1.313,
      above = 0
    for (let k = 0; k < 18; k++) {
      const t = 0.5 * (below + above)
      const level = pulseAt(b, epoch, t, energy).y
      if (base + b.rise - 4.905 * t * t > level) above = t
      else below = t
    }
    const exit = 0.5 * (below + above)
    const first = at(-b.start),
      last = at(exit)
    first.y = base
    last.y = base + b.rise - 4.905 * exit * exit
    return { ...b, base, epoch, exit, first, last }
  })
}
export function dolphinPose(b, clock) {
  const age = clock - b.epoch
  const visible = age > -b.start - 0.5 && age < b.exit + 0.59
  const a = clamp(age, -1.61, 1.61)
  const p = b.pos.clone().addScaledVector(b.axis, b.speed * a)
  p.y = b.base + b.rise - 4.905 * a * a
  const rate = -9.81 * a
  const pitch = Math.atan2(rate, b.speed)
  const bank = 0.071 * sin(b.phase - a * 2.34) + 0.142 * sin(2.917 * a)
  const sway = 0.091 * sin(b.phase + 6.171 * a)
  const flight = smooth(-b.start - 0.07, -b.start + 0.29, a) * smooth(b.exit + 0.06, b.exit - 0.36, a)
  const flex = 0.87 * cos(8.115 * a + b.phase) * (1 - flight) + flight * (0.314 + 0.453 * cos(3.756 * a))
  return { age, p, pitch, bank, yaw: -b.yaw + sway * 0.144, flex, visible }
}
export function porpoising(scene, sea) {
  const root = group(scene, 'Coastal pod')
  let last = -1,
    site = null,
    school = null,
    previousD = -172,
    previousT = -1
  const bodies = []
  const foam = sea.uniforms.splashMarks.value
  let sprinkle
  function model() {
    if (bodies.length) return
    const g = dolphinMesh(),
      m = dolphinSkin()
    for (let j = 0; j < capacity; j++) {
      const member = part(root, 'Bottlenose ' + j, g, m, 0, 0, 0, false)
      member.visible = false
      member.receiveShadow = false
      bodies.push(member)
    }
    sprinkle = sprayBanks(root, capacity * 2)
  }
  function update(s, pose, cfg) {
    const index = splitAt(s.d)
    const restart =
      s.clock < previousT || s.d + 0.1 < previousD || s.d - previousD > 61 || s.clock - previousT > 1.057
    previousD = s.d
    previousT = s.clock
    if (index !== last || restart) {
      site = podAt(index)
      last = index
      school = null
    }
    sea.uniforms.splashCount.value = 0
    root.visible = false
    if (!site || site.at - s.d > 173 || s.d - site.at > 187) return
    model()
    const eta = (site.at - s.d) / Math.max(12.87, s.v)
    if (!school && eta <= 2.16) school = launchPod(site, s.clock + eta, cfg.energy)
    if (!school) return
    const origin = pose.origin
    for (const body of bodies) body.visible = false
    let count = 0,
      visible = false
    sprinkle.clear()
    for (const b of school) {
      const member = bodies[b.j]
      const { p, age, pitch, bank, yaw, visible: high, flex } = dolphinPose(b, s.clock)
      member.visible = high
      if (high) {
        member.position.copy(p).sub(origin)
        member.rotation.set(bank, yaw, pitch, 'YZX')
        member.scale.setScalar(b.size)
        member.morphTargetInfluences[0] = Math.max(0, -flex)
        member.morphTargetInfluences[1] = Math.max(0, flex)
        visible = true
      }
      for (let j = 0; j < 2; j++) {
        const splash = age + (j === 0 ? b.start : -b.exit)
        if (splash < -0.134 || splash > 2.19) continue
        const point = j === 0 ? b.first : b.last
        const local = point.clone().sub(origin)
        const power = b.size * (j === 0 ? 0.796 : 1)
        foam[count++].set(local.x, local.z, splash, power)
        sprinkle.contact(2 * b.j + j, local, splash, power, cfg.dark)
        visible = true
      }
    }
    root.visible = visible
    sea.uniforms.splashCount.value = count
    const first = school[1]
    return visible ? { index, age: s.clock - first.epoch - first.exit } : null
  }
  return {
    root,
    bodies,
    update,
    get active() {
      return school
    },
  }
}
