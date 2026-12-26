import { T, group, mesh, box, rod } from '../shape.js'
import { batch, rand, round, cone, sailboat } from '../scenery.js'
import { landmarkModel } from '../landmarks.js'
import { routes, regions } from '../routes.js'
import { seaLevel, arc, tau, lon, place } from './orbit.js'

const ivory = 0xfff8d6
const schist = 0x3c6e7f
const foliage = [0x35a869, 0x729733, 0x93c146, 0x88b977, 0xb63210, 0xfa76a8, 0xffffff, 0x296d6f]
const tops = [0xa2ce62, 0xb5d954, 0xedd945, 0xffb268, 0xfaad39, 0xe0a3c2, 0xe9fbff, 0x51bda8]
const coast = [0xeac684, 0xeeb580, 0xbc7b47, 0xbd522b, 0xba6238, 0x956498, 0x71aace, 0x739fa8]
const leafy = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
const vertexMat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.82 })
const ice = 0xc7f6ff
const bank = 0.327

// Parametric coastlines in spherical coordinates. Build inward from the
// turquoise shoal, via surf, a warm sand rim and two steep rock terraces.
function island(root, r, center, lat, span, width, key) {
  const points = [],
    colors = [],
    indices = []
  const color = new T.Color()
  const bands = [
    [1.16, 0.009, 0x53dfdf],
    [1.1, 0.023, 0x61e4ce],
    [1.084, 0.04, 0xe0ffff],
    [1.065, 0.041, 0xf1ffff],
    [1.058, 0.053, r === 6 ? ice : 0xf2d291],
    [1, 0.065, r === 6 ? ice : 0xffd68d],
    [0.982, 0.094, coast[r]],
    [0.952, 0.254, coast[r]],
    [0.92, bank - 0.042, tops[r]],
    [0.9, bank, tops[r]],
    [0.62, bank + 0.02, tops[r]],
    [0.29, bank + 0.032, tops[r]],
    [0, bank + 0.04, tops[r]],
  ]
  const steps = 80
  for (let j = 0; j < bands.length; j++) {
    const [k, height, c] = bands[j]
    for (let i = 0; i < steps; i++) {
      const a = (tau * i) / steps
      const d =
        k * (1 + 0.048 * Math.sin(4 * a + key) + 0.073 * Math.cos(7 * a - key) + 0.027 * Math.cos(13 * a))
      const lon0 = center + span * d * Math.sin(a)
      const lat0 = lat + width * d * Math.cos(a) + 0.033 * k * Math.sin(a * 3 - key)
      points.push(...lon(lon0, lat0, seaLevel + height))
      color.set(c).multiplyScalar(0.94 + 0.05 * Math.cos(a * 6 + key) + 0.05 * Math.sin(8 * a))
      colors.push(color.r, color.g, color.b)
      if (j) {
        const o = j * steps,
          p = o + i,
          q = o + ((i + 1) % steps)
        indices.push(p, q, q - steps, p, q - steps, p - steps)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const m = mesh(root, geo, vertexMat)
  m.castShadow = false
}
function forest(g, r, h) {
  const dark = r === 4 ? 0x974322 : r === 6 ? 0x2c6872 : 0x207f62
  const top = rand() > 0.4 ? foliage[r] : regions[r].leaf
  if (r === 3) {
    cone(g, 0x3d9c72, 0, h * 0.41, 0, 0.116 * h, 0.11 * h, h * 0.83, 6)
    box(g, 0x2b785a, 0, 0.42 * h, 0, 0.57 * h, 0.071 * h, 0.083 * h)
    for (const dir of [-1, 1])
      cone(g, 0x3c9468, dir * h * 0.266, h * 0.54, 0, 0.067 * h, 0.072 * h, h * 0.26, 6)
    return
  }
  cone(g, 0x723923, 0, 0.24 * h, 0, 0.04 * h, 0.061 * h, 0.49 * h, 6)
  if ([0, 1, 5, 7].includes(r)) {
    for (let j = 0; j < 3; j++) {
      const w = h * (j === 1 ? 0.357 : 0.276)
      round(
        g,
        j === 1 ? top : r === 5 ? 0xffb8c5 : dark,
        (j - 1) * h * 0.183,
        (0.56 + (j === 1 ? 0.11 : 0)) * h,
        (j - 1) * h * 0.072,
        w,
        0.337 * h,
        w,
      )
    }
    if (r === 1)
      for (let j = 0; j < 5; j++)
        round(
          g,
          0xff681a,
          Math.sin(2.35 * j) * h * 0.303,
          h * (0.42 + 0.078 * j),
          0.274 * h,
          0.07 * h,
          0.07 * h,
          0.07 * h,
        )
  } else {
    for (let j = 0; j < 3; j++)
      cone(
        g,
        j === 0 ? dark : j === 2 && r === 4 ? 0xffc93e : top,
        0,
        h * (0.416 + j * 0.208),
        0,
        0,
        h * (0.309 - 0.046 * j),
        h * 0.524,
        7,
      )
  }
}
function hamlet(g, c) {
  box(g, 0xfff5bb, 0, 0.182, 0, 0.494, 0.38, 0.357)
  for (const sign of [-1, 1])
    box(g, c, sign * 0.15, 0.414, 0, 0.398, 0.07, 0.485).rotation.z = -sign * 0.551
  box(g, schist, 0, 0.093, 0.181, 0.088, 0.206, 0.017)
  for (const s of [-1, 1]) box(g, 0x13b3ad, 0.156 * s, 0.188, 0.182, 0.086, 0.108, 0.017)
  box(g, 0xa45435, 0.17, 0.497, -0.077, 0.076, 0.161, 0.093)
}
function mountain(g, r, h) {
  const c = r === 3 ? 0xcc5022 : r === 5 ? 0xb181ac : r === 4 ? 0xce6726 : r === 6 ? 0x5b929e : 0x368e7a
  cone(g, c, 0, h * 0.471, 0, 0.023 * h, 0.452 * h, h, 8)
  if (r !== 3) cone(g, r === 4 ? 0xffc777 : ivory, 0, h * 0.779, 0, 0.018 * h, 0.196 * h, h * 0.421, 8)
  else
    for (let j = 0; j < 3; j++)
      cone(
        g,
        0xf49752,
        0,
        h * (0.14 + 0.18 * j),
        0,
        (0.38 - j * 0.077) * h,
        (0.408 - j * 0.077) * h,
        h * 0.083,
        8,
      )
}
const sizes = [
  0.255, 0.142, 0.263, 0.191, 0.188, 0.131, 0.218, 0.235, 0.186, 0.165, 0.192, 0.098, 0.186, 0.19, 0.14,
  0.254, 0.25, 0.255, 0.185, 0.175, 0.198, 0.151, 0.171, 0.25,
]
const yoffset = [
  -0.04, 0.154, 0.026, -0.061, -0.064, 0.077, -0.074, -0.081, 0.107, 0.172, 0.133, 0.087, -0.03, -0.045,
  0.025, 0.34, 0.353, 0.365, -0.02, 0.013, -0.049, 0.177, -0.03, 0.01,
]
function towns(root) {
  const models = []
  for (const { i, kind } of routes) {
    const boat = kind === 'regatta' || kind === 'moon'
    const whale = kind === 'whale'
    const altitude = boat ? 1.064 * sizes[i] : whale ? sizes[i] : bank + 0.04 + yoffset[i]
    const port = place(
      group(root),
      i * arc + (whale ? -0.009 : 0),
      whale ? 0.685 : boat ? 0.455 : 0.62 + 0.035 * Math.sin(3 * i),
      seaLevel + altitude,
    )
    const model = landmarkModel(port, kind)
    model.root.scale.setScalar(sizes[i])
    model.root.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true
        o.receiveShadow = true
      }
    })
    if (whale) {
      const jump = model.root.children[1]
      model.animate = (t) => {
        jump.position.y = -0.792 + 0.515 * Math.cos(1.55 * t)
        jump.rotation.z = 0.137 * Math.cos(1.55 * t - 0.3)
      }
    } else if (kind === 'train') {
      // The original trestle spans two miniature stations.
      const fixed = model.root.children[0]
      fixed.scale.x = 0.58
    }
    models.push(model)
  }
  return (t) => models.forEach((m, i) => m.animate(t + i * 3.714))
}

export function geography(root) {
  const details = group(root)
  for (let r = 0; r < 8; r++) {
    const center = (r * 3 + 1) * arc
    // Open a pair of bays for both regattas and the diving whale. Keep
    // all of the terrain, trees and jetties relative to the reduced coast.
    const mid = center + (r === 0 ? -arc : r === 7 ? arc * 0.49 : 0)
    const span = r === 0 ? 0.125 : r === 7 ? 0.235 : 0.351
    const width = r === 0 ? 0.221 : 0.32
    island(root, r, mid, 0.613, span, width, r * 1.43)
    // Bands of alpine silhouettes on the far side, their summits occasionally
    // visible above the viaduct. Small settlements alternate with forest.
    island(root, r, center, -0.516, 0.349, 0.293, r + 31)
    for (let j = -2; j <= 2; j++) {
      const a = center + j * 0.122
      const mount = place(group(details), a, -0.433 - rand() * 0.235, seaLevel + bank - 0.088)
      mountain(mount, r, 1.27 + 1.77 * rand())
    }
    for (let j = 0; j < 34; j++) {
      const a = (rand() - 0.5) * 0.578
      let lat = (rand() < 0.5 ? 0.433 : 0.775) + 0.062 * (rand() - 0.5)
      if (j > 21) lat = -0.352 - 0.13 * rand()
      if (Math.abs(a) > 0.25) lat += lat < 0 ? -0.08 : lat > 0.61 ? -0.069 : 0.068
      const g =
        lat < 0
          ? place(group(details), center + a, lat, seaLevel + bank - 0.031)
          : place(
              group(details),
              mid + (a * span) / 0.391,
              0.613 + ((lat - 0.613) * width) / 0.369,
              seaLevel + bank - 0.031,
            )
      const f = 0.239 + 0.411 * rand()
      if (j > 21 && j % 4 === 2) hamlet(g, r === 6 ? 0x167cb9 : 0xf6521e)
      else forest(g, r, f)
    }
    for (let j = 0; j < 7; j++) {
      const a = (rand() - 0.5) * span
      const g = place(group(details), mid + a, 0.59 + (rand() - 0.5) * 0.173, seaLevel + bank)
      for (let k = 0; k < 4; k++) {
        const x = 0.31 * (rand() - 0.5)
        round(
          g,
          k === 0 ? ivory : foliage[r],
          x,
          0.04,
          (rand() - 0.5) * 0.251,
          0.053,
          0.069 + 0.11 * rand(),
          0.064,
        )
      }
    }
    const harbor = place(group(details), center + 0.18, 1.031 + 0.037 * rand(), seaLevel)
    sailboat(harbor, 0, 0, 0.343, r % 2 ? 0xff652c : 0x0062aa)
    harbor.translateY(1.14)
    for (let j = 0; j < 6; j++) {
      const a = center + 0.377 + rand() * 0.036
      const banklet = place(group(details), a, 0.344 + 0.054 * j, seaLevel - 0.047)
      const q = 0.114 + rand() * 0.127
      round(banklet, r === 6 ? ice : 0xf0c188, 0, 0, 0, q, q * 0.75, q * 1.28)
    }
    for (const d of r === 0 ? [1] : [-1, 1]) {
      const jetty = place(group(details), mid + span * 0.31 * d, 0.563 - width, seaLevel + 0.138)
      for (let i = 0; i < 8; i++)
        box(jetty, i % 2 ? 0xc7733d : 0xe19346, 0, 0, 0.12 * i, 0.359, 0.06, 0.111)
      for (const side of [-1, 1])
        rod(jetty, 0x894427, [0.166 * side, -0.23, 0], [0.166 * side, 0.066, 0], 0.032)
    }
  }
  const combined = batch(details, leafy)
  combined.castShadow = true
  combined.receiveShadow = true
  return towns(root)
}
