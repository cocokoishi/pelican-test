// The through arch spans both lanes. Subsequent bays share spring stones;
// the railway above it has the same elevation and gauge as the locomotive.
import { T, V, C, PI, sin, cos, seed, signed, smooth } from '../lib/space.js'
import { pbr, shadeHook } from '../lib/pbr.js'
import { grove } from '../coast/instances.js'
import { track } from '../coast/track.js'
import { along } from '../race/lines.js'
import { routeAt, splitLength, splitAt, splits } from '../race/course.js'
import { reservedWater } from './survey.js'
import { kit, surface, projected } from './kit.js'
export const span = 22.48,
  radius = 9.62,
  spring = 4.869,
  trackLevel = 17.057,
  gauge = 0.743
const half = span * 0.5,
  reach = 3.573
const haunch = spring + radius,
  crown = trackLevel - 0.643
const concrete = 0xcac3ab,
  terra = 0x99806a,
  grey = 0x86796d,
  iron = 0x313638,
  oak = 0x5d4630,
  rust = 0x76503b

function extrude(points, depth) {
  const shape = new T.Shape()
  shape.moveTo(...points[0])
  for (let k = 1; k < points.length; k++) shape.lineTo(...points[k])
  shape.closePath()
  const g = new T.ExtrudeGeometry(shape, { depth, steps: 1, bevelEnabled: false })
  g.translate(0, 0, -depth * 0.5)
  return g
}
export function arcade() {
  const main = kit('Spandrel, barrel and abutments')
  const wall = [[-half, spring]]
  for (let i = 0; i <= 68; i++) {
    const t = PI - (i * PI) / 68
    wall.push([radius * cos(t), spring + radius * sin(t)])
  }
  wall.push([half, spring], [half, crown], [-half, crown])
  main.shape(extrude(wall, reach * 2), 0xe4dcc8)
  for (const side of [-1, 1]) {
    const width = half - radius
    const x = side * (radius + width * 0.5)
    main.box(0xdbd2c2, x, (spring - 45) * 0.5, 0, width + 0.002, spring + 45, 2 * reach)
    main.box(0xc9bfae, x - 0.115 * side, -8.6, 0, width + 0.217, 18.432, 2 * reach + 0.477)
  }
  const arch = main.build()
  return projected(arch, 3.75, 3.581)
}
function facing() {
  const hewn = kit('Limestone voussoirs')
  const count = 31
  const r = seed(1609113)
  for (const side of [-1, 1]) {
    const nudge = side * (reach + 0.107)
    for (let i = 0; i < count; i++) {
      const key = i === Math.floor(count * 0.5)
      const a = (PI * (i + 0.017)) / count,
        b = (PI * (i + 0.983)) / count
      const inner = radius - 0.148 - (key ? 0.197 : 0)
      const outer = radius + 1.079 + 0.038 * signed(r) + (key ? 0.178 : 0)
      const corners = [
        [inner, a],
        [outer, a],
        [outer, b],
        [inner, b],
      ].map(([d, q]) => [d * cos(q), spring + d * sin(q)])
      const g = extrude(corners, key ? 0.728 : 0.437 + 0.071 * r())
      hewn.shape(g, C(key ? 0xe4d8b8 : concrete).multiplyScalar(0.784 + 0.29 * r()), [0, 0, nudge])
    }
    hewn.box(0xb4aa94, 0, crown - 0.098, nudge, span, 0.394, 0.538)
    hewn.box(0x837968, 0, crown - 0.389, nudge, span, 0.189, 0.39)
    for (const sign of [-1, 1]) {
      const x = sign * (half - 0.889)
      hewn.box(0xb5a78e, x, spring - 0.197, nudge, 1.81, 0.449, 0.733)
      hewn.box(terra, x, spring - 0.488, nudge, 1.804, 0.21, 0.578)
      hewn.box(0x92866f, x, 1.687, nudge, 1.51, 5.711, 0.412)
      hewn.box(grey, x, 0.217, nudge, 1.691, 0.693, 0.846)
      hewn.box(terra, x, 0.759, nudge, 1.574, 0.323, 0.613)
    }
    const buttress = kit('Crown block')
    buttress.box(0xb5a589, 0, 0, 0, 1.523, 0.627, 0.533)
    hewn.shape(buttress.build(), null, [0, haunch + 1.231, nudge])
  }
  return projected(hewn.build(), 2.061)
}
function details() {
  const g = kit('Railings and maintenance walk')
  for (const side of [-1, 1]) {
    const z = side * (reach + 0.142)
    g.box(iron, 0, crown + 0.077, z, span, 0.094, 0.211)
    for (let i = 0; i < 16; i++) {
      const x = -half + ((i + 0.5) * span) / 16
      g.post(iron, [x, crown + 0.047, z], [x, crown + 1.407, z], 0.046, 0.039)
      if (i % 3 === 1) {
        g.box(terra, x, crown - 0.402, z, 0.373, 0.891, 0.659)
        g.box(grey, x, crown - 0.196, z, 0.468, 0.57, 0.841)
      }
    }
    for (const y of [0.619, 1.347]) g.post(iron, [-half, crown + y, z], [half, crown + y, z], 0.044)
    for (const side2 of [-1, 1]) {
      const x = side2 * (radius + 0.894)
      for (let k = 0; k < 6; k++)
        g.box(
          k % 2 ? 0x302e24 : 0xc3a855,
          x,
          0.98 + k * 0.208,
          z + side * 0.249,
          0.497,
          0.21,
          0.041,
          [0, 0, 0.024],
        )
      g.box(iron, x, 2.32, z + side * 0.157, 0.204, 0.237, 0.458)
      g.post(iron, [x, 2.309, z + side * 0.394], [x, 2.31, z + side * 0.543], 0.158)
    }
  }
  return g.build()
}
function ballast() {
  const strip = kit('Track ballast')
  strip.box(0xffffff, 0, crown + 0.145, 0, span, 0.343, 4.92)
  return projected(strip.build(), 2.697)
}
function trackwork() {
  const steel = kit('Sleepers, fishplates and rails')
  for (let i = 0; i < 31; i++) {
    const x = -half + ((i + 0.5) * span) / 31
    steel.box(oak, x, trackLevel - 0.246, 0, 0.228, 0.183, 2.612)
    for (const sign of [-1, 1]) {
      steel.box(iron, x, trackLevel - 0.161, sign * gauge, 0.186, 0.087, 0.308)
    }
  }
  for (const side of [-1, 1]) {
    steel.box(rust, 0, trackLevel - 0.086, side * gauge, span, 0.147, 0.078)
    steel.box(0xaba79e, 0, trackLevel - 0.018, side * gauge, span, 0.036, 0.104)
    steel.box(iron, 0, trackLevel - 0.156, side * gauge, span, 0.044, 0.166)
  }
  return steel.build()
}
function stones() {
  const material = pbr('masonry/medieval_blocks_03', {
    scale: 0.82,
    roughness: 0.874,
    vertexColors: true,
    side: T.DoubleSide,
  })
  shadeHook(material, 'bridge-lichen', (shader) => {
    const mark = 'varying vec2 cobble;\n'
    shader.vertexShader =
      mark +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   cobble=position.xy;
  `,
      )
    shader.fragmentShader =
      mark +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
   #include <color_fragment>
   vec3 salts=texture2D(map,vMapUv*.257+vec2(.031,.819)).rgb;
   float runoff=smoothstep(11.,16.6,cobble.y);
   float streak=.817+.183*sin(cobble.x*5.839+salts.g*2.271);
   float waterline=1.-smoothstep(-10.,1.,cobble.y+salts.b*2.);
   float damp=clamp(.287*waterline+runoff*(.178+.266*streak)+.149*salts.b,.0,.719);
   diffuseColor.rgb*=1.311-.839*damp;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.084,.111,.045),waterline*.23);
  `,
      )
  })
  return material
}
export function bridgeFamily() {
  const stone = stones()
  const cast = surface(arcade(), stone, { far: 693, mirror: true })
  const finish = surface(facing(), stone, { far: 331, penumbra: false })
  const finishMetal = new T.MeshStandardMaterial({
    roughness: 0.61,
    metalness: 0.278,
    vertexColors: true,
    side: T.DoubleSide,
  })
  const railBed = pbr('land/rocky_terrain_02', { color: 0x9f9383, roughness: 0.856, scale: 0.74 })
  return {
    arcade: cast,
    facing: finish,
    fillet: surface(details(), finishMetal, { far: 281, penumbra: false }),
    sleepers: surface(trackwork(), finishMetal, { far: 193, penumbra: false }),
    stoneBed: surface(ballast(), railBed, { far: 433, penumbra: false }),
  }
}
const cache = new Map()
export function bridgeAt(index) {
  if (index < 0 || index >= splits) return null
  if (cache.has(index)) return cache.get(index)
  const route = routeAt(splitLength * index)
  const seq = index % 12
  const railroad = route.kind === 'train' || index === 0
  const all = railroad || route.kind === 'arches'
  const busy = ['mill', 'home', 'maple', 'village', 'lantern', 'citrus'].includes(route.kind)
  const use =
    all ||
    (busy && seq % 4 === 1) ||
    (['regatta', 'sakura', 'pine', 'falls', 'farm', 'balloon', 'mesa'].includes(route.kind) && seq === 4)
  let site = null
  if (use) {
    const rng = seed(9837 + index * 2977)
    const start = index * splitLength
    const goal = index === 0 ? 313 : 511 + 616 * rng()
    const marks = along(start, start + splitLength)
    for (let k = 0; k < 101; k++) {
      const offset = goal + (k % 2 ? -1 : 1) * Math.floor((k + 1) / 2) * 11
      if (offset < 246 || offset > 1379) continue
      const at = start + offset
      if (reservedWater(at)) continue
      if (
        marks.some(
          (m) =>
            (m.type === 'ramp' && m.at > at - 214 && m.at < at + 47) ||
            (m.type === 'line' && Math.abs(m.at - at) < 134),
        )
      )
        continue
      const line = track(at)
      const yaw = -line.yaw - PI * 0.5 + 0.12 * signed(rng)
      const color =
        route.region === 3
          ? 0xd9a983
          : route.region === 6
            ? 0xc3d1d1
            : route.kind === 'arches'
              ? 0xe7d4ae
              : 0xffe6ca
      site = { index, at, origin: line.origin, yaw, color, rail: railroad || seq % 2 === 1, route }
      break
    }
  }
  cache.set(index, site)
  return site
}
export function nearestCrossing(d) {
  const current = splitAt(d)
  let nearest = null
  for (let k = current - 1; k <= current + 1; k++) {
    const site = bridgeAt(k)
    if (site && (!nearest || Math.abs(site.at - d) < Math.abs(nearest.at - d))) nearest = site
  }
  return nearest
}
export function overpass(parent) {
  const bank = grove(parent, 'Tidal viaduct', bridgeFamily())
  let last = -1
  const turn = new T.Quaternion(),
    up = V(0, 1, 0)
  const create = (add, site) => {
    turn.setFromAxisAngle(up, site.yaw)
    for (let i = -30; i <= 13; i++) {
      const pos = V(span * i, 0, 0)
        .applyQuaternion(turn)
        .add(site.origin)
      const tint = C(site.color).multiplyScalar(0.947 + 0.081 * cos(1.893 * i))
      add('arcade', pos, turn, 1, tint)
      add('facing', pos, turn, 1, tint)
      add('fillet', pos, turn, 1)
      add('stoneBed', pos, turn, 1)
      if (site.rail) bank.add('sleepers', pos, turn, 1)
    }
  }
  function update(s, frame, camera, height) {
    const site = nearestCrossing(s.d)
    const dist = site ? Math.abs(site.at - s.d) : Infinity
    const index = dist < 866 ? site.index : -1
    const sector = Math.floor(s.d / 400)
    if (last !== sector) {
      last = sector
      bank.reset()
      const split = splitAt(s.d)
      for (let j = split - 1; j <= split + 1; j++) {
        const q = bridgeAt(j)
        if (q && Math.abs(q.at - (sector * 400 + 200)) < 1341) bank.collect(q.index, (add) => create(add, q))
      }
    }
    bank.show(camera, height, frame.origin)
    return { site: index < 0 ? null : site, inside: 1 - smooth(2.79, 7.24, dist) }
  }
  return { bank, update }
}
