import { T, V, group, egg, rod, box, ring } from './shape.js'
import { cone, batch, round } from './scenery.js'
import { LEG, SPEED } from './routes.js'
import { curvature } from './terrain.js'
import { ease, blend } from './flight/course.js'

const gold = 0xffc250,
  ink = 0x153753,
  red = 0xe93322,
  paper = 0xfff6d8
const offset = 4.25
export const mailTime = (s) => (s.local - LEG) / SPEED + offset
export const mailFraming = (s) =>
  s.flight ? 0 : ease(-6, -3, mailTime(s)) * (1 - ease(0.26, 2.17, mailTime(s)))
function postbox(p) {
  const root = group(p),
    pillar = group(root)
  cone(pillar, ink, 0, 0.21, 0, 0.4, 0.473, 0.17)
  cone(pillar, red, 0, 1.012, 0, 0.365, 0.376, 1.576)
  cone(pillar, ink, 0, 0.369, 0, 0.395, 0.415, 0.172)
  for (let y of [0.47, 1.134, 1.614]) cone(pillar, gold, 0, y, 0, 0.383, 0.383, 0.036, 24)
  cone(pillar, red, 0, 1.729, 0, 0.448, 0.456, 0.173)
  egg(pillar, red, 0, 1.815, 0, 0.433, 0.192, 0.433)
  egg(pillar, gold, 0, 2.041, 0, 0.076, 0.082, 0.076)
  for (const side of [-1, 1]) {
    box(pillar, gold, 0, 1.383, 0.313 * side, 0.676, 0.219, 0.124)
    box(pillar, ink, 0, 1.383, 0.341 * side, 0.609, 0.134, 0.109)
    box(pillar, red, 0, 1.526, 0.355 * side, 0.702, 0.081, 0.224)
    box(pillar, paper, 0, 0.806, 0.344 * side, 0.464, 0.316, 0.071)
    for (let j = 0; j < 3; j++)
      box(pillar, ink, 0.019 * j, 0.882 - j * 0.073, 0.385 * side, 0.318 - j * 0.042, 0.026, 0.008)
  }
  batch(pillar)
  const signal = group(root, 0.384, 1.661, 0.018)
  rod(signal, ink, [0, 0, 0], [0, 0.687, 0], 0.026)
  box(signal, gold, 0.166, 0.57, 0, 0.376, 0.206, 0.044)
  round(signal, red, 0.208, 0.57, 0.032, 0.064, 0.062, 0.011)
  batch(signal)
  return { root, signal }
}
function envelope(p) {
  const root = group(p),
    body = group(root),
    vanes = []
  box(body, paper, 0, 0, 0, 0.854, 0.566, 0.048)
  for (const side of [-1, 1]) {
    for (let j = 0; j < 11; j++)
      box(
        body,
        j % 2 ? red : 0x0e81b7,
        (j - 5) * 0.073,
        0.242 * side,
        0.025,
        0.045,
        0.053,
        0.006,
      ).rotation.z = 0.36
    rod(body, 0x933628, [0.406 * side, 0.213, 0.034], [0, -0.059, 0.034], 0.012)
    const vane = group(root, side * 0.402, 0)
    for (let j = 0; j < 3; j++) {
      const width = 0.279 - j * 0.068
      egg(
        vane,
        j === 2 ? gold : paper,
        width * side,
        0.095 - j * 0.097,
        0,
        width + 0.052,
        0.064,
        0.038,
        side * (0.352 - 0.228 * j),
      )
    }
    batch(vane)
    vanes.push(vane)
  }
  egg(body, red, 0, -0.033, 0.056, 0.071, 0.071, 0.024)
  ring(body, gold, 0, -0.033, 0.079, 0.054, 0.008)
  box(body, 0xf8a54b, -0.287, 0.132, -0.025, 0.151, 0.163, 0.012)
  batch(body)
  return { root, vanes }
}
// Start at the pannier, pass above the crown and match the moving slot for the last quarter-second.
const track = new T.CatmullRomCurve3(
  [
    [-1.4, 2.029, 0.156],
    [-1.921, 2.491, 0.472],
    [-2.576, 3.247, 0.741],
    [-2.7, 4.493, 0.316],
    [-1.352, 5.151, 0.115],
    [0.256, 5.397, 0.009],
    [1.91, 5.103, 0.063],
    [2.834, 4.364, -0.082],
    [3.318, 3.338, -0.456],
    [3.535, 1.865, -1.005],
    [3.032, 1.383, -1.599],
  ].map((a) => V(...a)),
  false,
  'catmullrom',
  0.483,
)
export function letterPosition(t, point = V()) {
  const u = ease(-4.28, 0, t)
  track.getPoint(u, point)
  const catchUp = ease(-0.271, 0.061, t)
  point.x = blend(point.x, 3.032 - t * SPEED, catchUp)
  point.y = blend(point.y, 1.383, catchUp)
  point.z = blend(point.z, -1.601 - ease(0.02, 0.272, t) * 0.81, catchUp)
  return point
}
export function delivery(scene) {
  const set = group(scene)
  const box = postbox(set),
    mail = envelope(set)
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(0.064),
    new T.MeshBasicMaterial({ color: 0xffef95 }),
    38,
  )
  sparks.frustumCulled = false
  set.add(sparks)
  const temp = new T.Object3D()
  return (s) => {
    const t = mailTime(s)
    set.visible = !s.flight && t >= -8.05 && t < offset
    if (!set.visible) return
    const x = 3.032 - t * SPEED
    const delta = (curvature(s.d) * x * x) / Math.sqrt(529 + x * x)
    box.root.position.set(x, 0, -2.35 + delta)
    box.signal.rotation.z = -Math.PI * (1 - ease(0.19, 0.51, t))
    mail.root.visible = t > -4.28 && t < 0.28
    const arrival = ease(-0.68, 0.025, t)
    if (mail.root.visible) {
      letterPosition(t, mail.root.position)
      mail.root.position.z += delta * arrival
      mail.root.rotation.set(-arrival * 1.57, 0.261 * (1 - arrival), 0.26 * Math.sin(t * 4) * (1 - arrival))
      mail.root.scale.setScalar(ease(-4.28, -3.757, t) * (1 - 0.394 * arrival) * (1 - ease(0.206, 0.28, t)))
      mail.vanes.forEach((v, j) => {
        v.rotation.z = (j ? 1 : -1) * 0.677 * Math.sin(t * 18)
        v.scale.x = 1 - 0.999 * arrival
      })
    }
    sparks.visible = t > -4.16 && t < 1.041
    if (!sparks.visible) return
    for (let j = 0; j < sparks.count; j++) {
      const u = j / sparks.count,
        a = j * 2.4
      const age = t - 0.24
      const k = age > 0 ? Math.sin(age * 3.91) : 0.84 * (1 - u)
      if (age > 0) {
        const dist = (1.5 + 0.6 * Math.cos(j * 9)) * Math.sqrt(age)
        temp.position.set(
          x + Math.cos(a) * dist,
          1.87 + Math.sin(a) * dist + 0.81 * age,
          -2.35 + delta + 0.34 * Math.sin(j),
        )
      } else {
        letterPosition(t - 0.637 * u, temp.position)
        temp.position.y += Math.cos(a) * u * 0.2
        temp.position.z += Math.sin(a) * u * 0.23
      }
      temp.scale.setScalar(Math.max(0, k) * (0.53 + 0.621 * (j % 3)))
      temp.updateMatrix()
      sparks.setMatrixAt(j, temp.matrix)
    }
    sparks.instanceMatrix.needsUpdate = true
  }
}
