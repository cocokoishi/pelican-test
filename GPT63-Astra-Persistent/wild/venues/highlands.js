import { T, C, V, cos, sin, smooth, clamp, lerp, hash, group, part, geometry } from '../lib/space.js'
import { grain } from '../lib/grain.js'
import { centre, zoneAt, span } from '../coast/track.js'
import { packedMaps } from '../lib/pbr.js'

// A continuous elevation survey behind the road cut. The far side of the
// water has an independent shoreline. Noise is sampled in absolute metres
// so the skyline cannot crawl, even during a camera reversal.
const regions = [
  [74, 63, 0.31, 0x695d4d, 0x4a532d],
  [143, 132, 0.53, 0x6c614a, 0x233e21],
  [67, 38, 0.28, 0x8d7549, 0xb59742],
  [205, 98, 0.43, 0xa85e3e, 0x634c2f],
  [211, 184, 0.71, 0x655b4c, 0x243625],
  [334, 351, 0.82, 0x675f59, 0x405444],
  [397, 323, 0.772, 0x6d777a, 0x718079],
  [137, 74, 0.39, 0x4f4c43, 0x3c4e2b],
]
function field(x, z) {
  const i = Math.floor(x),
    j = Math.floor(z)
  const g = x - i,
    h = z - j
  const u = g * g * (3 - 2 * g),
    v = h * h * (3 - 2 * h)
  const a = (i * 6659 + j * 331891) | 0
  return lerp(lerp(hash(a), hash(a + 6659), u), lerp(hash(a + 331891), hash(a + 338550), u), v)
}
function formation(x, z) {
  const cut = 1 - Math.abs(2 * field(x, z) - 1)
  const quiet = 1 - Math.abs(2 * field(x * 2.47 + 1, z * 2.47) - 1)
  const ripple = 1 - Math.abs(2 * field(x * 4.487, z * 4.487 + 3.771) - 1)
  const speck = field(9.28 * x, 9.28 * z)
  return 0.51 * cut + 0.257 * quiet + 0.142 * ripple + 0.091 * speck
}
const backRows = [
  27, 31, 37, 42, 47, 53, 59, 66, 73, 80, 88, 97, 109, 119, 130, 142, 154, 169, 186, 202, 219, 236, 255, 275,
  297, 323, 353, 386, 423, 465, 514, 568, 633, 703, 788, 863, 942, 1043, 1155, 1285, 1440, 1620,
]
const farRows = [
  136, 157, 169, 182, 199, 224, 253, 279, 312, 357, 409, 446, 483, 519, 552, 596, 637, 681, 729, 781, 838,
  903, 973, 1051, 1148, 1247, 1352, 1483, 1623, 1801,
]
export function peak(s, v, side, region, base) {
  const ocean = side < 0
  const [a, b, land] = regions[region]
  const u = s * 0.00379
  const x = u + 0.176 * sin(0.061 * v) + 0.114 * sin(u * 6.41) * sin(v * 0.0148)
  const z = v * 0.00416 + 0.39 * sin(0.824 * u)
  const sharp = formation(x, side * z)
  const cliff = region === 3
  const flats = region === 2
  const crag = cliff
    ? smooth(0.333, 0.545, sharp) * 0.66 + 0.34 * sharp
    : flats
      ? sharp * 0.661 + 0.339 * field(x, z)
      : sharp
  const rough = formation(x * 5, z * 3.928)
  const height = 0.041 + crag ** 1.68 * 0.963 + 0.142 * rough ** 1.3
  if (ocean) {
    const rising = smooth(145, 372, v)
    const broad = field(u * 0.579 - 0.446, v * 0.001967)
    const island =
      smooth(1 - land - 0.15, 1 - land + 0.11, broad - 0.051 * sin(v * 0.016)) *
      smooth(0, 211, Math.abs(s - 83) + 0.295 * (v - 127))
    return -21 + (14 + b * height) * island * rising + island * rough * 4.7
  }
  const foothill = (1 - smooth(103, 232, v)) * (11.614 + 8.102 * rough + 7.575 * sin(0.0181 * s))
  const baseCut = lerp(-4, foothill, smooth(31, 67, v))
  const massif = smooth(47, 172 + 27 * sin(s * 0.011), v) * a * height
  const longBand = 0.738 + 0.272 * cos(0.000931 * s + 0.003541 * v)
  return base + baseCut + massif * longBand + smooth(222, 579, v) * height * a * 0.884
}

// Blend across the actual pass over half a kilometre, including elevation,
// snowline and albedo. A change of province cannot create a vertical wall.
function section(s) {
  const current = zoneAt(s)
  const lo = Math.max(0, current - 1)
  const w = lo === current ? 1 : smooth(0, 562, s - current * span)
  const region = w === 1 ? current : lo
  const location = centre(s)
  const [, , , rock, leaf] = regions[region]
  const [, , , rock2, leaf2] = regions[current]
  const stone = C(rock).lerp(C(rock2), w)
  const wood = C(leaf).lerp(C(leaf2), w)
  function height(v, side) {
    const a = peak(s, Math.abs(v), side, region, location.y)
    return w === 1 ? a : lerp(a, peak(s, Math.abs(v), side, current, location.y), w)
  }
  function ice(y) {
    const snow = (zone) => (zone === 6 ? 0.997 : zone === 5 ? smooth(152, 318, y) : 0)
    return smooth(1, 85, y) * lerp(snow(region), snow(current), w)
  }
  const red = lerp(+(region === 3), +(current === 3), w)
  return { location, stone, wood, height, ice, red }
}
export const lineLength = 192
export function highlandPatch(k, side) {
  const d = k * lineLength
  const anchor = centre(d)
  const n = side > 0 ? 39 : 27
  const rows = side > 0 ? backRows : farRows
  const vertices = [],
    colors = [],
    uv = [],
    idx = []
  for (let i = 0; i <= n; i++) {
    const s = d + (i / n) * lineLength
    const { location, stone, wood, height, ice, red } = section(s)
    for (let j = 0; j < rows.length; j++) {
      const v = rows[j] * side
      const z = location.z + v
      const x = location.x
      const y = height(v, side)
      vertices.push(x - anchor.x, y - anchor.y, z - anchor.z)
      const moss = smooth(0.311, 0.762, field(s * 0.0267, v * 0.033))
      const chalk = stone.clone().lerp(wood, 0.31 + 0.68 * moss)
      const frost = ice(y) * smooth(0.223, 0.63, field(s * 0.0137, v * 0.017))
      if (red) chalk.multiplyScalar(lerp(1, 0.937 + 0.183 * sin(y * 0.773), red))
      chalk.lerp(C(0xc8d6da), frost).multiplyScalar(0.785 + 0.413 * field(s * 0.029, v * 0.027))
      colors.push(chalk.r, chalk.g, chalk.b)
      uv.push((x - anchor.x + (anchor.x % 512)) / 16, (z - anchor.z + (anchor.z % 512) + 0.58 * y) / 16)
      if (i === n || j === rows.length - 1) continue
      const a = i * rows.length + j,
        b = a + rows.length
      if (side > 0) idx.push(a, a + 1, b, b, a + 1, b + 1)
      else idx.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  const geo = geometry(vertices, idx, uv, colors)
  // A centred gradient on the two common columns gives both patches
  // the same tangent plane even though the floating origins differ.
  for (const end of [0, n]) {
    const s = d + (end / n) * lineLength
    const a = section(s - lineLength / n),
      b = section(s + lineLength / n),
      c = section(s)
    for (let j = 0; j < rows.length; j++) {
      const v = rows[j] * side
      const u = rows[Math.max(0, j - 1)] * side,
        w = rows[Math.min(j + 1, rows.length - 1)] * side
      const tangent = V(
        b.location.x - a.location.x,
        b.height(v, side) - a.height(v, side),
        b.location.z - a.location.z,
      )
      const cross = V(0, c.height(w, side) - c.height(u, side), w - u).multiplyScalar(side)
      const normal = cross.cross(tangent).normalize()
      geo.attributes.normal.setXYZ(end * rows.length + j, ...normal)
    }
  }
  return { anchor, geometry: geo, columns: n + 1, rows: rows.length }
}
function ridgeline(uniforms) {
  const material = new T.MeshStandardMaterial({
    name: 'Alpine bedrock',
    vertexColors: true,
    roughness: 0.874,
    metalness: 0.009,
    ...packedMaps('land/rocky_terrain_02'),
    side: T.DoubleSide,
    fog: false,
  })
  material.customProgramCacheKey = () => 'mountain-atmosphere'
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader =
      'varying vec3 outcrop;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
    #include <project_vertex>
    outcrop=(modelMatrix*vec4(transformed,1.)).xyz;
   `,
      )
    shader.fragmentShader =
      `
    uniform vec3 marineFog;
    uniform float mountainDensity;
    uniform sampler2D layerNoise;
    uniform float desertSlope;
    uniform float surveyDatum;
    varying vec3 outcrop;
   ` +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
     #include <map_fragment>
     vec4 rock=texture2D(layerNoise,vMapUv*.2361);
     vec4 layer=texture2D(layerNoise,vMapUv*.8371+.03*rock.xy);
     diffuseColor.rgb=diffuseColor.rgb*3.677+vColor.rgb*(.193+.114*layer.x);
     float elevation=outcrop.y+surveyDatum;
     float seams=.799+.193*sin(.793*elevation+.714*rock.b)+.076*sin(3.41*elevation);
     diffuseColor.rgb*=mix(1.,seams,desertSlope);
     diffuseColor.rgb*=.691+.367*rock.x+.191*layer.b;
   `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
     vec2 slope=(texture2D(normalMap,vNormalMapUv).xy-.5)*1.56;
     normal=normalize(tbn*normalize(vec3(slope,1.)));
   `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
     float dist=length(vViewPosition);
     float dryAir=smoothstep(39.,427.,outcrop.y);
     float haze=max(.0,dist-6.)*mountainDensity*(1.-.52*dryAir);
     float highHaze=.91*(1.-exp(-haze*1.17));
     vec3 aerial=mix(marineFog,marineFog*vec3(.546,.704,.886),dryAir);
     outgoingLight=mix(outgoingLight,aerial,highHaze);
     outgoingLight=mix(outgoingLight,marineFog,smoothstep(1015.,1820.,dist));
     #include <opaque_fragment>
   `,
        )
  }
  return material
}
export function highlands(parent) {
  const root = group(parent, 'Distant headlands')
  const air = {
    marineFog: { value: C(0xc3ccdc) },
    mountainDensity: { value: 0.0043 },
    layerNoise: { value: grain() },
    desertSlope: { value: 0 },
    surveyDatum: { value: 0 },
  }
  const m = ridgeline(air)
  const tiles = new Map()
  let previous = NaN
  function update(s, origin, spec, cfg) {
    const tile = Math.floor(s.d / lineLength)
    if (tile !== previous) {
      previous = tile
      for (const [n, pair] of tiles)
        if (Math.abs(n - tile) > 9) {
          for (const surface of pair) {
            surface.removeFromParent()
            surface.geometry.dispose()
          }
          tiles.delete(n)
        }
      for (let j = tile - 9; j <= tile + 9; j++)
        if (!tiles.has(j)) {
          tiles.set(
            j,
            [-1, 1].map((side) => {
              const { anchor, geometry } = highlandPatch(j, side)
              const mesh = part(root, side > 0 ? 'Ridge' : 'Outer isles', geometry, m, ...anchor, false)
              mesh.receiveShadow = false
              return mesh
            }),
          )
        }
    }
    root.position.copy(origin).negate()
    air.surveyDatum.value = origin.y
    air.marineFog.value.set(spec.fog)
    air.mountainDensity.value = spec.density * 0.711
    air.desertSlope.value = clamp(cfg.desert)
  }
  return { root, update, tiles }
}
