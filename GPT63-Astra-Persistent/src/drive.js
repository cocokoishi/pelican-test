import { halfWheelbase, radius as wheelRadius } from './dimensions.js'
import { T, mat } from './shape.js'
// The upper and lower chain runs are the common external tangents of
// two sprockets. Sampling the loop by arc length keeps pin spacing fixed.
export function transmission(p) {
  const rear = new T.Vector2(-halfWheelbase, wheelRadius),
    front = new T.Vector2(-0.26, 0.76)
  const R = 0.236,
    r = 0.118
  const gap = front.clone().sub(rear),
    tilt = Math.asin((R - r) / gap.length())
  const axis = gap.angle(),
    top = axis + Math.PI / 2 + tilt,
    bottom = axis - Math.PI / 2 - tilt
  const tangent = Math.sqrt(gap.lengthSq() - (R - r) ** 2)
  const big = (Math.PI + 2 * tilt) * R,
    small = (Math.PI - 2 * tilt) * r
  const length = big + 2 * tangent + small
  const polar = (point, radius, a) =>
    new T.Vector2(point.x + radius * Math.cos(a), point.y + radius * Math.sin(a))
  const a = polar(rear, r, top),
    b = polar(front, R, top),
    c = polar(front, R, bottom),
    d = polar(rear, r, bottom)
  function sample(s, out) {
    s %= length
    if (s < tangent) return out.lerpVectors(a, b, s / tangent)
    s -= tangent
    if (s < big) return out.set(front.x + R * Math.cos(top - s / R), front.y + R * Math.sin(top - s / R))
    s -= big
    if (s < tangent) return out.lerpVectors(c, d, s / tangent)
    s -= tangent
    return out.set(rear.x + r * Math.cos(bottom - s / r), rear.y + r * Math.sin(bottom - s / r))
  }
  const n = 80,
    h = length / n
  const plates = new T.InstancedMesh(new T.BoxGeometry(h + 0.005, 0.024, 0.023), mat(0x283445), n)
  const pins = new T.InstancedMesh(
    new T.CylinderGeometry(0.009, 0.009, 0.033, 7).rotateX(Math.PI / 2),
    mat(0xc4d9dc),
    n,
  )
  p.add(plates, pins)
  const m = new T.Object3D(),
    point = new T.Vector2(),
    next = new T.Vector2()
  return (distance) => {
    const shift = ((distance * r) / wheelRadius) % h
    for (let j = 0; j < n; j++) {
      sample(j * h + shift, point)
      sample((j + 1) * h + shift, next)
      // Each pin belongs to its outgoing link. Do not inherit the previous
      // frame's last orientation when seeking backwards or replaying.
      m.rotation.z = Math.atan2(next.y - point.y, next.x - point.x)
      m.position.set(point.x, point.y, 0.175)
      m.updateMatrix()
      pins.setMatrixAt(j, m.matrix)
      m.position.set((point.x + next.x) / 2, (point.y + next.y) / 2, 0.175)
      m.updateMatrix()
      plates.setMatrixAt(j, m.matrix)
    }
    pins.instanceMatrix.needsUpdate = plates.instanceMatrix.needsUpdate = true
  }
}
