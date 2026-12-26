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
import { contactPatch } from '../cycle/fit.js'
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
// A measured point on the ventral carpal feathers. Track this point in
// the moving wing's local frame, so the back can bob independently of the bars.
export const carpus = (s) => mantle(9 / 11, 0.419, s)
function gradient(a, b, x) {
  const v = clamp((x - a) / (b - a))
  return (6 * v * (1 - v)) / (b - a)
}
const range = 0.081
export function braceWeight(x, y) {
  return smooth(-0.229, 0.096, x) * smooth(1.226, 1.079, y)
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
function coverts(parent, m, s, dorsal = false) {
  const direction = dorsal ? -1 : 1
  const rng = seed(619 + (s > 0 ? 20 : 0) + (dorsal ? 17 : 0))
  const blades = new Vanes(),
    plumes = new Vanes()
  // The leading edge has short down. Behind it the coverts fall into
  // irregular overlapping rows. Their distal barbs part in the slipstream.
  for (let row = 0; row < 7; row++) {
    const count = [27, 30, 29, 30, 26, 26, 22][row]
    for (let i = 0; i < count; i++) {
      const r = (i + rng() * 0.616) / count
      const u = 0.185 + (0.66 + 0.036 * sin(row)) * r
      const front = smooth(0.611, 0.885, u)
      const drop = 0.008 + 0.0469 * row + 0.022 * signed(rng) + 0.017 * sin(r * 8.2)
      const start = u + 0.009 * signed(rng)
      const swept = (0.061 + 0.021 * row) * (0.817 + 0.37 * rng())
      const tip = clamp(start - swept, 0.045, 0.94)
      const span = (0.126 + 0.0119 * row) * (0.836 + 0.385 * rng()) * (1 - 0.257 * front)
      const width = 0.019 + 0.011 * rng() + row * 0.0014
      const elevation = 0.0058 + 0.0091 * rng() + row * 0.00094
      const tint = C(0xfffdf6).lerp(C(0xf2ceb1), 0.167 * rng() + 0.059 * front)
      tint.multiplyScalar(0.931 + 0.132 * rng())
      const twist = 0.012 * signed(rng)
      const measure = (t, z) => {
        const a = z * s * direction,
          arc = sin(Math.PI * t)
        const v = direction * (drop + span * t + a * (0.015 + 0.0014 * row) + twist * arc)
        const station = clamp(lerp(start, tip, t) + a * width + twist * arc, 0.009, 0.977)
        const p = mantle(station, v, s)
        const normal = wingNormal(station, v, s)
        const lift = lerp(-0.0031, elevation, t) + 0.00788 * arc - 0.0061 * z * z
        p.addScaledVector(normal, lift)
        normal.y -= 0.137 * a
        normal.x += 0.123 * a + 0.044 * (1 - 2 * t)
        normal.normalize()
        const ao = (0.678 + 0.345 * t) * (1 - 0.139 * z * z) * (0.916 + 0.094 * cos(v * TAU))
        return { p, normal, color: tint.clone().multiplyScalar(ao) }
      }
      blades.patch(10, 4, measure)
      // Each loose distal lock follows its parent's curved tangent field.
      const locks = 5 + Math.floor(8 * rng())
      for (let j = 0; j < locks; j++) {
        const start = 0.448 + 0.291 * rng()
        const end = 0.837 + 0.23 * rng()
        const from = signed(rng) * 0.406
        const to = from + signed(rng) * 0.228
        const offset = signed(rng) * 0.00412 + 0.0021
        const w = 0.087 + 0.21 * rng()
        const variation = 0.924 + 0.166 * rng()
        plumes.patch(3, 1, (t, v) => {
          const a = lerp(from, to, t) + v * w * (1 - 0.704 * t)
          const { p, normal, color } = measure(lerp(start, end, t), a)
          p.addScaledVector(normal, -0.0008 + t * offset)
          return { p, normal, color: color.multiplyScalar(variation) }
        })
      }
    }
  }
  blades.finish(parent, dorsal ? 'Dorsal coverts' : 'Lesser, median and greater coverts', m.covert)
  plumes.finish(parent, dorsal ? 'Dorsal barbs' : 'Free barbs and down', m.tufts, false)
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
    const tip = V(
      -0.318 - 0.434 * u + 0.01 * signed(rng),
      0.987 - 0.113 * u + 0.017 * signed(rng) - 0.017 * sin(3.1415 * u),
      s * (0.227 - 0.044 * u),
    )
    const tint = C(0xfffcf1).lerp(C(0xefdeca), rng() * 0.6)
    secondary.feather({
      root,
      tip,
      normal: V(-0.086, 0.168, s),
      width: 0.077 + 0.018 * rng(),
      base: 0.652,
      arch: 0.048 + 0.017 * rng(),
      color: tint,
      n: 12,
      m: 5,
      camber: 0.15,
      turn: -s * 0.12,
    })
  }
  const inner = new Vanes()
  for (let j = 0; j < 22; j++) {
    const u = j / 21
    const root = V(0.041 - 0.554 * u, 1.168 - 0.113 * u, s * (0.157 + 0.009 * sin(u * 14)))
    const tip = V(
      -0.087 - 0.625 * u + 0.009 * signed(rng),
      0.957 - 0.077 * u + 0.017 * signed(rng),
      s * (0.133 + 0.028 * u),
    )
    const shade = C(0x51483f).lerp(C(0x252726), 0.61 * rng())
    inner.feather({
      root,
      tip,
      normal: V(-0.109, 0.181, -s),
      width: 0.079 + 0.016 * rng(),
      arch: 0.038 + 0.017 * rng(),
      turn: 0.124 * s,
      base: 0.581,
      n: 14,
      m: 6,
      camber: 0.139,
      color: (t, v) =>
        C(0xfff6e7)
          .lerp(shade, smooth(0.384, 0.767, t))
          .multiplyScalar(0.94 + 0.065 * abs(v)),
    })
  }
  inner.finish(parent, 'Trailing remiges', m.primary)
  outer.finish(parent, 'Primaries · dark trailing edge', m.primary)
  secondary.finish(parent, 'Secondaries and tertials', m.covert)
}

// Extend the elbow and wrist as the arm rolls out from the body. Retain the
// same feathers at all times. A second morph describes the spanwise flex
// that lags the humerus near the two ends of each downstroke.
function articulation(mesh, s) {
  const g = mesh.geometry
  const p = g.attributes.position
  const sourceNormal = g.attributes.normal
  const outNormal = new Float32Array(p.count * 3),
    flexNormal = new Float32Array(p.count * 3)
  const basis = V(),
    target = V(),
    flexTarget = V()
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
    let z1 = 0.174 + 0.651 * (z - 0.197) - 0.157 * sin(span * 3.55)
    let x1 = 0.108 - 1.311 * span - 0.079 * span * span
    const tip = g.attributes.uv.getY(i)
    if (mesh.name.startsWith('Primaries')) {
      const index = Math.floor(i / (17 * 7)) / 10
      x1 -= (0.198 + 0.108 * sin(index * 3.6) - 0.092 * index) * tip * tip
      y1 += (0.182 - 0.497 * index) * tip * tip
    } else if (mesh.name.startsWith('Secondaries')) {
      y1 -= (0.163 + 0.03 * sin(span * 3.14)) * tip
    } else if (mesh.name.startsWith('Trailing')) {
      const index = Math.floor(i / (15 * 7)) / 21
      y1 -= tip * (0.276 - 0.046 * index)
      x1 += tip * (0.042 - 0.143 * index)
      z1 -= tip * 0.0177
    }
    reach[3 * i] = x1 - x
    reach[3 * i + 1] = lerp(y, y1, 0.632 + 0.368 * u) - y
    reach[3 * i + 2] = (z1 - z) * s
    flex[3 * i + 1] = -0.052 * span * span
    flex[3 * i + 2] = s * 0.236 * span * span
    // Inverse-transpose of the spread's local Jacobian. The moving wing
    // therefore shades like the curved airfoil even during a bank.
    const xx = (1.311 + 0.158 * span) / 1.04
    const yx = (1.579 * (0.2376 * cos(4.4 * span) - 0.197) + 0.1 + 0.252 * cos(7 * span)) / 1.04
    const zx = (s * 0.55735 * cos(3.55 * span)) / 1.04
    basis.fromBufferAttribute(sourceNormal, i)
    const ny = basis.y / 1.579,
      nz = basis.z / 0.651
    const nx = (basis.x - yx * ny - zx * nz) / xx
    target.set(nx, ny, nz).normalize()
    flexTarget.set(nx + (span * (s * 0.472 * nz - 0.104 * ny)) / 1.04 / xx, ny, nz).normalize()
    flexTarget.sub(target).toArray(flexNormal, 3 * i)
    target.sub(basis).toArray(outNormal, 3 * i)
  }
  g.morphAttributes.position = [attr(reach), attr(flex)]
  g.morphAttributes.normal = [attr(outNormal), attr(flexNormal)]
  // Three small positional bases distribute the wrist displacement
  // over the folded coverts. The primaries beyond the elbow stay free.
  g.computeBoundingBox()
  if (g.boundingBox.max.x > -0.229) {
    for (let axis = 0; axis < 3; axis++) {
      const shift = new Float32Array(3 * p.count)
      const slope = new Float32Array(3 * p.count)
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i)
        if (x <= -0.229 || y >= 1.226) continue
        const w = braceWeight(x, y)
        shift[3 * i + axis] = range * w
        const normal = -range * sourceNormal.getComponent(i, axis)
        slope[3 * i] = normal * gradient(-0.229, 0.096, x) * smooth(1.226, 1.079, y)
        slope[3 * i + 1] = normal * gradient(1.226, 1.079, y) * smooth(-0.229, 0.096, x)
      }
      g.morphAttributes.position.push(attr(shift))
      g.morphAttributes.normal.push(attr(slope))
    }
  }
  g.boundingBox = null
  g.boundingSphere = null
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
  coverts(arm, m, s, true)
  flightFeathers(arm, m, s)
  nap(arm, surface, m, {
    name: 'Scapular filaments',
    count: 4662,
    guard: 2,
    seed: 63 + s,
    length: 0.0289,
    width: 0.00635,
    range: [-0.035, 0.501],
    interval: [0.22, 0.96],
    reverse: s < 0,
    depth: 0.0017,
    lift: 0.0076,
    accept: (p, t, v) => 0.22 + 0.78 * smooth(0.32, 0.057, v) + smooth(0.58, 0.9, t),
    direction: (p, n, t, v, du) => du.negate().add(V(0.07, -0.26, 0.11 * s)),
    color: (p, t, v) => mantleTint(t, v),
  })
  nap(arm, surface, m, {
    name: 'Wrist down',
    count: 2853,
    guard: 2,
    seed: 872 + s,
    interval: [0.744, 0.993],
    range: [-0.421, 0.482],
    reverse: s < 0,
    length: 0.01687,
    width: 0.0023,
    lift: 0.00337,
    depth: 0.00061,
    direction: (p, n, t, v) => V(-0.791, -0.793, 0.129 * s * cos(v * TAU + t)),
    color: (p, t, v) => mantleTint(t, v),
  })
  const meshes = []
  arm.traverse((mesh) => {
    if (!mesh.isMesh) return
    meshes.push(mesh)
    articulation(mesh, s)
  })
  const rest = carpus(s)
  const reverse = shoulder.quaternion.clone()
  const contact = V()
  return (t, spread, bank, effort, turn, braking) => {
    const effortLevel = 0.128 + 0.872 * smooth(-0.661, 0.294, sin(t * 0.884 + 0.681))
    const phase = 7.24 * t + 0.41 * sin(t * 0.57) + s * 0.019
    const beat = effortLevel * (sin(phase) + 0.137 * sin(2 * phase - 0.671))
    const flex = effortLevel * sin(phase - 1.429)
    const g = smooth(0, 1, spread)
    shoulder.rotation.y = s * (g * 1.524 + 0.0095 * sin(t * 1.613 + s * 0.33) * (1 - g))
    shoulder.rotation.z = g * (-1.362 + 0.046 * sin(t * 4)) - 0.009 * cos(3.76 * t) * effort * (1 - g)
    shoulder.rotation.x = -s * g * (0.167 + 0.347 * beat) + bank * 0.13
    const seated = 1 - smooth(0.013, 0.217, spread)
    if (seated > 0) {
      contact.copy(contactPatch(s, turn, braking))
      contact.sub(parent.position).applyQuaternion(reverse.copy(parent.quaternion).invert())
      contact.sub(pivot).applyQuaternion(reverse.copy(shoulder.quaternion).invert()).add(pivot)
      contact.sub(rest).multiplyScalar(seated / range)
    } else contact.set(0, 0, 0)
    for (const mesh of meshes) {
      const weights = mesh.morphTargetInfluences
      weights[0] = g
      weights[1] = g * flex
      if (weights.length > 2) {
        weights[2] = contact.x
        weights[3] = contact.y
        weights[4] = contact.z
      }
    }
  }
}
export function wings(parent, m) {
  const pair = [wing(parent, m, -1), wing(parent, m, 1)]
  return (t, spread = 0, bank = 0, effort = 1, turn = 0, braking = 0, left = 1, right = 1) => {
    pair[0](t, Math.min(spread, left), bank, effort, turn, braking)
    pair[1](t, Math.min(spread, right), bank, effort, turn, braking)
  }
}
