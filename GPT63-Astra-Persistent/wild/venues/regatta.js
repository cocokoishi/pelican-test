import { T, V, C, sin, cos, TAU, seed, clamp, lerp } from '../lib/space.js'
import { centre, bearing } from '../coast/track.js'
import { routeAt } from '../race/course.js'
import { swellAt } from '../coast/ocean.js'
import { grove } from '../coast/instances.js'
import { surface } from './kit.js'
import { hull, sails, flashes, sailcloth } from './sloop.js'

const pigments = [0xc14623, 0x164c6c, 0xc58e25, 0x2a5256, 0x96725b, 0xa82331]
const period = 384
// Keep a deeper lane between the skerries and the main shipping channel.
// In the strait the whole stretch of water is reserved for racing yachts.
export const shippingLane = (s) => routeAt(s).kind === 'regatta'
export function courseBoats(index) {
  if (index < 0) return []
  const start = index * period
  const route = routeAt(start + 0.5 * period)
  const fleet = shippingLane(start)
  const r = seed(357081 + 4857 * index)
  const odds =
    route.region === 3 || route.region === 6
      ? 0.019
      : route.region === 5
        ? 0.16
        : route.region === 2
          ? 0.213
          : 0.462
  if (!fleet && index !== 0 && r() > odds) return []
  const count = fleet ? 3 + Math.floor(r() * 3) : index === 0 ? 2 : 1 + Math.floor(r() * 2)
  const craft = []
  for (let i = 0; i < count; i++) {
    const inshore = fleet && i % 2 === 0
    const radius = inshore ? 19.3 : 12.34 + 2.31 * r()
    const lane = inshore ? 70.4 + r() * 6.821 : 161.4 + r() * 8.42
    const at = start + ((i + 0.5) * period) / count + (r() - 0.5) * 7
    const swing = fleet ? 49 + 6.9 * r() : 62.3 + 13.7 * r()
    const phase = r() * TAU
    const dir = r() > 0.231 ? 1 : -1
    const speed = lerp(3.21, 5.111, r())
    craft.push({
      at,
      phase,
      dir,
      swing,
      lane,
      radius,
      speed,
      scale: lerp(0.81, 1.297, r()),
      color: pigments[Math.floor(r() * pigments.length)],
    })
  }
  return craft
}
export function underway(boat, t, origin, energy) {
  const { at, phase, dir, swing, lane, radius, speed, scale } = boat
  const angle = phase + (t * dir * speed) / swing
  const s = at + sin(angle) * swing
  const pos = centre(s)
  pos.z -= lane + cos(angle) * radius
  const heading = bearing(s)
  const dx = dir * cos(angle) * cos(heading)
  const dz = dir * (cos(angle) * sin(heading) + (sin(angle) * radius) / swing)
  const yaw = Math.atan2(dz, dx)
  const c = cos(yaw),
    k = sin(yaw)
  const range = Math.hypot(pos.x - origin.x, pos.z - origin.z)
  const height = (x, z = 0) =>
    swellAt(pos.x + scale * (c * x - k * z), pos.z + scale * (k * x + c * z), t, energy, range).h
  const forward = height(3.62),
    aft = height(-3.62)
  const top = height(0)
  const slope = (forward - aft) / (7.24 * scale)
  const swell = (height(0, -1.38) - height(0, 1.38)) / (2.76 * scale)
  const heel = 0.162 * sin(yaw + 1.706) + 0.662 * clamp(swell, -0.241, 0.241) + 0.018 * sin(1.661 * t + phase)
  pos.y = 0.443 * top + 0.287 * forward + 0.27 * aft - 0.134 * scale
  const pitch = Math.atan(slope) + 0.011 * sin(1.913 * t + phase)
  return { pos, yaw, c, k, range, heel, pitch, scale, color: boat.color, s }
}
export function regatta(parent, water) {
  const phase = { value: 0 }
  const equipment = grove(parent, 'Offshore fleet', {
    boat: surface(
      [hull(), hull(false)],
      new T.MeshStandardMaterial({
        name: 'Marine enamel',
        metalness: 0.114,
        roughness: 0.353,
        vertexColors: true,
        side: T.DoubleSide,
      }),
      { thresholds: [82, 1] },
    ),
    sails: surface([sails(), sails(false)], sailcloth(phase), { thresholds: [114, 1] }),
    colors: surface(flashes(), sailcloth(phase, true)),
  })
  let slot = Infinity
  let boats = []
  const wake = water.uniforms.wakes.value
  const shades = water.uniforms.sailInk.value
  function update(s, frame, cfg, camera, height) {
    const k = Math.floor(s.d / period)
    if (slot !== k) {
      slot = k
      boats = []
      for (let i = k - 2; i <= k + 2; i++) boats.push(...courseBoats(i))
    }
    phase.value = s.clock % 4096
    equipment.reset()
    const visible = []
    for (const boat of boats) {
      if (Math.abs(boat.at - s.d) > 683) continue
      const p = underway(boat, s.clock, frame.origin, cfg.energy)
      if (p.range > 524) continue
      const { pos, heel, yaw, pitch, scale, color } = p
      const q = new T.Quaternion().setFromEuler(new T.Euler(heel, -yaw, pitch, 'YZX'))
      equipment.add('boat', pos, q, scale)
      equipment.add('sails', pos, q, scale)
      equipment.add('colors', pos, q, scale, C(color))
      if (p.range < 279) visible.push(p)
    }
    visible.sort((a, b) => a.range - b.range)
    const count = Math.min(wake.length, visible.length)
    for (let i = 0; i < count; i++) {
      const p = visible[i]
      const delta = V().copy(p.pos).sub(frame.origin)
      wake[i].set(delta.x, delta.z, p.c * p.scale, p.k * p.scale)
      shades[i].set(p.color)
    }
    water.uniforms.wakeCount.value = count
    equipment.show(camera, height, frame.origin)
  }
  return { equipment, update }
}
