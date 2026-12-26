// Suspended lanterns and dockside guide lights. Stations with a likely
// airborne crossing get only the two lateral standards. The cable shape
// and the animated suspension points use the same shallow catenary.
import { T, V, C, TAU, PI, sin, cos, grid, lerp, smooth, seed, axisY } from '../lib/space.js'
import { grain } from '../lib/grain.js'
import { shadeHook } from '../lib/pbr.js'
import { grove } from '../coast/instances.js'
import { track } from '../coast/track.js'
import { along, coveAt } from '../race/lines.js'
import { routeAt, total } from '../race/course.js'
import { nearestCrossing } from './viaduct.js'
import { kit, surface } from './kit.js'
export const step = 32
const pole = 5.547,
  bracket = 7.35
const amber = 0xffad45,
  cream = 0xffda9a,
  vermilion = 0xf7391b,
  peach = 0xff864a,
  blush = 0xff9b8d
const timber = 0x673f30,
  steel = 0x394147,
  gold = 0xb3854a,
  rope = 0x402c20,
  red = 0x972112

export function stringPoint(u) {
  const v = 2 * u - 1
  return V(0.036 + 0.117 * sin(PI * u), 6.897 + 1.812 * v * v + 0.153 * v, pole * v)
}

export function paper(lod = 0) {
  const g = grid(
    (u, v) => {
      const a = TAU * u
      const t = PI * v
      const rib = 0.5 + 0.5 * cos(29 * t)
      const r = (0.156 + 0.136 * sin(t) ** 0.767) * (1 + 0.016 * cos(14 * a)) * (1 - 0.019 * rib * rib)
      return V(r * sin(a), -0.163 - 0.656 * v, r * cos(a))
    },
    lod === 0 ? 42 : lod === 1 ? 18 : 10,
    lod === 0 ? 56 : lod === 1 ? 14 : 6,
    { wrapU: true, flip: true },
  )
  g.computeBoundingBox()
  return g
}

function shades() {
  const fabric = new T.MeshStandardMaterial({
    name: 'Oil paper lamps',
    roughness: 0.613,
    side: T.DoubleSide,
    emissive: 0xffb563,
    emissiveIntensity: 1,
  })
  const beat = { value: 0 }
  const show = { value: 0 }
  shadeHook(fabric, 'paper-shade', (shader) => {
    shader.uniforms.lanternTime = beat
    shader.uniforms.lampBrightness = show
    shader.uniforms.fibreNoise = { value: grain() }
    const header = 'varying vec2 lanternUv; varying float lampPhase;\n'
    shader.vertexShader =
      header +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
       #include <begin_vertex>
       lanternUv=uv;
       lampPhase=instanceMatrix[3].y;
    `,
      )
    shader.fragmentShader =
      header +
      'uniform sampler2D fibreNoise;uniform float lanternTime,lampBrightness;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
        #include <emissivemap_fragment>
        vec2 st=lanternUv;
        vec4 fiber=texture2D(fibreNoise,st*vec2(.51,.21));
        float ridges=sin(st.y*91.106);
        float atten=1.-smoothstep(.063,.429,fwidth(st.y)*14.);
        float slat=1.-.269*smoothstep(.493,.966,ridges)*atten;
        float bamboo=1.-.277*smoothstep(.842,.983,cos(st.x*87.9645))*atten;
        float curl=sin(st.x*25.1327+sin(st.y*21.736));
        float brush=1.-smoothstep(.019,.037,abs(abs(st.y-.5)-.213-.024*curl));
        float pattern=(1.-.693*brush)*bamboo*slat*(.784+.296*fiber.w);
        float shade=sin(st.y*3.14159);
        float source=.821+.159*sin(9.421*lanternTime+lampPhase)+.05*sin(14.43*lanternTime-lampPhase);
        float heart=.217+.816*shade*shade;
        vec3 glowing=diffuseColor.rgb*pattern;
        totalEmissiveRadiance=glowing*heart*lampBrightness*source;
        diffuseColor.rgb=glowing*.773;
      `,
      )
  })
  return { fabric, beat, show }
}
function trimmings() {
  const cap = kit('Lacquered rings and silk tassel')
  cap.post(steel, [0, 0, 0], [0, -0.177, 0], 0.017)
  cap.post(steel, [0, -0.21, 0], [0, -0.14, 0], 0.191, 0.179, 25)
  cap.post(gold, [0, -0.219, 0], [0, -0.203, 0], 0.181, 0.207, 25)
  cap.post(steel, [0, -0.851, 0], [0, -0.779, 0], 0.173, 0.188, 25)
  cap.post(gold, [0, -0.797, 0], [0, -0.776, 0], 0.186, 0.188, 25)
  cap.post(red, [0, -0.848, 0], [0, -0.913, 0], 0.039)
  cap.ball(gold, 0, -0.915, 0, 0.052, 0.072, 0.052)
  for (let i = 0; i < 8; i++) {
    const az = (TAU * i) / 8
    cap.post(
      i % 2 ? 0xc32e19 : red,
      [0, -0.936, 0],
      [0.041 * sin(az), -1.144, 0.047 * cos(az)],
      0.012,
      0.018,
      5,
    )
  }
  return cap.build()
}
function stands(span) {
  const k = kit('Street standards')
  for (const side of [-1, 1]) {
    const h = span ? stringPoint((side + 1) * 0.5).y : 4.371
    const z = side * pole
    k.post(steel, [0, -0.221, z], [0, 0.514, z], 0.169, 0.113, 10)
    k.post(timber, [0, 0.436, z], [0, h + 0.31, z], 0.111, 0.073, 10)
    k.post(red, [0, 1.414, z], [0, 2.581, z], 0.11)
    for (const y of [1.441, 2.611, h]) {
      k.post(gold, [0, y - 0.071, z], [0, y + 0.061, z], 0.119, 0.113, 10)
    }
    k.ball(steel, 0, h + 0.35, z, 0.113, 0.174, 0.113)
    k.post(timber, [-1.083, 4.218, z], [1.083, 4.218, z], 0.069, 0.067)
    for (const sign of [-1, 1]) {
      k.post(timber, [0, 3.56, z], [sign * 0.741, 4.219, z], 0.046, 0.054)
      k.post(gold, [sign * 0.968, 4.211, z], [sign * 1.04, 4.211, z], 0.083, 0.074)
    }
  }
  if (span) {
    const path = Array.from({ length: 43 }, (_, i) => stringPoint(i / 42))
    k.wire(rope, path, 0.017, 60, 5)
    for (const p of [path[0], path.at(-1)]) k.ball(steel, p.x, p.y, p.z, 0.125, 0.127, 0.136)
  }
  return k.build()
}
function extension() {
  const k = kit('Side arms and tensioning eyes')
  for (const side of [-1, 1]) {
    const z = side * pole,
      end = side * bracket
    k.post(timber, [0, 4.218, z], [0, 4.218, end + side * 0.153], 0.067, 0.048)
    k.post(timber, [0, 3.153, z], [0, 4.211, end - side * 0.314], 0.054, 0.046)
    k.post(steel, [0, 4.218, end - side * 0.029], [0, 4.218, end + side * 0.126], 0.082, 0.077)
    k.post(gold, [0, 4.218, end], [0, 4.31, end], 0.045)
    k.ball(steel, 0, 4.289, end, 0.057, 0.063, 0.064)
  }
  return k.build()
}
const sag = (u) => V(u * step, -0.453 * sin(PI * u), 0)
function cable() {
  const k = kit('Side catenary')
  k.wire(
    rope,
    Array.from({ length: 17 }, (_, i) => sag(i / 16)),
    0.0145,
    27,
    5,
  )
  return k.build()
}
function lampRing() {
  const cap = kit('Distant lacquer')
  cap.post(steel, [0, 0, 0], [0, -0.155, 0], 0.019)
  cap.post(steel, [0, -0.21, 0], [0, -0.14, 0], 0.192, 0.182, 8)
  cap.post(steel, [0, -0.851, 0], [0, -0.779, 0], 0.177, 0.19, 8)
  cap.post(red, [0, -0.857, 0], [0, -1.138, 0], 0.035, 0.046, 5)
  return cap.build()
}

function festival() {
  const { fabric, beat, show } = shades()
  const brass = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.583, metalness: 0.187 })
  const palette = {
    standard: surface(stands(false), brass, { far: 226 }),
    span: surface(stands(true), brass, { far: 291 }),
    silk: surface([0, 1, 2].map(paper), fabric, {
      far: 318,
      thresholds: [61, 24],
      pad: 0.093,
      penumbra: false,
    }),
    knot: surface([trimmings(), lampRing()], brass, { thresholds: [20, 0], far: 127, penumbra: false }),
    bracket: surface(extension(), brass, { far: 233 }),
    strand: surface(cable(), brass, { far: 222, penumbra: false }),
  }
  return { palette, beat, show }
}
const colors = [
  [vermilion, vermilion, cream, amber, cream, vermilion],
  [peach, cream, vermilion, cream],
  [cream, amber, peach, peach],
  [blush, cream, cream, blush, peach],
]
const positions = new Map()
export function festivalSite(k) {
  const at = step * k + 15.513
  if (at < 0 || at > total) return null
  const route = routeAt(at)
  const fair = route.kind === 'lantern'
  const flowers = route.kind === 'sakura'
  const late = route.kind === 'moon'
  const east = route.kind === 'pagoda'
  if (!(fair || flowers || late || east)) return null
  if (positions.has(k)) return positions.get(k)
  const pick = seed(364611 + k * 88705)
  const index = k % 600
  const opening = fair ? index % 15 < 13 : flowers ? index % 21 < 9 : late ? index % 33 < 7 : index % 31 < 4
  const crossing = nearestCrossing(at)
  let site = null
  if (opening && !coveAt(at) && (!crossing || Math.abs(crossing.at - at) > 32)) {
    const marks = along(at - 246, at + 56)
    const busy = marks.some((m) => Math.abs(m.at - at) < 24 && ['line', 'ramp'].includes(m.type))
    if (!busy) {
      const ceiling = marks.some(
        (m) => (m.type === 'ramp' && m.at > at - 231) || (m.type === 'line' && Math.abs(m.at - at) < 57),
      )
      const overhead = !ceiling && (fair || index % 3 === 1)
      const p = track(at)
      const swatches = colors[flowers ? 3 : late ? 2 : Math.floor(pick() * 3)]
      const strands = []
      function hang(anchor, color, size) {
        const mount = anchor.applyQuaternion(p.angle).add(p.origin)
        strands.push({
          mount,
          color,
          size,
          phase: pick() * TAU,
          rate: 0.824 + 0.37 * pick(),
          yaw: TAU * pick(),
        })
      }
      for (const side of [-1, 1])
        for (const x of [-0.912, 0.912]) {
          hang(V(x, 4.222, side * pole), swatches[side < 0 ? 0 : 1], 0.819 + 0.261 * pick())
        }
      if (overhead)
        for (let j = 0; j < 11; j++)
          hang(
            stringPoint((j + 1) / 12),
            swatches[j % swatches.length],
            j === 5 ? 1.169 : 0.826 + 0.143 * pick(),
          )
      site = {
        at,
        route,
        root: p.origin,
        turn: p.angle,
        items: strands,
        overhead,
        strength: fair ? 1 : flowers ? 0.651 : late ? 0.797 : 0.278,
      }
    }
  }
  positions.set(k, site)
  return site
}
const mainLines = new Map()
const eye = (site, side) =>
  V(0, 4.289, side * bracket)
    .applyQuaternion(site.turn)
    .add(site.root)
export function bunting(k) {
  const a = festivalSite(k)
  if (a?.route.kind !== 'lantern') return null
  if (mainLines.has(k)) return mainLines.get(k)
  const b = festivalSite(k + 1)
  if (b?.route.kind !== 'lantern' || coveAt(a.at + 0.5 * step)) return null
  const pick = seed(83461 + k * 23877)
  const count = [7, 9, 11, 9][Math.floor(4 * pick())]
  const paint = colors[Math.floor(3 * pick())]
  const strands = []
  for (const side of [-1, 1]) {
    const from = eye(a, side),
      to = eye(b, side)
    const dx = to.clone().sub(from)
    const length = dx.length()
    dx.normalize()
    const dz = dx.clone().cross(axisY).normalize()
    const dy = dz.clone().cross(dx)
    const turn = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(dx, dy, dz))
    const scale = V(length / step, 1, 1)
    const items = []
    for (let j = 1; j <= count; j++) {
      const u = j / (count + 1)
      const mount = sag(u).multiply(scale).applyQuaternion(turn).add(from)
      const size = j * 2 === count + 1 ? 0.793 : 0.524 + 0.161 * pick()
      items.push({
        mount,
        size,
        phase: TAU * pick(),
        rate: 0.916 + 0.496 * pick(),
        yaw: TAU * pick(),
        color: paint[(j + (side < 0 ? 0 : 2)) % paint.length],
      })
    }
    strands.push({ from, to, scale, turn, side, items })
  }
  mainLines.set(k, strands)
  return strands
}

export function flutter(lantern, t) {
  const time = t * lantern.rate
  const sway = 0.081 * sin(time * 1.823 + lantern.phase) + 0.1 * sin(time * 0.83 + 0.41 * lantern.yaw)
  const nod = 0.106 * cos(time * 1.13 + 1.631 * lantern.phase)
  return [nod, lantern.yaw + 0.131 * sin(0.967 * time), sway, 'ZXY']
}

export function lanterns(parent, lights) {
  let bank,
    materials,
    sites = [],
    last = NaN
  function update(s, pose, camera, h, environment) {
    const k = Math.floor(s.d / step)
    if (last !== k) {
      last = k
      sites = []
      for (let j = k - 12; j <= k + 12; j++) {
        const next = festivalSite(j)
        if (next) {
          const string = bunting(j)
          sites.push({ ...next, string, bracket: !!(string || bunting(j - 1)) })
        }
      }
    }
    if (!sites.length) {
      if (bank) bank.root.visible = false
      return
    }
    if (!bank) {
      materials = festival()
      bank = grove(parent, 'Hanging lanterns', materials.palette)
    }
    const power = 1 - smooth(0.487, 3.44, environment?.strength ?? 1)
    const t = s.clock
    materials.show.value = lerp(0.377, 4.836, power)
    materials.beat.value = t
    bank.root.visible = true
    bank.reset()
    function addLamp(detail, animate) {
      const angle = animate ? flutter(detail, t) : [0, detail.yaw, 0]
      bank.add('silk', detail.mount, angle, detail.size, detail.color)
      if (animate) bank.add('knot', detail.mount, angle, detail.size)
    }
    for (const rack of sites) {
      const distance = Math.abs(s.d - rack.at)
      bank.add(rack.overhead ? 'span' : 'standard', rack.root, rack.turn, 1)
      const animate = distance < 149
      if (rack.bracket) bank.add('bracket', rack.root, rack.turn, 1)
      for (const strand of rack.string || []) {
        bank.add('strand', strand.from, strand.turn, strand.scale)
        for (const detail of strand.items) addLamp(detail, animate)
      }
      for (const detail of rack.items) addLamp(detail, animate)
      if (distance < 58 && lights) {
        const strength = rack.strength
        for (const i of rack.overhead ? [0, 2, 7, 11] : [0, 2]) {
          const lamp = rack.items[i]
          const pos = lamp.mount.clone()
          pos.y -= 0.51 * lamp.size
          const shade = C(lamp.color).lerp(C(0xffb774), 0.66)
          const flux = (i > 3 ? 36.42 : 23.64) * strength * (0.738 + 0.164 * power + 0.038 * signedGlow(t, i))
          lights.emit(pos, shade, flux, 16.98)
        }
      }
    }
    bank.show(camera, h, pose.origin)
  }
  return {
    update,
    get bank() {
      return bank
    },
    get sites() {
      return sites
    },
  }
}
const signedGlow = (t, i) => sin(4.179 * t + 0.357 * i)
