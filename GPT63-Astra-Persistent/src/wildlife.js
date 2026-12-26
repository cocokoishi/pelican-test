import { group, rod, box } from './shape.js'
import { batch, round } from './scenery.js'
const white = 0xfffcf2,
  navy = 0x173553
function gull(scene, mail) {
  const g = group(scene),
    f = group(g)
  round(f, white, 0, 0, 0, 0.431, 0.165, 0.147)
  round(f, white, 0.268, 0.084, 0, 0.182, 0.166, 0.164)
  round(f, 0xffad20, 0.468, 0.058, 0, 0.155, 0.05, 0.079)
  for (let s of [-1, 1]) round(f, navy, 0.337, 0.109, 0.141 * s, 0.036, 0.043, 0.024)
  round(f, white, -0.415, 0.032, 0, 0.225, 0.043, 0.166, -0.238)
  if (mail) {
    box(f, 0xff6432, 0, -0.204, 0, 0.464, 0.309, 0.069)
    box(f, 0xfff3dc, 0, -0.204, 0, 0.431, 0.266, 0.083)
    for (let d of [-1, 1])
      for (let s of [-1, 1]) rod(f, 0xff6432, [0.221 * s, -0.069, 0.045 * d], [0, -0.236, 0.045 * d], 0.014)
  }
  batch(f)
  const wings = []
  for (let s of [-1, 1]) {
    const w = group(g, -0.046, 0.047, 0.067 * s)
    round(w, white, 0, 0.138, 0.38 * s, 0.186, 0.085, 0.483).rotation.x = -s * 0.282
    round(w, navy, -0.083, 0.194, 0.953 * s, 0.126, 0.056, 0.392).rotation.x = s * 0.29
    batch(w)
    wings.push(w)
  }
  return {
    g,
    flap(t) {
      wings.forEach((w, i) => (w.rotation.x = (i ? 1 : -1) * (0.37 * Math.sin(t * 4.1) - 0.19)))
    },
  }
}
export function wildlife(scene) {
  const flock = Array.from({ length: 6 }, () => gull(scene, false)),
    courier = gull(scene, true)
  return (s, t) => {
    flock.forEach(({ g, flap }, i) => {
      const a = i % 3,
        j = Math.floor(i / 3)
      g.position.set(
        17 - ((t * 0.894 + 8 + 26 * j + a * 1.922) % 46),
        5.186 + 0.382 * a + 0.19 * Math.sin(t * 1.3 + a),
        -21 - j * 6 + Math.cos(i * 3.2) * 0.28,
      )
      g.rotation.y = Math.PI
      g.scale.setScalar(0.694)
      flap(t + 1.7 * i)
    })
    courier.g.visible = !!s.event && (!s.preview || s.retry)
    if (courier.g.visible) {
      const { offset, collected, golden } = s.event
      courier.g.position.set(
        2.49 - 0.000025 * offset ** 3,
        3.913 + (golden ? 1.8 : 0) + 0.227 * Math.sin(t * 2) + 0.00094 * offset ** 2,
        -4.38,
      )
      courier.g.rotation.z = collected ? 0.327 : 0
      courier.flap(t * 1.66)
    }
  }
}
