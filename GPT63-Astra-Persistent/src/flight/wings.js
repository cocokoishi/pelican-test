import { T, group, mesh, loft } from '../shape.js'
import { ease } from './course.js'
const snow = 0xfff8ea,
  ivory = 0xfbe9cd,
  gray = 0xc4c5be,
  navy = 0x1a3048,
  black = 0x102036

// Each feather is a pointed, cambered airfoil. y curves toward the tip
// while the center of the vane stays thicker than its leading edge.
function featherGeometry() {
  const vertices = [],
    indices = [],
    sides = 12,
    steps = 16
  for (let j = 0; j <= steps; j++) {
    const u = j / steps
    const r = 0.004 + Math.sin(Math.PI * Math.pow(u, 1.17)) ** 0.52 * (1 - 0.38 * u)
    for (let i = 0; i < sides; i++) {
      const a = (i * Math.PI * 2) / sides
      const x = r * Math.cos(a)
      vertices.push(x + 0.22 * u * u, 0.21 * r * Math.sin(a) - 0.14 * x * x + 0.05 * Math.sin(u * 3.5), u)
      const h = j * sides + i,
        k = j * sides + ((i + 1) % sides)
      if (j < steps) indices.push(h, k, k + sides, h, k + sides, h + sides)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}
const plume = featherGeometry()
function feather(p, color, x, y, z, len, width, sweep) {
  const f = mesh(p, plume, color, x, y, z)
  f.scale.set(width, width, len)
  f.rotation.order = 'YXZ'
  f.rotation.y = -sweep
  return f
}
function wing(p, side) {
  const shoulder = group(p, -0.47, 2.74, 0.39 * side)
  const arm = group(shoulder)
  arm.scale.z = side
  const elbow = group(arm)
  const hand = group(elbow, 0.134, -0.052, 1.525)
  // Leading edge with an overlapping wrist joint.
  loft(elbow, snow, [
    [-0.28, 0, 0, 0.02, 0.02],
    [0, 0.016, 0, 0.26, 0.46],
    [0.47, 0.081, 0.056, 0.222, 0.493],
    [0.94, 0.058, 0.053, 0.162, 0.411],
    [1.36, -0.012, -0.064, 0.124, 0.359],
    [1.66, -0.058, -0.121, 0.089, 0.239],
    [1.78, -0.081, -0.114, 0.012, 0.02],
  ]).rotation.y = -Math.PI / 2
  loft(hand, snow, [
    [-0.226, 0.057, 0, 0.038, 0.071],
    [0, 0, 0, 0.143, 0.337],
    [0.473, -0.078, 0.111, 0.114, 0.371],
    [0.849, -0.124, 0.271, 0.068, 0.268],
    [1.152, -0.139, 0.477, 0.006, 0.004],
  ]).rotation.y = -Math.PI / 2
  for (let j = 0; j < 12; j++) {
    const u = j / 11
    const x = 0.06 + 0.167 * u
    const y = 0.029 + 0.047 * Math.sin(u * Math.PI) - 0.077 * u
    const z = 0.1 + 1.27 * u
    const reach = 0.84 + 0.195 * Math.sin(u * 3.2)
    const sweep = 1.69 - 0.7 * u
    feather(elbow, j % 2 ? navy : black, x, y - 0.023, z, reach, 0.19, sweep)
    feather(elbow, j % 3 === 1 ? ivory : snow, x, y + 0.038, z, reach * 0.741, 0.186, sweep)
    feather(elbow, snow, x, y + 0.09, z, reach * 0.537, 0.175, sweep)
  }
  const tips = []
  for (let i = 0; i < 9; i++) {
    const u = i / 8,
      x = 0.085 - 0.256 * u,
      z = 0.045 + 0.59 * u
    const length = 1.01 + 0.68 * Math.sin(u * 2.04)
    const sweep = 1.02 - 0.946 * u
    const f = feather(
      hand,
      i % 2 ? navy : black,
      x,
      -0.028 - 0.062 * u,
      z,
      length,
      0.201 - 0.055 * u,
      sweep,
    )
    if (i === 8) f.name = 'primary-tip'
    tips.push({ f, sweep, u })
    feather(hand, i < 4 ? snow : gray, x, -0.01 - 0.045 * u, z, 0.706 + 0.193 * u, 0.213 - 0.03 * u, sweep)
    feather(hand, snow, x + 0.052, 0.051 - 0.064 * u, z, 0.512 + 0.132 * u, 0.181, sweep)
  }
  return (t, k, tilt) => {
    shoulder.visible = k > 0
    if (!shoulder.visible) return
    const drive = 1 - ease(0.58, 1, k)
    const beat = t * 4.82 + 0.36 * Math.sin(t * 1.94)
    const flap = 0.206 + 0.254 * drive + 0.066 * Math.cos(t * 0.721)
    elbow.rotation.order = 'YXZ'
    elbow.rotation.y = (1 - k) * 1.41 + 0.063 + 0.028 * Math.sin(beat - 0.42)
    elbow.rotation.x = -0.111 - 0.132 * drive - flap * Math.sin(beat) + tilt * 0.22 * side
    elbow.rotation.z = 0.098 * Math.cos(beat)
    const flex = ease(0.06, 1, k)
    elbow.scale.set(0.67 + 0.33 * k, 0.72 + 0.28 * k, 0.15 + 0.85 * flex)
    hand.rotation.y = -1.67 * (1 - k) - 0.181 - 0.04 * Math.sin(beat - 1.2)
    hand.rotation.x = 0.186 * Math.cos(beat - 0.551) - 0.11 * drive
    hand.rotation.z = 0.04 * Math.sin(beat - 0.4)
    for (const { f, sweep, u } of tips) {
      f.rotation.y = -sweep - 0.44 * (1 - k) * u + 0.023 * Math.sin(beat - 0.81) * u
      f.rotation.x = -0.046 + 0.072 * Math.cos(beat - u * 1.6)
    }
  }
}
export function flightWings(p) {
  const pair = [wing(p, -1), wing(p, 1)]
  return (t, deploy, roll) => pair.forEach((update) => update(t, deploy, roll))
}
