import { T, group, box, mesh } from '../shape.js'
import { batch, round } from '../scenery.js'
import { count, tau, deck, arc, place } from './orbit.js'

const enamel = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.59, side: T.DoubleSide })
const white = 0xfff4cc,
  blue = 0x087eb0,
  coral = 0xe43424
function drum(p, r, width, z, color) {
  const m = mesh(p, new T.CylinderGeometry(r, r, width, 240, 1, true), color, 0, 0, z)
  m.rotation.x = Math.PI / 2
}
function face(p, inner, outer, z, color) {
  mesh(p, new T.RingGeometry(inner, outer, 240), color, 0, 0, z)
}

// The bridge has airmail stripes on its fascia, and an unbroken surface
// at the rolling radius of the tyres. Short radial braces carry the deck.
export function viaduct(root) {
  const g = group(root)
  drum(g, deck, 1.49, 0, 0xf2ae69)
  drum(g, deck - 0.29, 1.53, 0, 0x803a32)
  for (const side of [-1, 1]) {
    face(g, deck - 0.33, deck, 0.745 * side, 0xb66b48)
    face(g, deck - 0.28, deck - 0.12, 0.75 * side, 0x6d4050)
    face(g, deck - 0.14, deck - 0.04, 0.765 * side, white)
    drum(g, deck + 0.009, 0.046, 0.535 * side, white)
    drum(g, deck + 0.015, 0.17, 0.677 * side, white)
    drum(g, deck - 0.29, 0.109, 0.76 * side, 0xf2bc5e)
    face(g, deck - 0.332, deck - 0.266, 0.81 * side, 0xf4a94c)
  }
  for (let j = 0; j < count * 8; j++) {
    const a = (tau * (j + 0.5)) / (count * 8)
    const row = place(group(g), a, 0, deck)
    for (const side of [-1, 1]) {
      box(row, j % 2 ? white : j % 4 ? blue : coral, 0, -0.035, 0.711 * side, 0.338, 0.156, 0.187)
      if (j % 2) box(row, white, 0, 0.012, 0.362 * side, 0.365, 0.01, 0.045)
    }
    if (j % 2) continue
    // Each pair of slim piers has a flared foot and two diagonal braces.
    for (const side of [-1, 1]) {
      const z = 0.507 * side
      box(row, 0xdd8151, 0, -0.67, z, 0.094, 0.98, 0.111)
      box(row, 0xffcd80, 0, -0.82, z, 0.163, 0.088, 0.155)
      box(row, 0x743f3e, 0, -0.965, z, 0.189, 0.187, 0.221)
      for (const dir of [-1, 1])
        box(row, 0xac5534, 0.127 * dir, -0.49, z, 0.064, 0.429, 0.085).rotation.z = -0.692 * dir
    }
  }
  const m = batch(g, enamel)
  m.receiveShadow = true
  m.castShadow = true
}
export function flagPosts(root) {
  const flags = []
  for (let i = 0; i < count; i++) {
    const g = place(group(root), i * arc - 0.043, 0, deck)
    const sign = group(g, 0, -0.02, -0.866)
    box(sign, 0x223456, 0, 0.37, 0, 0.06, 0.747, 0.06)
    round(sign, 0xffba2d, 0, 0.761, 0, 0.075, 0.075, 0.075)
    box(sign, white, 0, 0.11, 0, 0.134, 0.223, 0.138)
    const flag = box(sign, new T.MeshLambertMaterial({ color: coral }), 0.184, 0.56, 0, 0.326, 0.229, 0.055)
    const pip = box(sign, white, 0.18, 0.56, 0.032, 0.15, 0.048, 0.02)
    const carrier = group(sign)
    carrier.add(flag, pip)
    const fixed = group(sign)
    fixed.add(...sign.children.filter((m) => m.isMesh))
    batch(fixed, enamel)
    flags.push({ flag, carrier })
  }
  let delivered = -1
  return (n, t) => {
    for (let j = 0; j < flags.length; j++) {
      const { flag, carrier } = flags[j]
      if (delivered !== n) flag.material.color.set(j < n ? 0x00b875 : coral)
      carrier.rotation.y = 0.2 * Math.sin(t * 3.61 + j * 1.7)
    }
    delivered = n
  }
}
