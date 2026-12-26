import { T, V, PI, TAU, sin, cos, atan2, sqrt, wrap, group } from '../lib/space.js'
import { batch } from '../lib/batch.js'
import {
  axle,
  radius,
  center,
  bottom,
  driveZ,
  stay,
  pitch,
  links,
  big,
  small,
  ringTeeth,
  rearTeeth,
  restingPhase,
} from './fit.js'
import { plate, spindleCap } from './machine.js'

// Coordinates along the centre line of the 110 rollers. Start where the
// upper run leaves the rear cog, increasing in the direction of travel.
const slope = atan2(bottom - radius, center + axle)
const delta = big - small
const beta = Math.asin(delta / stay)
export const straight = sqrt(stay * stay - delta * delta)
export const top = slope + beta + PI / 2
export const underside = slope - beta - PI / 2
export const largeArc = (PI + 2 * beta) * big
export const smallArc = (PI - 2 * beta) * small
export const travel = links * pitch

export function positionOnChain(distance, out = V()) {
  let u = wrap(distance, travel)
  if (u < straight) {
    return out.set(-axle + small * cos(top) + sin(top) * u, radius + small * sin(top) - cos(top) * u, driveZ)
  }
  u -= straight
  if (u < largeArc) {
    const a = top - u / big
    return out.set(center + big * cos(a), bottom + big * sin(a), driveZ)
  }
  u -= largeArc
  if (u < straight) {
    return out.set(
      center + big * cos(underside) + sin(underside) * u,
      bottom + big * sin(underside) - cos(underside) * u,
      driveZ,
    )
  }
  const a = underside - (u - straight) / small
  return out.set(-axle + small * cos(a), radius + small * sin(a), driveZ)
}
export const sprocketClock = {
  ring: wrap(top + straight / big - restingPhase - PI / ringTeeth, TAU),
  rear: wrap(top - PI / rearTeeth, TAU),
}

const cheek = () => {
  const outline = new T.Shape()
  const r = 0.00406
  // A stamped figure-eight, with a half-inch between the centres.
  outline.moveTo(0, r)
  outline.bezierCurveTo(0.003, r, 0.00397, 0.00293, pitch / 2, 0.00293)
  outline.bezierCurveTo(0.00873, 0.00293, 0.0097, r, pitch, r)
  outline.absarc(pitch, 0, r, PI / 2, -PI / 2, true)
  outline.bezierCurveTo(0.0097, -r, 0.00873, -0.00293, pitch / 2, -0.00293)
  outline.bezierCurveTo(0.00397, -0.00293, 0.003, -r, 0, -r)
  outline.absarc(0, 0, r, -PI / 2, (-3 * PI) / 2, true)
  outline.closePath()
  return outline
}

function template(m, outer) {
  const root = new T.Group()
  root.name = outer ? 'Outer link' : 'Inner link'
  for (const side of [-1, 1]) {
    const z = side * (outer ? 0.00389 : 0.00266)
    plate(root, 'Side plate', outer ? m.alloy : m.aged, cheek(), 0.00106, z, 0.000132, 1, 4)
    spindleCap(root, 'Rivet crown', m.nickel, 0, 0, side * 0.00463, 0.001758, 0.00081, 12, 0.000174)
    spindleCap(root, 'Punch mark', m.aged, 0, 0, side * 0.00505, 0.000831, 0.000052, 9, 0.000012)
  }
  spindleCap(root, 'Roller', m.black, 0, 0, 0, 0.003762, 0.00433, 14, 0.000274)
  batch(root)
  return root.children
}
function rollerRack(parent, m, outer) {
  const items = template(m, outer)
  const instances = []
  for (const src of items) {
    // A one-off feature has no sibling to join during batching.
    src.updateMatrix()
    const shape = src.geometry.clone().applyMatrix4(src.matrix)
    const inst = new T.InstancedMesh(shape, src.material, links / 2)
    inst.name = src.name + ' · ' + (outer ? 'outer' : 'inner')
    inst.instanceMatrix.setUsage(T.DynamicDrawUsage)
    inst.boundingSphere = new T.Sphere(V((center - axle) * 0.5, bottom, driveZ), 0.37)
    inst.castShadow = inst.receiveShadow = true
    parent.add(inst)
    instances.push(inst)
  }
  return instances
}
export function drivetrainChain(parent, m) {
  const root = group(parent, 'Half-inch roller chain')
  const banks = [rollerRack(root, m, false), rollerRack(root, m, true)]
  const moves = new T.Matrix4(),
    pins = Array.from({ length: links + 1 }, () => V())
  let last = NaN
  function move(phase) {
    const start = wrap((restingPhase - phase) * big, travel)
    if (start === last) return
    last = start
    for (let i = 0; i < links; i++) positionOnChain(start + i * pitch, pins[i])
    pins[links].copy(pins[0])
    for (let i = 0; i < links; i++) {
      const a = pins[i],
        b = pins[i + 1]
      const dx = b.x - a.x,
        dy = b.y - a.y
      const len = Math.hypot(dx, dy)
      const cs = dx / len,
        sn = dy / len
      // A pitch is an arc on the sprocket. The chord is slightly shorter,
      // so scale only the side plate's length and pin both ends exactly.
      moves.set(dx / pitch, -sn, 0, a.x, dy / pitch, cs, 0, a.y, 0, 0, 1, driveZ, 0, 0, 0, 1)
      for (const inst of banks[i % 2]) inst.setMatrixAt(Math.floor(i / 2), moves)
    }
    for (const bank of banks) for (const inst of bank) inst.instanceMatrix.needsUpdate = true
  }
  move(restingPhase)
  return { root, move, pins }
}
