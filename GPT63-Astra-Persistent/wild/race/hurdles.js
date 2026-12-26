import { T, V, PI, group, part } from '../lib/space.js'
import { batch } from '../lib/batch.js'
import { track } from '../coast/track.js'
import { kit } from '../venues/kit.js'
import { padCount, settled, partCentre, unitHeight, pieceMotion } from './foam.js'

const moulds = new WeakMap()
const height = unitHeight
function moduleGeometry(k, w) {
  const shape = kit('Waterproof impact foam')
  const red = 0xcf3c1e,
    rim = 0x941811,
    seam = 0xa52716,
    plate = 0xf6f0d9
  const foot = 0x282728
  const white = 0xfff8e4
  shape.box(foot, 0, 0.041 - height, 0, 0.404, 0.081, w - 0.009)
  shape.box(rim, 0, 0.091 - height, 0, 0.398, 0.044, w - 0.014)
  shape.box(red, 0, 0.133 - height, 0, 0.357, 0.076, w - 0.017)
  shape.box(seam, 0, 0.317 - height, 0, 0.253, 0.513, w - 0.012)
  shape.box(red, 0, 0.351 - height, 0, 0.283, 0.433, w - 0.026)
  shape.box(plate, 0, 0.604 - height, 0, 0.271, 0.112, w - 0.021)
  shape.box(red, 0, 0.672 - height, 0, 0.241, 0.041, w - 0.034)
  for (const z of [-0.125, 0.125]) {
    shape.post(foot, [0, 0.689 - height, z], [0, 0.707 - height, z], 0.038, 0.035)
    shape.post(plate, [0, 0.706 - height, z], [0, 0.714 - height, z], 0.023, 0.02)
    shape.box(rim, 0.141, 0.394 - height, z, 0.016, 0.311, 0.026)
    shape.box(white, 0.14, 0.604 - height, z, 0.013, 0.033, 0.123)
  }
  for (const side of [-1, 1]) {
    shape.box(foot, 0, 0.115 - height, side * (w / 2 - 0.006), 0.188, 0.074, 0.009)
    shape.post(
      0x4c4b41,
      [0, 0.131 - height, side * (w / 2 - 0.061)],
      [0, 0.181 - height, side * (w / 2 - 0.061)],
      0.022,
      0.026,
    )
  }
  if (k === 0 || k === padCount - 1) {
    shape.post(foot, [0, 0.631 - height, 0], [0, 0.759 - height, 0], 0.062)
    shape.post(0x43413c, [0, 0.849 - height, 0], [0, 0.877 - height, 0], 0.049)
  }
  return shape.build()
}
function hazard(source, k, w, tape) {
  const panel = new T.PlaneGeometry(w - 0.023, 0.413)
  const uv = panel.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, (k + uv.getX(i)) / padCount)
  const a = part(source, 'Reflective stripe', panel, tape, -0.155, 0.365 - height, 0)
  a.rotation.y = -0.5 * PI
}
function panel(parent, piece, m, k) {
  const w = piece.width / padCount
  const pad = group(parent, 'Breakaway module', 0, height, partCentre(piece.width, k))
  part(pad, 'Red foam', moduleGeometry(k, w), m.foam)
  hazard(pad, k, w, m.nose)
  if (k === 0 || k === padCount - 1) {
    const cap = new T.CylinderGeometry(0.042, 0.047, 0.103, 14)
    part(pad, 'Alert', cap, m.ruby, 0, 0.801 - height, 0)
  }
  return pad
}
const spin = new T.Euler()
function mould(piece, m) {
  const root = new T.Group()
  const whole = group(root, 'Safety foam')
  const loose = group(root, 'Separated foam')
  loose.visible = false
  const units = Array.from({ length: padCount }, (_, k) => panel(loose, piece, m, k))
  // Split pieces share the originals. Only the intact barrier needs to
  // appear on every approach, so merge its painted panels and lamps.
  for (const unit of units) whole.add(unit.clone())
  batch(whole)
  root.traverse((node) => {
    if (node.isMesh) node.geometry.userData.shared = true
  })
  return root
}
export function obstruction(root, piece, m) {
  if (!moulds.has(m)) {
    m.foam = new T.MeshStandardMaterial({ name: 'Moulded cushion', roughness: 0.673, vertexColors: true })
    moulds.set(m, new Map())
  }
  const stock = moulds.get(m)
  if (!stock.has(piece.width)) stock.set(piece.width, mould(piece, m))
  const current = stock.get(piece.width).clone()
  root.add(current)
  const [whole, loose] = current.children
  const units = loose.children
  const inverse = root.quaternion.clone().invert()
  const local = V()
  let stamp = null
  function pose(damage, time) {
    if (!damage && !stamp) return
    if (!damage) {
      whole.visible = true
      loose.visible = false
      stamp = null
      return
    }
    whole.visible = false
    loose.visible = true
    const age = Math.max(0, time - damage.clock)
    if (stamp === damage && age > settled) return
    if (age >= settled) stamp = damage
    else stamp = true
    for (let k = 0; k < units.length; k++) {
      const item = units[k]
      const state = pieceMotion(damage, k, age)
      const frame = track(piece.at + state.x)
      const side = piece.z + state.z
      const rise = state.y - 0.00128 * (side * side - piece.z * piece.z)
      frame.locate(side, rise, local)
      item.position.copy(local.sub(root.position).applyQuaternion(inverse))
      spin.set(state.rx, state.ry, state.rz, 'YXZ')
      item.quaternion.setFromEuler(spin).premultiply(frame.angle).premultiply(inverse)
    }
  }
  return { whole, loose, units, pose }
}
