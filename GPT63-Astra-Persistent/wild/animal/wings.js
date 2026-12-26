import {
  V,
  C,
  TAU,
  cos,
  sin,
  abs,
  smooth,
  lerp,
  clamp,
  spline,
  seed,
  signed,
  group,
  shell,
  attr,
} from '../lib/space.js'
import { nap, Vanes } from './plumage.js'

const section = spline([
  [-0.739, 0.896, 0.006, 0.011, 0.132],
  [-0.662, 0.946, 0.048, 0.021, 0.158],
  [-0.577, 1, 0.075, 0.029, 0.179],
  [-0.449, 1.069, 0.113, 0.044, 0.196],
  [-0.31, 1.117, 0.129, 0.054, 0.211],
  [-0.192, 1.142, 0.127, 0.061, 0.212],
  [-0.083, 1.168, 0.119, 0.065, 0.199],
  [0.027, 1.179, 0.102, 0.067, 0.177],
  [0.096, 1.142, 0.11, 0.072, 0.161],
  [0.131, 1.117, 0.104, 0.061, 0.164],
  [0.155, 1.094, 0.061, 0.041, 0.17],
  [0.171, 1.091, 0.002, 0.008, 0.165],
])
function mantle(t, v, side) {
  const [x, y, h, w, z] = section(t)
  const a = v * TAU
  return V(x - 0.019 * sin(t * 2.96) * cos(a), y + h * cos(a), side * (z + w * sin(a)))
}
function wingNormal(t, v, s) {
  const a = v * TAU
  const dx = -0.39 * clamp(1 - t * 1.4) * cos(a) + 0.34 * smooth(0.68, 1, t)
  return V(dx, cos(a), s * sin(a) * 1.16).normalize()
}
function mantleTint(t, v) {
  const c = C(0xfffaf0)
  c.lerp(C(0xf5dabe), 0.4 * smooth(0.24, 0.9, t))
  c.multiplyScalar(0.715 + 0.27 * smooth(-0.9, 0.68, cos(TAU * v)))
  return c
}
function coverts(parent, m, s) {
  const rng = seed(619 + (s > 0 ? 20 : 0))
  const blades = new Vanes()
  for (let row = 0; row < 6; row++) {
    const count = [21, 23, 24, 21, 17, 16][row]
    for (let i = 0; i < count; i++) {
      const r = (i + rng() * 0.4) / count
      const u = 0.191 + (0.66 + 0.036 * sin(row)) * r
      const drop = 0.019 + 0.0524 * row + 0.013 * signed(rng)
      const start = u + 0.009 * signed(rng)
      const tip = clamp(start - (0.059 + 0.028 * row) * (0.9 + 0.25 * rng()), 0.051, 0.92)
      const span = (0.102 + 0.0105 * row) * (0.87 + 0.27 * rng())
      const width = 0.018 + 0.011 * rng() + row * 0.0011
      const elevation = 0.008 + 0.0102 * rng() + row * 0.0007
      const tint = C(0xfffdf4).lerp(C(0xedd5b9), 0.164 * rng())
      tint.multiplyScalar(0.91 + 0.177 * rng())
      blades.patch(9, 4, (t, z) => {
        const a = z * s
        const v = drop + span * t + a * (0.018 + 0.001 * row)
        const station = clamp(lerp(start, tip, t) + a * width, 0.029, 0.96)
        const p = mantle(station, v, s)
        const normal = wingNormal(station, v, s)
        const lift = lerp(-0.0019, elevation, t) + 0.0071 * sin(t * Math.PI) - 0.0033 * z * z
        p.addScaledVector(normal, lift)
        normal.y -= 0.101 * a
        normal.x += 0.049 * a
        normal.normalize()
        const ao = (0.73 + 0.261 * t) * (1 - 0.087 * z * z) * (0.899 + 0.1 * cos(v * TAU))
        return { p, normal, color: tint.clone().multiplyScalar(ao) }
      })
    }
  }
  blades.finish(parent, 'Lesser, median and greater coverts', m.vane)
}
function flightFeathers(parent, m, s) {
  const outer = new Vanes(),
    secondary = new Vanes()
  const rng = seed(49 + s)
  for (let j = 0; j < 11; j++) {
    const u = j / 10
    const x = -0.228 - 0.128 * u
    const root = V(x, 1.12 - 0.08 * u, s * (0.19 + 0.019 * u))
    const tip = V(
      -0.889 + 0.229 * u + 0.01 * signed(rng),
      0.883 - 0.044 * sin(u * 3.1415) + 0.049 * u + 0.01 * signed(rng),
      s * (0.129 + 0.07 * u),
    )
    const tint = C(0x2f302f).lerp(C(0x574f45), rng() * 0.704)
    outer.feather({
      root,
      tip,
      normal: V(0.06, 0.13, s),
      width: 0.089 + 0.013 * rng(),
      base: 0.51,
      arch: 0.009 + 0.012 * rng(),
      n: 16,
      m: 6,
      camber: 0.13,
      turn: -s * 0.12,
      color: (t, v) =>
        C(0xa69782)
          .lerp(tint, smooth(0.137, 0.52, t))
          .multiplyScalar(1 + 0.19 * abs(v)),
    })
  }
  for (let j = 0; j < 18; j++) {
    const u = j / 17
    const x = -0.019 - 0.411 * u
    const root = V(x, 1.162 - 0.053 * u, s * (0.194 + 0.008 * u))
    const tip = V(-0.318 - 0.459 * u, 0.993 - 0.112 * u - 0.017 * sin(3.1415 * u), s * (0.227 - 0.044 * u))
    const tint = C(0xfffcf1).lerp(C(0xefdeca), rng() * 0.6)
    secondary.feather({
      root,
      tip,
      normal: V(-0.086, 0.168, s),
      width: 0.078 + 0.012 * rng(),
      base: 0.652,
      arch: 0.044 + 0.012 * rng(),
      color: tint,
      n: 12,
      m: 5,
      camber: 0.15,
      turn: -s * 0.12,
    })
  }
  outer.finish(parent, 'Primaries · dark trailing edge', m.primary)
  secondary.finish(parent, 'Secondaries and tertials', m.vane)
}

// Extend the elbow and wrist as the arm rolls out from the body. Retain the
// same feathers at all times. A second morph describes the spanwise flex
// that lags the humerus near the two ends of each downstroke.
function articulation(mesh, s) {
  const g = mesh.geometry
  const p = g.attributes.position
  const reach = new Float32Array(p.count * 3),
    flex = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = s * p.getZ(i)
    const span = clamp((0.152 - x) / 1.04)
    const u = smooth(0, 0.17, span)
    const center = 1.125 + 0.054 * sin(span * 4.4) - 0.197 * span
    let y1 = 1.16 + (y - center) * 1.579 - 0.1 * span - 0.036 * sin(span * 7)
    const z1 = 0.174 + 0.651 * (z - 0.197) - 0.157 * sin(span * 3.55)
    let x1 = 0.108 - 1.311 * span - 0.079 * span * span
    const tip = g.attributes.uv.getY(i)
    if (mesh.name.startsWith('Primaries')) {
      const index = Math.floor(i / (17 * 7)) / 10
      x1 -= (0.198 + 0.108 * sin(index * 3.6) - 0.092 * index) * tip * tip
      y1 += (0.182 - 0.497 * index) * tip * tip
    } else if (mesh.name.startsWith('Secondaries')) {
      y1 -= (0.121 + 0.027 * sin(span * 3.14)) * tip
    }
    reach[3 * i] = x1 - x
    reach[3 * i + 1] = lerp(y, y1, 0.632 + 0.368 * u) - y
    reach[3 * i + 2] = (z1 - z) * s
    flex[3 * i + 1] = -0.023 * span * span
    flex[3 * i + 2] = s * 0.264 * span * span
  }
  g.morphAttributes.position = [attr(reach), attr(flex)]
  g.morphTargetsRelative = true
  mesh.updateMorphTargets()
}
function wing(parent, m, s) {
  const pivot = V(0.094, 1.137, s * 0.154)
  const shoulder = group(parent, s === 1 ? 'Right shoulder' : 'Left shoulder', ...pivot)
  shoulder.rotation.order = 'XZY'
  const arm = group(shoulder, 'Brachium', ...pivot.clone().negate())
  const surface = (t, v) => mantle(t, v, s)
  shell(arm, 'Scapular contour', surface, m.breast, mantleTint, 69, 54, s > 0)
  coverts(arm, m, s)
  flightFeathers(arm, m, s)
  nap(arm, surface, m, {
    name: 'Scapular filaments',
    count: 3070,
    guard: 2,
    seed: 63 + s,
    length: 0.0227,
    width: 0.0057,
    range: [-0.035, 0.403],
    interval: [0.22, 0.96],
    reverse: s < 0,
    depth: 0.0017,
    lift: 0.0045,
    accept: (p, t, v) => 0.22 + 0.78 * smooth(0.32, 0.057, v) + smooth(0.58, 0.9, t),
    direction: (p, n, t, v, du) => du.negate().add(V(0.07, -0.26, 0.11 * s)),
    color: (p, t, v) => mantleTint(t, v),
  })
  const meshes = []
  arm.traverse((mesh) => {
    if (!mesh.isMesh) return
    meshes.push(mesh)
    articulation(mesh, s)
  })
  return (t, spread, bank, effort) => {
    const beat = sin(6.68 * t) + 0.15 * sin(13.36 * t - 0.59)
    const flex = sin(6.68 * t - 0.91)
    const g = smooth(0, 1, spread)
    shoulder.rotation.y = s * (g * 1.524 + 0.0095 * sin(t * 1.613 + s * 0.33) * (1 - g))
    shoulder.rotation.z = g * (-1.362 + 0.046 * sin(t * 4)) - 0.009 * cos(3.76 * t) * effort * (1 - g)
    shoulder.rotation.x = -s * g * (0.18 + 0.222 * beat) + bank * 0.13
    for (const mesh of meshes) {
      mesh.morphTargetInfluences[0] = g
      mesh.morphTargetInfluences[1] = g * flex
    }
  }
}
export function wings(parent, m) {
  const pair = [wing(parent, m, -1), wing(parent, m, 1)]
  return (t, spread = 0, bank = 0, effort = 1) => pair.forEach((update) => update(t, spread, bank, effort))
}
