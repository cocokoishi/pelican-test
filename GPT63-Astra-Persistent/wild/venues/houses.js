// Gabled harbour architecture. Gables, drip edges and shutters have their
// own relief. Clay, plank and rendered masonry surfaces use a metre grid.
import { T, PI, C, cos, seed } from '../lib/space.js'
import { pbr, shadeHook } from '../lib/pbr.js'
import { kit, surface, projected } from './kit.js'

const ink = 0x202524,
  iron = 0x3a4543,
  ivory = 0xf1e9d7,
  chalk = 0xd5c6ac
const timber = 0x523c30,
  sea = 0x1b4c64,
  shade = 0x30281e,
  brick = 0xa15737
const styles = [
  // width, floor count, depth, roof pitch, structural accent
  [6.341, 1, 5.194, 0.453, sea],
  [7.13, 2, 6.071, 0.366, 0x386d60],
  [5.678, 3, 5.489, 0.447, 0x28516b],
  [7.761, 1, 6.251, 0.616, 0x855333],
  [6.937, 2, 5.63, 0.583, 0x614734],
]
function masonry(w, d, h, pitch) {
  const shell = new T.Shape()
  shell.moveTo(-d * 0.5, -0.234)
  shell.lineTo(d * 0.5, -0.234)
  shell.lineTo(d * 0.5, h)
  shell.lineTo(0, h + d * 0.5 * Math.tan(pitch))
  shell.lineTo(-d * 0.5, h)
  shell.closePath()
  const g = new T.ExtrudeGeometry(shell, { depth: w, steps: 1, bevelEnabled: false })
  g.rotateY(0.5 * PI)
  g.translate(-w * 0.5, 0, 0)
  return projected(g, 2.672, 2.672)
}
function tile(w, d, h, pitch) {
  const roof = kit('Overlapping tiles')
  const eave = d * 0.5 + 0.389,
    peak = h + 0.5 * d * Math.tan(pitch)
  const rise = peak - 0.5 * eave * Math.tan(pitch)
  for (const side of [-1, 1]) {
    roof.box(0xffffff, 0, rise + 0.104, side * eave * 0.5, w + 0.673, 0.142, eave / cos(pitch) + 0.039, [
      side * pitch,
      0,
      0,
    ])
  }
  const g = roof.build()
  projected(g, 3.228, 2.481)
  const { position, normal, uv } = g.attributes
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(normal.getY(i)) < 0.77) continue
    uv.setXY(i, position.getX(i) / 3.121, Math.abs(position.getZ(i)) / (2.66 * cos(pitch)))
  }
  return g
}
function awning(fine, x, y, z, w, accent) {
  const drops = 15
  const slant = 0.367
  for (let i = 0; i < drops; i++) {
    const color = i % 2 ? ivory : accent
    const dx = x - w * 0.5 + (w * (i + 0.5)) / drops
    fine.box(color, dx, y - 0.31, z + 0.871, w / drops + 0.001, 0.052, 1.818, [slant, 0, 0])
    fine.box(color, dx, y - 0.724, z + 1.711, w / drops + 0.002, 0.203, 0.036)
    if (i === 0 || i === drops - 1) {
      fine.post(iron, [dx, y - 1.31, z + 0.054], [dx, y - 0.589, z + 1.72], 0.024)
    }
  }
  fine.post(iron, [x - w * 0.5, y - 0.639, z + 1.721], [x + w * 0.5, y - 0.639, z + 1.721], 0.019)
}
function assembly(id) {
  const [w, floors, d, pitch, accent] = styles[id]
  const r = seed(273171 + 934 * id)
  const level = 2.961
  const h = floors * level + 0.137
  const top = h + 0.5 * d * Math.tan(pitch)
  const eaves = h - 0.343 * Math.tan(pitch)
  const trim = kit('Rendered surrounds and aged zinc')
  const glass = kit('Fenestration')
  const detail = kit('Louvres and window boxes')
  const z = 0.5 * d
  const x = 0.5 * w
  const snow = kit('Roof snow')
  for (const side of [-1, 1]) {
    const lip = z + 0.383
    const end = side * (x + 0.24)
    const sign = side < 0 ? -1 : 1
    trim.box(shade, 0, eaves - 0.071, side * (z + 0.172), w + 0.575, 0.221, 0.447)
    trim.box(0x827c69, 0, eaves - 0.037, side * lip, w + 0.588, 0.143, 0.13)
    trim.post(
      iron,
      [-x - 0.341, eaves - 0.133, side * (lip + 0.058)],
      [x + 0.341, eaves - 0.133, side * (lip + 0.058)],
      0.081,
    )
    trim.post(
      0x575d51,
      [sign * (x - 0.173), 0.16, side * (z + 0.083)],
      [sign * (x - 0.173), eaves - 0.121, side * (z + 0.083)],
      0.063,
    )
    trim.post(iron, [end, top + 0.082, 0], [end, eaves + 0.094, lip], 0.113, 0.113, 10)
    trim.post(iron, [end, top + 0.082, 0], [end, eaves + 0.094, -lip], 0.113, 0.113, 10)
    trim.box(ink, end - (0.207 + 0.02) * side, h + 0.474, 0, 0.062, 0.457, 0.69)
    trim.box(0x99917f, end - (0.194 + 0.017) * side, h + 0.526, 0, 0.068, 0.286, 0.523)
    const q = x - 0.069
    for (let j = 0; j < Math.floor(h / 1.172); j++)
      detail.box(0xd7c9af, side * (q - 0.045), 0.32 + 1.172 * j, z + 0.017, 0.273, 0.167, 0.066)
    for (let i = 0; i < 9; i++) {
      const xx = -x + (w * i) / 8
      detail.box(timber, xx, eaves - 0.153, side * (z + 0.217), 0.093, 0.152, 0.573, [pitch * side, 0, 0])
    }
    const rise = top - 0.5 * lip * Math.tan(pitch)
    snow.box(0xf2f5f5, 0, rise + 0.196, side * lip * 0.5, w + 0.658, 0.184, lip / cos(pitch) + 0.086, [
      side * pitch,
      0,
      0,
    ])
  }
  trim.post(0x7b4b35, [-x - 0.334, top + 0.126, 0], [x + 0.334, top + 0.126, 0], 0.128, 0.128, 12)
  trim.box(0x857863, 0, 0.185, 0, w + 0.082, 0.414, d + 0.073)
  trim.box(0xe0dbce, 0, 0.431, 0, w + 0.112, 0.086, d + 0.111)
  for (let i = 1; i < floors; i++) trim.box(chalk, 0, level * i, 0, w + 0.194, 0.157, d + 0.182)
  const stackX = x * 0.531,
    stackY = top + 0.519
  trim.box(0xd7bd96, stackX, stackY - 0.961, -0.913, 0.654, 1.976, 0.652)
  trim.box(shade, stackX, stackY + 0.059, -0.913, 0.8, 0.101, 0.814)
  trim.box(brick, stackX, stackY + 0.131, -0.913, 0.797, 0.078, 0.806)
  for (const dir of [-1, 1]) {
    trim.post(
      0x8a4e35,
      [stackX + dir * 0.163, stackY + 0.142, -0.916],
      [stackX + dir * 0.163, stackY + 0.436, -0.916],
      0.119,
      0.139,
      11,
    )
    trim.post(
      ink,
      [stackX + dir * 0.163, stackY + 0.426, -0.916],
      [stackX + dir * 0.163, stackY + 0.456, -0.916],
      0.106,
    )
  }
  function window(face, cent, y, span, ht, shutters) {
    const main = face === 0
    const skin = main ? z : x
    const col = () => (r() > 0.363 ? 0xf3c68d : 0x473c28)
    function panel(to, c, dx, dy, dz, width, height, depth, rx = 0) {
      if (main) to.box(c, cent + dx, y + dy, skin + dz, width, height, depth, [rx, 0, 0])
      else to.box(c, face * (skin + dz), y + dy, cent + dx, depth, height, width, [0, 0, -face * rx])
    }
    panel(trim, ivory, 0, 0.033, 0.041, span + 0.302, ht + 0.261, 0.123)
    panel(trim, 0x2c3333, 0, 0, 0.127, span + 0.097, ht + 0.127, 0.104)
    panel(glass, col(), 0, 0, 0.181, span - 0.024, ht - 0.022, 0.024)
    panel(trim, ivory, 0, 0, 0.222, 0.055, ht, 0.077)
    panel(trim, ivory, 0, ht * 0.184, 0.221, span, 0.057, 0.068)
    panel(trim, 0xb2a69a, 0, -0.5 * ht - 0.112, 0.151, span + 0.391, 0.154, 0.336)
    if (!shutters) return
    for (const s of [-1, 1]) {
      const ax = s * (span * 0.5 + 0.183 + 0.25 * span)
      panel(trim, accent, ax, 0, 0.089, span * 0.447, ht + 0.132, 0.112)
      panel(detail, ink, ax, 0.02, 0.154, span * 0.331, ht - 0.147, 0.022)
      for (let k = 0; k < 10; k++)
        panel(
          detail,
          accent,
          ax,
          ((ht - 0.164) * (k - 4.5)) / 10,
          0.162,
          span * 0.358,
          ht * 0.077,
          0.068,
          0.446,
        )
      for (const e of [-1, 1])
        panel(detail, 0x75604b, ax - s * span * 0.183, e * 0.373 * ht, 0.177, 0.071, 0.091, 0.056)
    }
  }
  for (let story = 0; story < floors; story++) {
    const yy = story * level
    for (let j = 0; j < 3; j++) {
      const xx = (j - 1) * w * 0.311
      if (j === 1 && story === 0) continue
      window(0, xx, yy + 1.686, id === 2 ? 0.813 : 0.941, 1.247, id !== 3)
    }
    for (const face of [-1, 1])
      for (let k = 0; k < 2; k++) window(face, (k - 0.5) * d * 0.49, yy + 1.659, 1.073, 1.251, false)
    if (story === 1) {
      const width = w * 0.673
      trim.box(0xbfb6a8, 0, yy - 0.091, z + 0.55, width + 0.37, 0.2, 1.34)
      for (let i = 0; i <= 15; i++) {
        const at = width * (i / 15 - 0.5)
        trim.box(iron, at, yy + 0.47, z + 1.136, 0.047, 0.95, 0.046)
      }
      for (const dy of [0.293, 0.899]) trim.box(iron, 0, yy + dy, z + 1.137, width + 0.149, 0.074, 0.077)
      for (const side of [-1, 1]) {
        trim.box(iron, side * width * 0.5, yy + 0.899, z + 0.604, 0.061, 0.073, 1.094)
        trim.post(
          iron,
          [side * width * 0.42, yy - 0.73, z + 0.038],
          [side * width * 0.42, yy - 0.163, z + 0.979],
          0.067,
        )
        detail.box(brick, side * width * 0.419, yy + 0.461, z + 1.201, 0.563, 0.315, 0.221)
        for (let i = 0; i < 4; i++)
          detail.ball(
            i % 3 ? 0x435023 : 0xaf2c4b,
            side * width * 0.419 + (r() - 0.5) * 0.526,
            yy + 0.662,
            z + 1.274,
            0.119,
            0.172,
            0.123,
          )
      }
    }
  }
  trim.box(ivory, 0, 1.184, z + 0.091, 1.44, 2.597, 0.19)
  trim.box(0x241d17, 0, 1.169, z + 0.184, 1.204, 2.402, 0.136)
  trim.box(accent, 0, 1.17, z + 0.283, 1.033, 2.279, 0.189)
  for (const side of [-1, 1])
    for (const y of [0.658, 1.625]) {
      trim.box(timber, side * 0.224, y, z + 0.38, 0.357, 0.787, 0.041)
      trim.box(accent, side * 0.224, y, z + 0.409, 0.293, 0.703, 0.036)
    }
  detail.ball(0xac7a32, 0.391, 1.064, z + 0.481, 0.06, 0.067, 0.059)
  trim.box(0x978979, 0, 0.029, z + 0.356, 1.623, 0.171, 0.623)
  if (id === 0 || id === 3) awning(detail, 0, 2.644, z, w * 0.796, id === 0 ? 0x2b6475 : 0xb4432b)
  if (id === 1 || id === 3) {
    detail.post(iron, [-1.13, top - 0.03, 0.073], [-1.13, top + 1.928, 0.073], 0.039)
    for (let i = 0; i < 4; i++)
      detail.post(iron, [-1.46, top + 1.679, 0.191 * i], [-0.865, top + 1.679, 0.191 * i], 0.013)
  }
  const wall = masonry(w, d, h, pitch),
    roof = tile(w, d, h, pitch)
  return { wall, roof, trim: trim.build(), detail: detail.build(), glass: glass.build(), snow: snow.build() }
}
const paints = [0xfff9e8, 0xfbdfbd, 0xf7cab8, 0xfffdef, 0xffebc4, 0xf7e9da, 0xbed4d2]
const tiles = [0x954c36, 0xbc6441, 0x8c4931, 0x7b694e, 0x943a26]
const coastal = [0x315577, 0x3769a2, 0x295375, 0x1b4365, 0x445f78]
export function houseFamily() {
  const templates = styles.map((_, id) => assembly(id))
  const plaster = pbr('masonry/white_plaster_rough_01', { roughness: 0.899, scale: 0.696, gloss: 0.576 })
  const clay = pbr('masonry/clay_roof_tiles_02', { roughness: 0.837, scale: 0.94 })
  shadeHook(clay, 'glazed-pantile', (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
   vec3 tileTint=texture2D(map,vMapUv).rgb;
   float slip=dot(tileTint,vec3(.33,.55,.12));
   diffuseColor.rgb*=clamp(.13+4.31*slip,.113,1.48);
  `,
    )
  })
  const trim = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.693, metalness: 0.084 })
  const snow = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.779 })
  const pane = new T.MeshStandardMaterial({
    color: 0x20323e,
    vertexColors: true,
    roughness: 0.17,
    metalness: 0.635,
    emissive: 0xffa148,
    emissiveIntensity: 0.021,
    envMapIntensity: 1.27,
  })
  shadeHook(pane, 'lit-rooms', (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
    #include <emissivemap_fragment>
    totalEmissiveRadiance*=vColor.rgb;
  `,
    )
  })
  const hist = {
    wall: [plaster, 540],
    roof: [clay, 503],
    glass: [pane, 436],
    trim: [trim, 369],
    detail: [trim, 136],
    snow: [snow, 467],
  }
  const family = {}
  for (const [k, [mat, far]] of Object.entries(hist)) {
    family[k] = surface(
      templates.map((t) => t[k]),
      mat,
      { variants: true, far, mirror: k !== 'detail', penumbra: k === 'wall' || k === 'roof' },
    )
  }
  function cottage(add, where, yaw, r, id, blue = false, ice = false, scale = 1) {
    const angle = [0, yaw, 0]
    const light = paints[Math.floor(paints.length * r())]
    const roof = blue ? coastal : tiles
    const dye = roof[Math.floor(roof.length * r())]
    add('wall', where, angle, scale, C(light).multiplyScalar(1.341), id)
    add('roof', where, angle, scale, dye, id)
    if (ice) add('snow', where, angle, scale, 0xffffff, id)
    add('glass', where, angle, scale, 0xffffff, id)
    add('trim', where, angle, scale, 0xffffff, id)
    add('detail', where, angle, scale, 0xffffff, id)
  }
  function illuminate(dark) {
    pane.emissiveIntensity = 0.018 + 2.13 * dark * dark
  }
  return { family, cottage, illuminate, templates }
}
