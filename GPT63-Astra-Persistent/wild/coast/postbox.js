import {
  T,
  V,
  PI,
  TAU,
  sin,
  cos,
  clamp,
  smooth,
  group,
  part,
  block,
  metal,
  solid,
  torus,
} from '../lib/space.js'
import { batch } from '../lib/batch.js'
import { mottled } from '../lib/grain.js'
import { badge, illustrated, type } from '../lib/lettering.js'
import { box, plate, polygon, machineScrew, rivet } from '../cycle/machine.js'
import { envelope, addressEnvelope } from '../cycle/envelope.js'
import { oxidized } from '../cycle/finish.js'
import { drum, cylinderPost } from './architecture.js'
import { track } from './track.js'
import { terrainPoint } from './terrain.js'
import { reflected } from './reflection.js'
import { addresses, code } from '../trail/atlas.js'
import { sealTime } from '../trail/ride.js'

const edge = 0.293
export const postLead = 1.439
const throat = V(0, 1.019, 0.229)
const labelAnchor = V(0, 1.86, 0)
const vertical = V(0, 1, 0)
const insert = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -PI / 2)
const halfTurn = V(0, 0, 1)
const height = 0.0439
function reds() {
  const paint = new T.MeshPhysicalMaterial({
    name: 'Vermilion enamel',
    color: 0xbd2d1b,
    metalness: 0.287,
    roughness: 0.329,
    clearcoat: 0.713,
    clearcoatRoughness: 0.245,
  })
  mottled(
    paint,
    'pillar-paint',
    `
   float weathering=smoothstep(.658,.903,.462*cloud.r+.39*cell.x+.148*pore.b);
   diffuseColor.rgb*=.781+.364*cloud.b+.105*cell.a;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.091,.047,.033),.692*weathering);
 `,
    `roughnessFactor+=.253*weathering;`,
  )
  return {
    paint,
    inside: solid(0x120d0a, 0.863),
    iron: oxidized(metal(0x34312c, 0.49, 0.746), 0.239),
    brass: oxidized(metal(0xe3ac62, 0.269, 0.889), 0.185),
    dark: solid(0x4f1d17, 0.453),
    frame: metal(0x1f3c32, 0.479, 0.36),
    seal: solid(0x28231d, 0.651),
    plinth: solid(0x71654f, 0.877),
    wood: solid(0x655447, 0.812),
  }
}
function plaqueTexture() {
  return illustrated('Mail collection times', 512, 716, (ctx, w, h) => {
    const ink = '#3e3225'
    ctx.fillStyle = '#e7dabe'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = ink
    ctx.lineWidth = 4
    ctx.strokeRect(10, 10, w - 20, h - 20)
    badge(ctx, w / 2, 136, 92, ink)
    type(ctx, 'POST', w / 2, 302, 84, ink, 'serif', 700, 14)
    ctx.fillStyle = ink
    ctx.fillRect(72, 372, w - 144, 3)
    type(ctx, 'LAST  COLLECTION', w / 2, 434, 31, ink, 'serif', 700, 3)
    type(ctx, '17  •  40', w / 2, 517, 53, ink, 'monospace', 600, 2)
    ctx.fillRect(72, 573, w - 144, 3)
    type(ctx, 'ROUTE   Nº  072', w / 2, 643, 29, ink, 'sans-serif', 600, 4)
  })
}
function stock(root, m) {
  const plaque = new T.MeshStandardMaterial({ map: plaqueTexture(), roughness: 0.526 })
  box(root, 'Cast concrete plinth', m.plinth, 0, -0.048, -0.022, 0.72, 0.221, 0.657, 0.023, 1)
  drum(root, 'Pillar foot', m.iron, 0.04, 0.101, 0.269, 0.264, 51)
  drum(root, 'Pillar shoe', m.iron, 0.099, 0.147, 0.257, 0.239, 51)
  drum(root, 'Pedestal', m.iron, 0.146, 0.293, 0.232, 0.214, 51)
  drum(root, 'Lower moulding', m.dark, 0.291, 0.334, 0.224, 0.225, 51)
  drum(root, 'Cast letter box', m.paint, 0.322, throat.y - height / 2, 0.213, 0.213, 63)
  drum(root, 'Slot surround', m.paint, throat.y + height / 2, 1.212, 0.213, 0.219, 63)
  const inner = new T.CylinderGeometry(0.213, 0.213, height, 49, 1, true, 0.681, TAU - 1.362)
  part(root, 'Rear of mail slot', inner, m.paint, 0, throat.y, 0)
  for (const [y, r, w] of [
    [0.137, 0.248, 0.0097],
    [0.302, 0.227, 0.0094],
    [0.353, 0.214, 0.0074],
    [0.934, 0.213, 0.0054],
    [1.092, 0.215, 0.0051],
    [1.187, 0.219, 0.0071],
  ]) {
    torus(root, 'Moulded band', m.iron, 0, y, 0, r, w, 69, 8).rotation.x = PI / 2
  }
  for (let i = 0; i < 25; i++) {
    const a = (TAU * i) / 25
    cylinderPost(root, 'Fluting', m.iron, 0.22 * cos(a), 0.159, 0.22 * sin(a), 0.00777, 0.119, 8)
  }
  drum(root, 'Cornice', m.paint, 1.19, 1.223, 0.229, 0.262, 61)
  drum(root, 'Cap', m.paint, 1.223, 1.257, 0.262, 0.261, 61)
  drum(root, 'Crown', m.paint, 1.257, 1.313, 0.261, 0.147, 61)
  drum(root, 'Finial', m.brass, 1.307, 1.329, 0.031, 0.029, 21)
  torus(root, 'Cap edge', m.brass, 0, 1.232, 0, 0.261, 0.00711, 61, 9).rotation.x = PI / 2
  for (const y of [-1, 1]) {
    const q = throat.y + y * 0.0329
    box(root, 'Slot rail', m.brass, 0, q, 0.172, 0.294, 0.0221, 0.144, 0.0036, 2)
  }
  for (const side of [-1, 1]) {
    box(root, 'Slot jamb', m.brass, side * 0.136, throat.y, 0.169, 0.026, 0.066, 0.151, 0.0046, 2)
    box(root, 'Intake wall', m.iron, side * 0.121, throat.y, 0.045, 0.008, 0.047, 0.212, 0.0017, 1)
    machineScrew(root, m, [side * 0.139, throat.y, 0.244], [0, 0, 1], 0.0063, 'slot', m.brass)
  }
  block(root, 'Inside', m.inside, 0, throat.y, -0.057, 0.255, 0.087, 0.036)
  box(root, 'Escutcheon', m.dark, 0, 0.683, 0.198, 0.216, 0.372, 0.036, 0.009, 2)
  box(root, 'Door', m.paint, 0, 0.685, 0.211, 0.205, 0.358, 0.022, 0.005, 2)
  box(root, 'Tablet border', m.brass, 0, 0.723, 0.226, 0.163, 0.231, 0.02, 0.0048, 1)
  part(root, 'Collection hours', new T.PlaneGeometry(0.147, 0.209), plaque, 0, 0.723, 0.2362, false)
  for (const y of [0.558, 0.817]) {
    cylinderPost(root, 'Door hinge', m.brass, -0.108, y, 0.211, 0.00841, 0.047, 11)
  }
  box(root, 'Lock', m.brass, 0.0711, 0.562, 0.226, 0.04, 0.052, 0.017, 0.005, 1)
  block(root, 'Key hole', m.inside, 0.072, 0.565, 0.236, 0.0061, 0.0177, 0.003)
  const stall = group(root, 'Destination board')
  for (const sign of [-1, 1]) {
    const x = 0.204 * sign
    cylinderPost(stall, 'Support', m.frame, x, 1.132, -0.187, 0.01411, 0.534)
    cylinderPost(stall, 'Bracket', m.iron, x, 1.216, -0.187, 0.0212, 0.113)
  }
  box(stall, 'Directional sign', m.frame, 0, 1.574, -0.177, 0.788, 0.238, 0.031, 0.011, 2)
  for (const sign of [-1, 1])
    for (const side of [-1, 1]) {
      rivet(stall, m.brass, [0.371 * sign, 1.574 + 0.094 * side, -0.161], [0, 0, 1], 0.00631)
    }
}
function printSign(canvas, job) {
  const ctx = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height
  ctx.fillStyle = '#183930'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#e7d7aa'
  ctx.lineWidth = 5
  ctx.strokeRect(9, 9, w - 18, h - 18)
  type(
    ctx,
    job.name,
    w * 0.5,
    h * 0.391,
    151,
    '#fff1d2',
    '"Astra Serif", "Songti SC", serif',
    700,
    17,
    w * 0.875,
  )
  type(ctx, 'POST   /   ' + code(job.id), w * 0.5, h * 0.792, 51, '#d3bd8a', 'serif', 700, 10)
}
function sign(root) {
  if (typeof document === 'undefined') return () => {}
  const canvas = document.createElement('canvas')
  canvas.width = 1536
  canvas.height = 426
  const map = new T.CanvasTexture(canvas)
  map.anisotropy = 12
  map.colorSpace = T.SRGBColorSpace
  const surface = new T.MeshStandardMaterial({ map, roughness: 0.703 })
  part(root, 'Painted name', new T.PlaneGeometry(0.765, 0.217), surface, 0, 1.574, -0.1607, false)
  return (job) => {
    printSign(canvas, job)
    map.needsUpdate = true
  }
}

export function postLocation(job) {
  const d = job.at + postLead
  const p = terrainPoint(d, edge, -1)
  const station = track(d)
  return { origin: p, yaw: -station.yaw - 0.193 }
}
export function clearLetterBox(s, side, d) {
  if (side > 0 || d > 1.1) return false
  let lo = 0,
    hi = addresses.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (addresses[mid].at + postLead < s - 1.057) lo = mid + 1
    else hi = mid
  }
  return lo < addresses.length && Math.abs(addresses[lo].at + postLead - s) < 1.058
}

// In bicycle coordinates, carry the letter out in front of the wing and
// above the handlebar before letting it settle level with the brass slot.
function passage(start, end, pose, rotation) {
  const a = start.clone().addScaledVector(pose.up, 0.241).addScaledVector(pose.right, 0.061)
  const b = pose.forward
    .clone()
    .multiplyScalar(-0.173)
    .addScaledVector(pose.up, 1.228)
    .addScaledVector(pose.right, 0.548)
  const c = pose.forward
    .clone()
    .multiplyScalar(0.691)
    .addScaledVector(pose.up, 1.285)
    .addScaledVector(pose.right, 0.432)
  const d = pose.forward
    .clone()
    .multiplyScalar(1.19)
    .addScaledVector(pose.up, 1.301)
    .addScaledVector(pose.right, -0.546)
  const e = end.clone().add(V(0, 0.034, 0.412).applyQuaternion(rotation))
  const f = end.clone().add(V(0, 0, 0.117).applyQuaternion(rotation))
  const g = end.clone().add(V(0, 0, -0.136).applyQuaternion(rotation))
  return [start, a, b, c, d, e, f, g]
}
const bends = Object.freeze([0, 0.127, 0.304, 0.489, 0.696, 0.817, 0.884, 1])
export function letterPose(t, sleeve, slot, mailRotation, pose, worldLetter) {
  const start = sleeve.getWorldPosition(V())
  const route = passage(start, slot, pose, mailRotation)
  const u = clamp(t / sealTime)
  let j = 0
  while (j < bends.length - 2 && u > bends[j + 1]) j++
  const p = (u - bends[j]) / (bends[j + 1] - bends[j])
  const from = route[j],
    to = route[j + 1]
  if (j === 6) worldLetter.position.copy(from).lerp(to, p)
  else {
    const left = route[Math.max(0, j - 1)]
    const right = route[Math.min(j + 2, route.length - 1)]
    const h0 = from.clone().addScaledVector(to.clone().sub(left), j === 0 ? 0.097 : 0.141)
    const h1 = to.clone().addScaledVector(from.clone().sub(right), 0.164)
    new T.CubicBezierCurve3(from, h0, h1, to).getPoint(p, worldLetter.position)
  }
  const turn = mailRotation.clone().multiply(insert)
  sleeve.getWorldQuaternion(worldLetter.quaternion)
  worldLetter.quaternion.slerp(turn, smooth(0.123, 0.838, u))
  const flutter = smooth(0.079, 0.271, u) * smooth(0.857, 0.657, u)
  worldLetter.rotateOnAxis(halfTurn, 0.433 * flutter * sin(u * 13.61))
  worldLetter.rotateY(0.423 * flutter * sin(u * 18.24))
  return u
}
export function roadsidePost(parent, carrier) {
  const root = group(parent, 'Mail exchange')
  const pillar = group(root, 'Pillar box')
  const m = reds()
  const casting = group(pillar, 'Cast iron')
  stock(casting, m)
  batch(casting)
  const updateSign = sign(pillar)
  const lid = group(pillar, 'Slot flap', 0, throat.y + 0.0198, 0.2241)
  box(lid, 'Hinged plate', m.iron, 0, -0.0191, 0, 0.2377, 0.0391, 0.00467, 0.00111, 1)
  box(lid, 'Flap edge', m.brass, 0, -0.038, 0.0014, 0.2334, 0.00441, 0.00435, 0.0012, 1)
  const tab = group(pillar, 'Collection flag', 0.215, 0.824, 0)
  block(tab, 'Flag staff', m.brass, 0, 0.133, 0, 0.011, 0.277, 0.015)
  const pennant = polygon([
    [0, 0.192],
    [0.121, 0.221],
    [0.08, 0.247],
    [0.117, 0.283],
    [0, 0.283],
  ])
  plate(tab, 'Flag', m.paint, pennant, 0.0087, 0, 0.00124, 1)
  rivet(tab, m.brass, [0, 0, 0.009], [0, 0, 1], 0.0132)
  const loose = envelope(root)
  const marker = V(),
    slot = V()
  let showing = null,
    station = null
  reflected(root)
  function update(state, pose) {
    const { d, phase, job, last, mail } = state
    let chosen = job
    if (last && d - last.at < 45) chosen = last
    if (job) addressEnvelope(job)
    root.visible = !!chosen && Math.abs(chosen.at - d) < 140
    if (!root.visible) return null
    if (chosen.id !== showing) {
      showing = chosen.id
      station = postLocation(chosen)
      updateSign(chosen)
    }
    pillar.position.copy(station.origin).sub(pose.origin)
    pillar.quaternion.setFromAxisAngle(vertical, station.yaw)
    const posted = chosen === last
    const live = chosen === job && phase === 'mail'
    loose.visible = live && mail < sealTime
    lid.rotation.x = live ? 1.429 * smooth(0.957, 1.228, mail) * smooth(1.694, 1.497, mail) : 0
    tab.rotation.z = -1.563 * (1 - (posted ? 1 : live ? smooth(sealTime, sealTime + 0.284, mail) : 0))
    marker.copy(labelAnchor).applyQuaternion(pillar.quaternion).add(pillar.position)
    slot.copy(throat).applyQuaternion(pillar.quaternion).add(pillar.position)
    if (loose.visible) {
      letterPose(mail, carrier.bike.bags.letter, slot, pillar.quaternion, pose, loose)
    }
    return chosen === job ? marker : null
  }
  return { root, pillar, marker, loose, slot, update }
}
