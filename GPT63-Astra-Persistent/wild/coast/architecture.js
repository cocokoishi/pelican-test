import {
  T,
  V,
  C,
  PI,
  TAU,
  cos,
  sin,
  lerp,
  group,
  part,
  block,
  bar,
  grid,
  metal,
  solid,
} from '../lib/space.js'
import { mottled } from '../lib/grain.js'
import { pbr, materialPair } from '../lib/pbr.js'
import { batch } from '../lib/batch.js'

export const buildingAssets = materialPair('land/rock_01')

function limewash(colour) {
  const material = solid(colour, 0.84)
  return mottled(
    material,
    'salt-wash',
    `
   vec2 edge=vec2(.039*vAnatomical.x+.056*vAnatomical.z,vAnatomical.y*.0041);
   vec4 run=texture2D(tissueNoise,edge);
   vec4 patina=texture2D(tissueNoise,vAnatomical.xy*.0124+vAnatomical.z*.0037);
   float soot=smoothstep(.611,.851,.421*run.r+.421*patina.y+.158*cloud.b);
   diffuseColor.rgb*=.783+.162*patina.r+.113*cloud.y+.111*cell.r+.038*pore.r;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.176,.147,.109),soot*.526);
 `,
  )
}
export function yardMaterials() {
  const stone = pbr('land/rock_01', { scale: 0.714, gloss: 0.47, repeat: [2, 1], color: 0xb9b2a4 })
  const m = {
    lime: limewash(0xf2ede1),
    cream: limewash(0xe4d1a9),
    scarlet: limewash(0xad3723),
    grey: limewash(0x8a8174),
    blue: limewash(0x488487),
    dark: metal(0x2c302d, 0.421, 0.712),
    zinc: metal(0x797c77, 0.45, 0.724),
    rust: metal(0x693429, 0.414, 0.736),
    copper: metal(0xbf864a, 0.271, 0.799),
    green: solid(0x1e4943, 0.57),
    timber: solid(0x715341, 0.76),
    door: solid(0x1a302c, 0.631),
    umber: solid(0x3b332a, 0.816),
    shadow: solid(0x282727, 0.854),
    eaves: solid(0x4b4036, 0.796),
    slate: solid(0x474843, 0.616),
    roof: solid(0x80382a, 0.721),
    tile: solid(0x9c4432, 0.722),
    trim: solid(0xd8d1b8, 0.752),
    window: new T.MeshPhysicalMaterial({
      color: 0x223641,
      clearcoat: 1,
      metalness: 0.35,
      roughness: 0.174,
      emissive: 0xffa252,
      emissiveIntensity: 0.034,
    }),
    granite: stone,
  }
  for (const [key, value] of Object.entries(m)) value.name = key
  return m
}
export function drum(root, name, m, y0, y1, rBase, rTop = rBase, segments = 40) {
  const height = y1 - y0
  return part(root, name, new T.CylinderGeometry(rTop, rBase, height, segments), m, 0, y0 + height * 0.5, 0)
}
export function cylinderPost(root, name, m, x, y, z, R, height, n = 13) {
  return part(root, name, new T.CylinderGeometry(R, R, height, n), m, x, y + height * 0.5, z)
}
export function railing(root, m, r, y, posts = 26, h = 1.031) {
  for (let i = 0; i < posts; i++) {
    const angle = (TAU * i) / posts
    cylinderPost(root, 'Stanchion', m, r * cos(angle), y, r * sin(angle), 0.037, h, 7)
  }
  for (const q of [0.27, 0.593, 1]) {
    const mesh = part(
      root,
      'Hand rail',
      new T.TorusGeometry(r, q === 1 ? 0.047 : 0.0269, 6, posts * 2),
      m,
      0,
      y + h * q,
      0,
    )
    mesh.rotation.x = PI / 2
  }
}
function windowFrame(parent, m, x, y, z, scale, shutters = true) {
  const p = group(parent, 'Timber sash', x, y, z)
  p.scale.setScalar(scale)
  block(p, 'Opening', m.shadow, 0, 0, 0, 1.14, 1.609, 0.11)
  block(p, 'Reveal', m.trim, 0, 0, 0.051, 1.057, 1.559, 0.08)
  block(p, 'Glazing', m.window, 0, 0, 0.098, 0.866, 1.386, 0.041)
  block(p, 'Sill', m.grey, 0, -0.788, 0.137, 1.158, 0.103, 0.297)
  block(p, 'Transom', m.trim, 0, 0.181, 0.14, 0.952, 0.049, 0.052)
  block(p, 'Mullion', m.trim, 0, 0, 0.139, 0.051, 1.366, 0.054)
  if (shutters)
    for (const s of [1, -1]) {
      block(p, 'Shutters', m.green, s * 0.798, 0, 0.049, 0.48, 1.492, 0.073)
      for (let i = 0; i < 2; i++)
        block(p, 'Brace', m.door, s * 0.794, 0.703 * (i === 0 ? 1 : -1), 0.084, 0.479, 0.089, 0.048)
    }
  return p
}
export function entrance(root, m, x, y, z, w = 1.04, h = 2.22) {
  const p = group(root, 'Painted door', x, y, z)
  block(p, 'Reveal', m.shadow, 0, h * 0.51, 0, w + 0.34, h + 0.147, 0.089)
  block(p, 'Stone architrave', m.trim, 0, h * 0.52, 0.063, w + 0.27, h + 0.087, 0.13)
  block(p, 'Door leaf', m.door, 0, h * 0.491, 0.139, w, h * 0.993, 0.099)
  for (const s of [-1, 1]) {
    block(p, 'Fielded panel', m.green, s * w * 0.236, h * 0.291, 0.189, w * 0.386, h * 0.429, 0.068)
    block(p, 'Fanlight', m.window, s * w * 0.231, h * 0.746, 0.191, w * 0.389, h * 0.314, 0.071)
  }
  block(p, 'Lintel', m.grey, 0, h + 0.091, 0.21, w + 0.448, 0.161, 0.237)
  block(p, 'Knocker', m.copper, w * 0.366, h * 0.491, 0.237, 0.093, 0.134, 0.082)
  for (let j = 0; j <= 2; j++) {
    block(p, 'Threshold', m.granite, 0, -j * 0.153, 0.177 + 0.221 * j, w + 0.372 + 0.124 * j, 0.161, 0.592)
  }
  return p
}

export function cottage(
  root,
  m,
  {
    x = 0,
    y = 0,
    z = 0,
    yaw = 0,
    w = 7.86,
    h = 3.06,
    d = 4.21,
    pitch = 0.593,
    body = 'lime',
    roof = 'tile',
    detail = true,
  } = {},
) {
  const house = group(root, 'Keeper cottage', x, y, z)
  house.rotation.y = yaw
  const ww = 0.5 * w,
    dd = 0.5 * d
  block(house, 'Plinth', m.grey, 0, -0.27, 0, w + 0.29, 1.29, d + 0.29)
  block(house, 'Rendered wall', m[body], 0, h * 0.5, 0, w, h, d)
  const raise = Math.tan(pitch)
  const top = h + raise * dd
  const span = (dd + 0.309) / cos(pitch)
  for (const side of [-1, 1]) {
    const gable = grid((u, v) => V(side * ww, lerp(h, top, v), lerp(-dd, dd, u) * (1 - v)), 8, 6, {
      flip: side === 1,
    })
    part(house, 'Gable end', gable, m[body])
    const end = side * dd
    const roofTile = block(
      house,
      'Pitched roof',
      m[roof],
      0,
      top - sin(pitch) * 0.5 * span + 0.076,
      side * (dd + 0.309) * 0.5,
      w + 0.66,
      0.207,
      span,
    )
    roofTile.rotation.x = side * pitch
    block(house, 'Eave', m.eaves, 0, h - raise * 0.18, side * (dd + 0.261), w + 0.682, 0.212, 0.181)
    if (detail) {
      const x0 = ww + 0.311
      for (let j = 0; j < 12; j++) {
        const r = (j + 0.577) / 12
        const z0 = (dd + 0.308) * r
        const band = block(
          house,
          'Tile course',
          roof === 'slate' ? m.dark : m.roof,
          0,
          top - z0 * raise + 0.204,
          side * z0,
          w + 0.651,
          0.048,
          0.091,
        )
        band.rotation.x = pitch * side
      }
      for (const sign of [-1, 1]) {
        bar(
          house,
          'Wind board',
          m.trim,
          [x0 * sign, top + 0.108, 0],
          [x0 * sign, h - raise * 0.235, end + side * 0.331],
          0.104,
        )
      }
    }
    for (const s of [-1, 1]) {
      const p = windowFrame(house, m, w * 0.313 * s, h * 0.514, end, 0.827, detail)
      if (side < 0) p.rotation.y = PI
      if (detail)
        cylinderPost(
          house,
          'Drain pipe',
          m.zinc,
          ww * 0.955 * s,
          0.096,
          end + side * 0.071,
          0.059,
          h - 0.194,
          7,
        )
    }
    const endWall = windowFrame(house, m, ww * side, top - 0.757, 0, 0.65, false)
    endWall.rotation.y = (side * PI) / 2
  }
  entrance(house, m, 0, 0.189, dd, 1.112, h * 0.714)
  bar(house, 'Ridge tile', m[roof], [-ww - 0.413, top + 0.192, 0], [ww + 0.413, top + 0.192, 0], 0.132)
  const chimneyX = ww * 0.647
  block(house, 'Chimney', m.grey, chimneyX, top - 0.036, -0.526, 0.747, 2.213, 0.71)
  block(house, 'Chimney cap', m.eaves, chimneyX, top + 1.071, -0.526, 0.833, 0.112, 0.834)
  for (const d of [-1, 1])
    cylinderPost(house, 'Chimney pot', m.roof, chimneyX + 0.183 * d, top + 1.121, -0.526, 0.121, 0.413, 10)
  return house
}

export function topsoil(parent, m, item) {
  // Sink an uneven three-dimensional crown into both scans. The cut seam
  // between the two cliff faces remains below grass and stone.
  const scale = item.scale ?? 1
  const top = (u, v) => {
    const phi = TAU * v
    const edge = 1 + 0.043 * sin(9 * phi) + 0.061 * sin(14 * phi - 0.81) + 0.037 * cos(17 * phi)
    const q = (0.0001 + u) * edge
    const x = 21.911 * scale * q * cos(phi),
      z = 6.514 * scale * q * sin(phi)
    const h =
      0.134 +
      0.176 * cos(0.18 * x) +
      0.16 * sin(0.72 * z) -
      0.347 * u -
      0.291 * u * u +
      (0.233 * sin(7 * phi - 1.06) + 0.286 * cos(17 * phi - 0.68) + 0.11 * sin(33 * phi)) * u
    return V(x, h, z)
  }
  const color = (u, v) => C(0xbcbba5).multiplyScalar(0.832 + 0.139 * cos(TAU * 12 * v + u * 31))
  const cap = grid(top, 18, 142, { flip: true, wrapV: true, shade: color })
  const uv = cap.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) {
    const pos = cap.getAttribute('position')
    uv.setXY(i, pos.getX(i) / 3, pos.getZ(i) / 3)
  }
  const grass = pbr('land/grass_ground', {
    vertexColors: true,
    scale: 0.41,
    color: 0xb0bb9a,
    side: T.DoubleSide,
  })
  part(parent, 'Headland turf', cap, grass)
  const skirt = grid(
    (u, v) => {
      const p = top(1, v)
      const side = 1 - 0.594 * (1 - (1 - u) ** 4) + 0.151 * sin(TAU * v * 16 + u) * u
      return V(p.x * side, p.y - u * (item.origin.y + 2), p.z * side)
    },
    11,
    141,
    { flip: true, wrapV: true },
  )
  const uv0 = skirt.getAttribute('uv')
  for (let i = 0; i < uv0.count; i++) uv0.setXY(i, uv0.getY(i) * 9, uv0.getX(i) * 3)
  part(parent, 'Underlying strata', skirt, m.granite)
}
export function fence(root, m, points) {
  const last = points.length - 1
  for (let k = 0; k <= last; k++) {
    const [x, y, z] = points[k]
    cylinderPost(root, 'Pier post', m.timber, x, y - 0.381, z, 0.067, 1.311, 7)
    if (k === last) continue
    const [a, b, c] = points[k + 1]
    for (const w of [0.321, 0.79]) {
      bar(root, 'Fence rails', m.timber, [x, y + w, z], [a, b + w, c], 0.039)
    }
  }
}
export function packYard(root) {
  batch(root)
  root.traverse((o) => {
    if (o.isMesh) o.castShadow = false
  })
  return root
}
