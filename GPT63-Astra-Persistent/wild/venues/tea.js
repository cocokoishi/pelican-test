// Hand-picked tea fields follow the surveyed contours. Every hedge is
// cut to the true chord between stations, including the inside of bends.
import { T, V, C, TAU, grid, geometry, cos, sin, seed, signed, smooth, wrap } from '../lib/space.js'
import { fuse } from '../lib/batch.js'
import { grain } from '../lib/grain.js'
import { shadeHook } from '../lib/pbr.js'
import { landform, rowPitch, contour } from '../coast/headlands.js'
import { terrainContact } from '../coast/terrain.js'
import { grove } from '../coast/instances.js'
import { routeAt } from '../race/course.js'
import { coveAt } from '../race/lines.js'
import { clearing } from './highcountry.js'
import { surface } from './kit.js'

const relief = (x, a) =>
  0.044 * sin(4.87 * x + 3.072 * a) + 0.034 * cos(7.39 * a - 6.177 * x) + 0.017 * sin(17.28 * x + 0.42 * a)
function bush(x, a) {
  const top = cos(a)
  const ridge = relief(x, a)
  const z = 0.811 * sin(a) * (1 + ridge)
  return V(x, 0.093 + 0.883 * top + ridge + 0.083 * cos(2.71 * x) * top, z)
}
export function hedge(lod) {
  const shell = grid(
    (u, v) => bush(4.071 * (u - 0.5), 4.311 * (v - 0.5)),
    [24, 16, 5][lod],
    [14, 10, 5][lod],
    {
      flip: true,
      shade: (u, v, pt) => {
        const fresh = smooth(0.247, 0.947, pt.y)
        return C(0x213512)
          .lerp(C(0x678334), fresh)
          .multiplyScalar(1 + 0.193 * sin(u * 7.31 + v * 3.11))
      },
    },
  )
  if (lod === 2) return shell
  const rng = seed(48176)
  const p = [],
    idx = [],
    tint = []
  const place = (pos, light, factor) => {
    p.push(...pos)
    tint.push(light.r * factor, light.g * factor, light.b * factor)
    return p.length / 3 - 1
  }
  const num = lod === 0 ? 1378 : 268
  for (let j = 0; j < num; j++) {
    const x = 3.96 * signed(rng)
    const a = 1.496 * signed(rng)
    const root = bush(x * 0.5, a)
    const normal = V(0.093 * signed(rng), cos(a), sin(a)).normalize()
    const spin = rng() * TAU
    const across = V(0, -sin(a), cos(a))
    const tip = across
      .clone()
      .multiplyScalar(cos(spin))
      .add(V(sin(spin), 0, 0))
      .normalize()
    const side = tip.clone().cross(normal).normalize()
    const length = (0.059 + 0.103 * rng()) * (lod ? 1.14 : 1)
    const width = 0.184 * length
    const light = C(0x326325)
      .lerp(C(0xa4b746), 0.276 + 0.738 * rng())
      .multiplyScalar(0.364 + 0.697 * smooth(0.034, 0.971, root.y))
    const base = place(root, light, 0.523)
    const end = root
      .clone()
      .addScaledVector(tip, length)
      .addScaledVector(normal, 0.043 + 0.036 * rng())
    const center = root.clone().lerp(end, 0.52)
    place(center.clone().addScaledVector(side, width), light, 0.946)
    place(end, light, 1.051)
    place(center.clone().addScaledVector(side, -width), light, 0.916)
    if (!lod) {
      place(center.addScaledVector(normal, 0.016), light, 1.173)
      idx.push(
        base,
        base + 1,
        base + 4,
        base + 1,
        base + 2,
        base + 4,
        base + 2,
        base + 3,
        base + 4,
        base + 3,
        base,
        base + 4,
      )
    } else idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  const leaves = geometry(p, idx, null, tint)
  return fuse([{ geometry: shell }, { geometry: leaves }], 'Tea plant clippings')
}

const off = (s, row) => contour(s) + 1.391 + row * rowPitch
export function trellis(s, row, side) {
  const point = (at, dd = 0) => terrainContact(at, off(at, row) + dd, side)
  const start = point(s - 2),
    end = point(s + 2)
  const x = end.clone().sub(start)
  const span = x.length() * 0.25
  x.normalize()
  const z = point(s, 0.813).sub(point(s, -0.813)).multiplyScalar(side).normalize()
  const y = z.clone().cross(x).normalize()
  z.crossVectors(x, y)
  const turn = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z))
  return { origin: point(s), turn, span, start, end, normal: y }
}

const length = 48
export function teaRows(tile, add) {
  const first = length * tile
  if (routeAt(first + 24).kind !== 'pagoda') return
  const r = seed(55156 * tile + 728137)
  const width = 11 + Math.floor(r() * 4)
  for (let j = 0; j < 12; j++) {
    const s = first + 2 + 4 * j
    if (j === 0 && tile % 2 === 0) continue
    if (coveAt(s) || landform(s).tea < 0.76) continue
    for (const side of [-1, 1]) {
      if (side < 0 && landform(s).shelf < 0.888) continue
      for (let row = 1; row <= width; row++) {
        const d = off(s, row)
        if (clearing(s, d, side, 2.826)) continue
        const { origin, turn, span, normal } = trellis(s, row, side)
        if (normal.y < 0.731) continue
        const color = C(0xc9d38b).lerp(
          C(0xe1f3b7),
          0.374 + 0.264 * sin(s * 0.031 + row * 0.941) + r() * 0.294,
        )
        color.multiplyScalar(1.283 + 0.173 * cos(s * 0.057 + 0.719 * row))
        const y = 0.917 + 0.091 * cos(3.461 * row) + 0.076 * r()
        const z = 0.943 + 0.067 * r()
        add('tea', origin, turn, [span, y, z], color)
      }
    }
  }
}
function greenery() {
  const m = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    roughness: 0.711,
    vertexColors: true,
    forceSinglePass: true,
  })
  const growth = { value: grain() }
  const shift = { value: 0 }
  const drift = { value: 0 }
  shadeHook(m, 'tea-in-wind', (shader) => {
    shader.uniforms.teaClock = shift
    shader.uniforms.teaShift = drift
    shader.uniforms.teaGrain = growth
    const header = 'varying vec3 teaCoordinate;\n'
    shader.vertexShader =
      header +
      'uniform float teaClock,teaShift;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        teaCoordinate=position;
        float ribbon=instanceMatrix[3].x*.31+instanceMatrix[3].z*.34+teaShift;
        float nearLeaf=sin(17.*position.z+14.*position.x+teaClock*4.473);
        transformed.x+=max(0.,position.y)*(.026*sin(teaClock*1.937+ribbon)+.008*nearLeaf);
       `,
      )
    shader.fragmentShader =
      header +
      'uniform sampler2D teaGrain;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
       #include <color_fragment>
       vec2 path=teaCoordinate.xz+teaCoordinate.y*vec2(.47,.73);
       vec4 newLeaf=texture2D(teaGrain,.092*path);
       vec4 bud=texture2D(teaGrain,.381*path+.007*newLeaf.xy);
       diffuseColor.rgb*=.741+.314*newLeaf.g+.25*bud.r;
       diffuseColor.rgb+=smoothstep(.637,.873,newLeaf.g*.51+bud.x*.49)*vec3(.031,.052,.011);
      `,
      )
  })
  return { m, shift, drift }
}
export function teaGardens(parent) {
  let bank,
    material,
    last = Infinity
  function update(s, pose, camera, h) {
    if (routeAt(s.d - 279).kind !== 'pagoda' && routeAt(s.d + 279).kind !== 'pagoda') {
      if (bank) bank.root.visible = false
      return
    }
    if (!bank) {
      material = greenery()
      bank = grove(parent, 'Tea rows', {
        tea: surface([0, 1, 2].map(hedge), material.m, {
          far: 192,
          thresholds: [219, 66],
          mirror: false,
          pad: 0.112,
          receive: true,
        }),
      })
    }
    bank.root.visible = true
    const index = Math.floor(s.d / length)
    if (last !== index) {
      last = index
      bank.reset()
      for (let k = index - 5; k <= index + 5; k++) bank.collect(k, (add) => teaRows(k, add))
    }
    material.shift.value = s.clock
    material.drift.value = wrap(pose.origin.x * 0.31 + pose.origin.z * 0.34, TAU)
    bank.show(camera, h, pose.origin)
  }
  return {
    update,
    get bank() {
      return bank
    },
  }
}
