import { T, V, sin, cos, sqrt, smooth, clamp, lerp } from '../lib/space.js'
import { LEG, total } from '../race/course.js'
import { axle, radius } from '../cycle/fit.js'

// The centreline is parameterised by travelled metres. Use arc length so
// the rear wheel, posts, camber, road paint and mailboxes share one clock.
// Survey a little beyond both route ends for distant geometry.
export const span = LEG * 3,
  lead = 2000
export const shoulder = -5.12,
  inland = 5.12
export const end = total + lead
const heights = [10.71, 9.82, 13.14, 19.931, 11.134, 25.34, 10.78, 9.89]
export function zoneAt(s) {
  return clamp(Math.floor(s / span), 0, 7)
}
export function groundLevel(s) {
  const z = zoneAt(s)
  const lift = lerp(heights[Math.max(0, z - 1)], heights[z], smooth(0, 746, s - span * z))
  return (
    lift +
    2.57 * sin((s - 14.33) * 0.0125) +
    3.02 * cos((s + 95.17) * 0.0084) +
    0.522 * sin((s - 13) * 0.029) +
    0.139 * sin(s * 0.056) +
    0.765 * sin((s + 174) * 0.0043)
  )
}
export function bearing(s) {
  return (
    0.322 * sin(0.0083 * s) +
    0.147 * sin(0.022 * s) +
    0.031 * sin(0.0351 * s) +
    0.143 * sin(0.0122 * s) -
    0.019
  )
}
export function bank(s) {
  return (
    (-0.027 * Math.cos(0.0083 * s) - 0.0376 * Math.cos(0.022 * s) - 0.014 * cos(0.0351 * s)) *
    smooth(0, 74, s)
  )
}
export function curvature(s) {
  return bearing(s + 0.5) - bearing(s - 0.5)
}
const step = 2
const tangent = (s) => {
  const grade = (groundLevel(s + 0.11) - groundLevel(s - 0.11)) / 0.22
  const yaw = bearing(s),
    scale = sqrt(1 - grade * grade)
  return V(cos(yaw) * scale, grade, sin(yaw) * scale)
}
let survey
function stations() {
  if (survey) return survey
  const count = (end + lead) / step + 1
  const x = new Float64Array(count),
    z = new Float64Array(count)
  let prev = tangent(-lead)
  for (let j = 1; j < count; j++) {
    const s = j * step - lead
    const m = tangent(s - step / 2),
      d = tangent(s)
    x[j] = x[j - 1] + (step * (prev.x + 4 * m.x + d.x)) / 6
    z[j] = z[j - 1] + (step * (prev.z + 4 * m.z + d.z)) / 6
    prev = d
  }
  const x0 = x[lead / step],
    z0 = z[lead / step]
  for (let j = 0; j < count; j++) {
    x[j] -= x0
    z[j] -= z0
  }
  survey = { x, z }
  return survey
}
export function centre(s, out = V()) {
  const table = stations()
  const k = clamp(Math.floor((s + lead) / step), 0, table.x.length - 1)
  const d0 = k * step - lead
  const d = s - d0
  const mid = d0 + 0.5 * d,
    heading = bearing(mid)
  const y = groundLevel(s)
  const horiz = Math.sign(d) * sqrt(Math.max(0, d * d - (y - groundLevel(d0)) ** 2))
  return out.set(table.x[k] + cos(heading) * horiz, y, table.z[k] + sin(heading) * horiz)
}
export function track(s) {
  const origin = centre(s),
    forward = tangent(s)
  const yaw = bearing(s),
    lean = bank(s)
  const right = V(-sin(yaw), 0, cos(yaw)).applyAxisAngle(forward, lean)
  const up = V().crossVectors(right, forward)
  const transform = new T.Matrix4().makeBasis(forward, up, right)
  const angle = new T.Quaternion().setFromRotationMatrix(transform)
  return {
    origin,
    forward,
    up,
    right,
    angle,
    yaw,
    locate(side, height = 0, out = V()) {
      return out.copy(origin).addScaledVector(right, side).addScaledVector(up, height)
    },
  }
}
export function roadside(s, side = 0, height = 0) {
  return track(s).locate(side, height)
}
export function orient(node, ground, station, side = 0, height = 0) {
  const t = track(station)
  t.locate(side, height, node.position).sub(ground)
  node.quaternion.copy(t.angle)
  return node
}

// Fit the chassis to the two contact patches, instead of pitching the
// whole bike around one tyre. This also works when crossing the summit.
export function roadPose(s, lane = 0, bankIntoTurn = 0) {
  const crown = -0.00128 * lane * lane
  const a = roadside(s - axle, lane, crown),
    b = roadside(s + axle, lane, crown)
  const frame = track(s)
  const forward = b.clone().sub(a).normalize()
  const right = V().crossVectors(forward, frame.up).normalize()
  const up = V().crossVectors(right, forward)
  const origin = a.clone().lerp(b, 0.5)
  const roll = bankIntoTurn - curvature(s) * 0.93
  const rotation = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(forward, up, right))
  rotation.multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), roll))
  const correction = radius * (1 - cos(roll)) * 0.055
  return {
    ...frame,
    forward,
    right,
    up,
    origin,
    roll,
    rotation,
    correction,
    front: b.sub(origin),
    rear: a.sub(origin),
  }
}
