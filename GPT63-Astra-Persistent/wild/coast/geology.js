import { T, V, C, PI, TAU, cos, sin, seed, signed, smooth } from '../lib/space.js'
import { pbr, shadeHook, materialPair } from '../lib/pbr.js'
import { scan } from '../lib/scan.js'
import { grove } from './instances.js'
import { track, zoneAt } from './track.js'
import { terrainPoint, terrainContact } from './terrain.js'
import { sectionLength } from './asphalt.js'
import { landform } from './headlands.js'
import { reservedWater } from '../venues/survey.js'
import { shippingLane } from '../venues/regatta.js'
import { clearing } from '../venues/highcountry.js'

const names = [
  'coastal_cliff_01',
  'coast_land_rocks_02',
  'coast_rocks_02',
  'rock_09',
  'boulder_01',
  'namaqualand_boulder_03',
  'namaqualand_cliff_02',
]
export const geoAssets = names.flatMap((name) => [
  'geology/' + name + '.bin',
  ...materialPair('geology/' + name),
])
const [cliff, fault, skerries, pebble, rock, red, mesa] = names

function rockMaterial(id, uniforms) {
  const m = pbr('geology/' + id, {
    uvClamp: true,
    scale: 0.824,
    gloss: 0.779,
    roughness: 1,
    side: T.DoubleSide,
  })
  return shadeHook(m, 'waterline', (shader) => {
    Object.assign(shader.uniforms, uniforms)
    const header = 'varying vec3 vStack;varying vec3 vEscarpment;\n'
    shader.vertexShader =
      header +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
    #include <project_vertex>
    vec4 blockPosition=vec4(transformed,1.);
    #ifdef USE_INSTANCING
      blockPosition=instanceMatrix*blockPosition;
    #endif
    vStack=(modelMatrix*blockPosition).xyz;
    vEscarpment=inverseTransformDirection(transformedNormal,viewMatrix);
  `,
      )
    shader.fragmentShader =
      header +
      'uniform float seaAltitude,iceCap,downpour;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
       #include <color_fragment>
       float above=vStack.y+seaAltitude;
       float splash=1.-smoothstep(.068,1.49,above+.23*diffuseColor.g);
       float moss=1.-smoothstep(.582,1.74,above);
       float frost=smoothstep(.424,.791,vEscarpment.y+.13*diffuseColor.g)*iceCap;
       diffuseColor.rgb*=1.-.336*splash-.19*downpour;
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.038,.068,.018),moss*.167);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.673,.731,.741),frost*.904);
    `,
        )
        .replace(
          /float roughnessFactor=clamp\(roughness\*mix\([^;]+;/,
          `$&
      roughnessFactor=clamp(roughnessFactor-.16*downpour-.31*splash,.141,.981);
    `,
        )
  })
}
// Erode the ends of the scanned outcrop into the rocky shallows.
// This keeps a survey boundary from appearing as a straight saw cut.
function promontory(source) {
  const g = source.clone()
  const { position: p, normal: n } = g.attributes
  const normal = V()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i)
    const edge = smooth(28, 46, Math.abs(x))
    const gradient = 0.09 * cos(x * 0.391) - 0.0046 * x
    const bend = 0.827 * sin(0.218 * x) + 0.241 * sin(0.392 * x) - 0.00197 * x * x
    p.setXYZ(i, x, y * (1 - 0.601 * edge) + 0.317 * sin(0.472 * x), p.getZ(i) + bend)
    normal.fromBufferAttribute(n, i)
    normal.x -= gradient * normal.z
    normal.normalize()
    n.setXYZ(i, normal.x, normal.y, normal.z)
  }
  g.computeBoundingBox()
  g.computeBoundingSphere()
  return g
}
function islands(source) {
  const g = source.clone()
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const r = Math.hypot((x + 5.441) / 23, (z - 8.821) / 24)
    const drop = smooth(0.743, 1.137, r)
    const bend = 0.911 + 0.104 * cos(0.248 * x + 0.131 * z)
    p.setXYZ(i, x, y * bend * (1 - 0.42 * drop) - 2.096 * drop - 0.117, z + 0.772 * sin(0.285 * x))
  }
  g.computeBoundingBox()
  g.computeBoundingSphere()
  return g
}
function palette(uniforms) {
  const result = {}
  for (const id of names) {
    const big = id === cliff || id === skerries || id === mesa
    result[id] = {
      geometry: id === skerries ? scan(id).map(islands) : scan(id),
      material: rockMaterial(id, uniforms),
      cast: !big,
      thresholds: big ? [304, 78] : id === pebble ? [48, 16] : [117, 35],
      far: big ? 478 : id === pebble ? 34 : 183,
      mirror: id !== pebble,
    }
  }
  result.bluff = { ...result[cliff], geometry: result[cliff].geometry.map(promontory) }
  return result
}
function azimuth(t) {
  return -t.yaw
}
function fragments(add, s0, zone) {
  const rng = seed(226151 + s0 * 8521)
  const sandy = zone === 3
  for (const side of [-1, 1]) {
    const n = side === 1 ? 158 : 193
    for (let i = 0; i < n; i++) {
      const s = s0 + sectionLength * rng()
      const d = 0.015 + 0.278 * rng() ** 2 + 0.336 * rng() ** 3
      const scale = 0.102 + 0.591 * rng() ** 2
      const p = terrainPoint(s, d, side)
      p.y -= scale * 0.0074
      add(
        pebble,
        p,
        [0.194 * signed(rng), TAU * rng(), 0.158 * signed(rng)],
        scale,
        C(0xb9afa4).multiplyScalar(0.521 + 0.831 * rng()),
      )
    }
    const num = side < 0 ? 58 : 43
    for (let i = 0; i < num; i++) {
      const s = s0 + sectionLength * rng()
      const d = 0.413 + 3.83 * rng() ** 2
      const size = (0.093 + 0.216 * d) * (0.42 + 0.783 * rng())
      const id = sandy && i % 3 !== 0 ? red : rock
      const p = terrainPoint(s, d, side)
      p.y -= (id === rock ? 0.322 : 0.517) * size
      const q = [0.276 * signed(rng), rng() * TAU, 0.251 * signed(rng)]
      add(
        id,
        p,
        q,
        [size * (0.871 + 0.319 * rng()), size * (0.619 + 0.423 * rng()), size],
        C(sandy ? 0xe8a47e : 0xd3cdc1).multiplyScalar(0.719 + 0.432 * rng()),
      )
    }
  }
  for (let j = 0; j < 6; j++) {
    const s = s0 + j * 8 + 1.1 * signed(rng)
    const t = track(s)
    const pos = terrainPoint(s, 3.77 + 0.734 * rng(), -1)
    pos.y -= 0.463
    const angle = azimuth(t) + PI / 2 + 0.15 * signed(rng)
    add(
      fault,
      pos,
      [-0.227 + 0.059 * signed(rng), angle, 0.31 * signed(rng), 'YXZ'],
      [0.776 + 0.192 * rng(), 1.1 + 0.611 * rng(), 0.81 + 0.287 * rng()],
      C(0xdad4ca),
    )
  }
}
export function scree(add, s0, zone) {
  if (zone !== 2 && zone !== 3) return
  const dry = zone === 3
  const r = seed(31941 + s0 * 85379)
  const n = dry ? 9 : 4
  for (let i = 0; i < n; i++) {
    const origin = s0 + sectionLength * r()
    const d = 7.913 + 65.172 * r()
    const size = (0.083 * d + 2.13) * (0.24 + 0.76 * r())
    const form = landform(origin)
    if (form.shelf < (dry ? 0.261 : 0.439) || (!dry && form.shelf > 0.89 && d < 34.28)) continue
    const cap = 2 + Math.floor(5 * r())
    for (let j = 0; j < cap; j++) {
      const s = origin + signed(r) * size * (0.312 + 0.55 * j)
      const y = d + signed(r) * size
      const site = terrainContact(s, y, -1)
      if (site.y < 1.491) continue
      const dim = size * (j === 0 ? 1 : 0.14 + r() * 0.491)
      site.y -= dim * 0.429
      const shape = dry && r() > 0.196 ? red : rock
      add(
        shape,
        site,
        [0.156 * signed(r), r() * TAU, 0.139 * signed(r), 'YXZ'],
        [dim * (0.771 + 0.68 * r()), dim * (0.817 + 0.882 * r()), dim],
        C(dry ? 0xd78f64 : 0xb7ac94).multiplyScalar(0.746 + 0.531 * r()),
      )
    }
  }
}
function berm(add, s0, zone) {
  if (zone === 2 || clearing(s0 + 22, 12, 1, 31) || landform(s0 + 22).tea > 0.54) return
  const rng = seed(82 + s0 * 319)
  for (let j = 0; j < 3; j++) {
    const s = s0 + sectionLength * rng()
    const t = track(s)
    const v = 6.281 + 6.3 * rng()
    const id = zone === 3 ? red : rock
    const p = terrainPoint(s, v, 1)
    const dim = 1.037 + 4.41 * rng()
    p.y -= dim * 0.379
    add(
      id,
      p,
      [0.156 * signed(rng), azimuth(t) + rng() * TAU, 0.195 * signed(rng)],
      [dim, dim * (0.69 + 0.864 * rng()), dim * 0.959],
      C(0xd6cec2),
    )
  }
  const slope = track(s0 + 22)
  const a = zone === 3 || zone === 4
  const crags = zone === 3 ? mesa : cliff
  const start = slope.locate(a ? 15.41 : 20.71, -1.84)
  const sx = zone === 3 ? 2.85 : 0.677
  add(
    crags,
    start,
    [0.074 * signed(rng), azimuth(slope) + PI + 0.15 * signed(rng), 0.029 * signed(rng), 'YXZ'],
    [sx, (a ? 2.572 : 1.074) + rng() * 0.686, 0.79 + rng() * 0.67],
    C(zone === 3 ? 0xf8b58a : 0xbac2bf),
  )
}

function oceanRocks(add, s0, site) {
  const rng = seed(84291 + s0 * 93)
  const station = track(s0 + 18)
  const view = station.locate(-43.81 - 48.78 * rng())
  view.y = -0.347
  const k = 0.34 + 0.4 * rng()
  add(
    skerries,
    view,
    [0.179 * signed(rng), TAU * rng(), 0.089 * signed(rng)],
    [k * (0.71 + 0.49 * rng()), 0.686 + 0.323 * rng(), k * 0.847],
    C(0xc5c3b7),
  )
  for (let i = 0; i < 15; i++) {
    const angle = TAU * rng(),
      r = 3.24 + 8.74 * rng()
    const point = view.clone().add(V(r * cos(angle), 0.217, r * sin(angle)))
    const size = 0.537 + 1.49 * rng()
    add(
      rock,
      point,
      [0.35 * signed(rng), TAU * rng(), 0.49 * signed(rng)],
      [size * 1.17, size * 0.893, size],
      C(0xaaa397),
    )
  }
  site.push({ x: view.x, z: view.z, rx: k * 17, rz: k * 16 })
}

export function cliffs(parent) {
  const uniforms = { seaAltitude: { value: 0 }, iceCap: { value: 0 }, downpour: { value: 0 } }
  const bank = grove(parent, 'Coastal rock formations', palette(uniforms))
  const reefs = []
  let last = NaN,
    shapeVersion = null
  function place(d, pose, look, camera, height, islands) {
    const tile = Math.floor(d / sectionLength)
    if (last !== tile || shapeVersion !== islands) {
      bank.reset()
      reefs.length = 0
      for (let k = tile - 8; k <= tile + 8; k++) {
        const s0 = k * sectionLength,
          region = zoneAt(s0)
        if (Math.abs(k - tile) <= 3) bank.collect(k, (add) => fragments(add, s0, region))
        bank.collect('berm' + k, (add) => berm(add, s0, region))
        if (Math.abs(tile - k) <= 4) bank.collect('debris' + k, (add) => scree(add, s0, region))
        if (
          k % 2 === 0 &&
          !reservedWater(s0 + 18) &&
          landform(s0 + 18).shelf < 0.32 &&
          !shippingLane(s0 - 91) &&
          !shippingLane(s0 + 91)
        )
          oceanRocks(bank.add, s0, reefs)
      }
      if (islands) for (const item of islands) headland(bank.add, item, reefs)
      shapeVersion = islands
      last = tile
    }
    uniforms.seaAltitude.value = pose.origin.y
    uniforms.iceCap.value = look.ice || 0
    uniforms.downpour.value = look.wet || 0
    bank.show(camera, height, pose.origin)
    return reefs
  }
  return { place, bank, reefs }
}

function headland(add, item, reefs) {
  const { origin, yaw, scale = 1, variant = 17 } = item
  const rng = seed(variant + 971)
  const base = origin.clone()
  base.y = -0.417
  const level = origin.y
  const span = 0.581 * scale
  const at = (x, y, z) =>
    V(x * scale, y, z * scale)
      .applyAxisAngle(V(0, 1, 0), yaw)
      .add(base)
  add(
    'bluff',
    at(0, 0, 7.367),
    [0, yaw, -0.016, 'YXZ'],
    [span, (level + 0.304) / 9.411, 0.967 * scale],
    C(0xd2c9bc),
  )
  add(
    'bluff',
    at(0, 0, -5.79),
    [0.013, yaw + PI, 0.021, 'YXZ'],
    [span, (level + 0.043) / 9.51, 1.3 * scale],
    C(0xb3afa8),
  )
  add(skerries, at(1, -0.334, 1), [0, yaw + 1.421, 0.021], [0.917 * scale, 1.006, 1.075 * scale], C(0xb0a79e))
  for (let j = 0; j < 15; j++) {
    const x = -21.83 + j * 3.136
    const e = smooth(13, 22, Math.abs(x))
    const z = 6.144 + 1.14 * rng() - e * 3.2
    add(
      fault,
      at(x, level - 0.79 - 0.769 * e, z),
      [-0.095 * signed(rng), yaw + PI / 2 + 0.214 * signed(rng), 0.142 * signed(rng), 'YXZ'],
      [0.437 * scale, 0.82 + rng() * 0.411, 0.514 * scale],
      C(0xc1bcb3),
    )
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const a = scale * (4.892 + rng() * 3.226)
      add(
        rock,
        at((19.9 + 6.3 * rng()) * s, -0.94, 5.91 * signed(rng)),
        [0.142 * signed(rng), rng() * TAU, 0.346 * signed(rng)],
        [a, a * 1.14, a * 1.311],
        C(0xaea8a1),
      )
    }
    for (let j = 0; j < 11; j++) {
      const x = (20.76 + 14.257 * rng()) * s
      const z = (rng() - 0.5) * 15.9
      const a = scale * (2.241 + 4.963 * rng())
      add(
        rock,
        at(x, -0.334 - rng(), z),
        [0.193 * signed(rng), rng() * TAU, 0.165 * signed(rng)],
        [a, a * 0.771, a],
        C(0xa9a397),
      )
    }
  }
  for (let j = 0; j < 40; j++) {
    const scale0 = (1.691 + rng() * 4.085) * scale
    const pos = at((rng() - 0.5) * 59.31, -0.636, 7.883 + 10.473 * rng())
    add(
      rock,
      pos,
      [0.263 * signed(rng), TAU * rng(), 0.385 * signed(rng)],
      [scale0, scale0 * 0.79, scale0],
      C(0xbcb5a9),
    )
  }
  reefs.unshift({ x: origin.x, z: origin.z, rx: 30 * scale, rz: 13.74 * scale })
}
