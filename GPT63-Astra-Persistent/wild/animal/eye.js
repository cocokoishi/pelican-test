import { T, TAU, V, C, sin, cos, sqrt, lerp, smooth, max, clamp, grid, group, part } from '../lib/space.js'

// A wet cornea over a recessed iris. The eyelids slide over the corneal
// curvature. Blinking never scales the iris, pupil or reflected lights.
export function eye(parent, s, materials) {
  const holder = group(parent, s > 0 ? 'Starboard eye' : 'Port eye', 0.004, 0.0035, s * 0.0752)
  holder.rotation.y = 0.25 * s
  holder.rotation.x = -0.053 * s
  const R = 0.01195
  const cap = (r) => 0.00058 + 0.0059 * sqrt(max(0, 1 - r * r))
  const iris = new T.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.24,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.115,
    envMapIntensity: 0.96,
    specularIntensity: 0.33,
  })
  const globe = grid((r, a) => V(R * r * cos(a * TAU), R * r * sin(a * TAU) * 0.965, s * cap(r)), 54, 128, {
    flip: s < 0,
    wrapV: true,
    shade: (r, a) => {
      const v = TAU * a,
        ridge =
          0.58 * sin(91 * v + 1.2 * sin(41 * v) + r * 17) +
          0.23 * sin(197 * v + cos(r * 29)) +
          0.19 * cos(103 * v)
      const u = r + 0.013 * ridge
      const band = C(0x42110d).lerp(C(0x70261b), smooth(-1, 0.5, cos(v + 0.97)))
      band.multiplyScalar(0.692 + ridge * 0.274 - sin(v) * 0.17)
      band.lerp(C(0x200d0d), smooth(0.81, 0.927, u))
      const pupil = C(0x070606).lerp(band, smooth(0.676, 0.724, u))
      return pupil.lerp(C(0x1e1516), smooth(0.93, 0.988, r))
    },
  })
  const lens = part(holder, 'Limbal ring and crystalline eye', globe, iris)
  lens.castShadow = false
  const lids = []
  for (const up of [1, -1]) {
    const locus = (u, v, blink) => {
      const h = 2 * u - 1
      const bowl = sqrt(max(0, 1 - h * h))
      const x = h * (0.01205 + 0.01131 * v)
      const border = (up > 0 ? 0.00979 : -0.00818) * bowl
      const close = -0.00153 * bowl
      const edge = lerp(border, close, blink)
      const y =
        lerp(edge, up * bowl * (0.0169 + 0.001 * smooth(0.32, 0.73, u)), v) +
        0.00283 * h -
        0.00067 * h * h +
        0.00086 * sin(4.6 * u) +
        0.00021 * sin(13 * u)
      const radial = sqrt(x * x + y * y) / R
      const rim = 0.00027 + 0.00084 * sin(Math.pow(v, 0.597) * Math.PI)
      const z = cap(radial) + rim + 0.00021 - 0.0117 * smooth(0.29, 0.947, v)
      return V(x, y, s * z)
    }
    const g = grid((u, v) => locus(u, v, 0), 60, 14, {
      flip: s * up < 0,
      shade: (u, v) => {
        const base = C(0xc9b498).lerp(C(0x698da6), up > 0 ? 0.41 : 0.658)
        base.lerp(C(0x87a0be), 0.614 * smooth(1, 0.21, v))
        base.lerp(C(0x442928), smooth(0.17, 0.025, v))
        base.lerp(C(0xfff7ed), 0.576 * smooth(0.31, 0.1, v) * smooth(0.05, 0.141, v))
        base.multiplyScalar(0.979 + 0.129 * sin(u * 197 + v * 7) * smooth(0, 0.4, v))
        return base
      },
    })
    const closed = grid((u, v) => locus(u, v, 1), 60, 14, { flip: s * up < 0 })
    g.morphAttributes.position = [closed.attributes.position]
    g.morphAttributes.normal = [closed.attributes.normal]
    const lid = part(holder, up > 0 ? 'Upper lid' : 'Lower lid', g, materials.orbit)
    lid.castShadow = false
    lids.push(lid)
  }
  return (t, opening = 0) => {
    const moment = (t + 1.71) % 4.739
    const second = (t + 0.55) % 12.847
    const blink = (q) => smooth(0.0, 0.041, q) * (1 - smooth(0.066, 0.163, q))
    const amount = clamp(max(blink(moment), blink(second), opening))
    for (const lid of lids) lid.morphTargetInfluences[0] = amount
  }
}
