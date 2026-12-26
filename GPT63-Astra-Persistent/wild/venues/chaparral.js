// Rosemary, grey-green sage, dry stems and yellow flower clusters on the
// low coastal benches. A stem's curved strips share pigment and wind load
// across LODs. The distant crowns retain the twig and leaf silhouette.
import { T, V, C, TAU, cos, sin, seed, signed, geometry } from '../lib/space.js'
import { illustrated } from '../lib/lettering.js'
import { shadeHook } from '../lib/pbr.js'
import { landform } from '../coast/headlands.js'
import { terrainContact } from '../coast/terrain.js'
import { grove } from '../coast/instances.js'
import { coveAt } from '../race/lines.js'
import { routeAt } from '../race/course.js'
import { clearing } from './highcountry.js'
import { surface } from './kit.js'

function spray(ctx, k, r) {
  ctx.save()
  ctx.translate(256 + 512 * k, 1011)
  ctx.scale(0.926, -0.927)
  const fork = (x, y, angle, length, thick, depth) => {
    const n = depth === 0 ? 9 : depth === 1 ? 10 : 13
    const twist = 0.024 * signed(r) - 0.008 * angle
    for (let i = 0; i < n; i++) {
      const t = i / n
      const prevX = x,
        prevY = y
      angle += twist + 0.116 * signed(r) - 0.036 * angle
      x += (length / n) * sin(angle)
      y += (length / n) * cos(angle)
      const warm = 35 + 26 * r() + 12 * depth
      ctx.beginPath()
      ctx.lineCap = 'round'
      ctx.moveTo(prevX, prevY)
      ctx.lineTo(x, y)
      ctx.lineWidth = Math.max(1.72, thick * (1 - t * 0.867))
      ctx.strokeStyle = 'rgb(' + warm * 2.54 + ',' + warm * 1.882 + ',' + warm * 1.166 + ')'
      ctx.stroke()
      if (depth > 0 && i > 0) {
        const flip = i % 2 === 0 ? 1 : -1
        const w = depth === 2 ? 0.713 : 0.537
        fork(
          x,
          y,
          angle + flip * (w + 0.217 * signed(r)),
          length * (0.288 + 0.194 * r()) * (1 - 0.382 * t),
          thick * 0.542,
          depth - 1,
        )
      }
      if (depth < 2 || i > n - 3) {
        const red = k === 1
        for (const side of [-1, 1]) {
          ctx.save()
          ctx.translate(x, y)
          ctx.rotate(-angle - side * (0.654 + 0.433 * signed(r)))
          const height = (red ? 26 : 33) + 23 * r()
          const diameter = (red ? 7.1 : 11.68) * (1 + 0.46 * signed(r))
          const f = 0.591 + 0.374 * r() + 0.156 * t
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.bezierCurveTo(-diameter, height * 0.251, -diameter * 0.626, height * 0.84, 2, height)
          ctx.bezierCurveTo(diameter * 0.73, height * 0.77, diameter, height * 0.21, 0, 0)
          ctx.fillStyle =
            'rgb(' +
            Math.floor((red ? 198 : 163) * f) +
            ',' +
            Math.floor((red ? 174 : 191) * f) +
            ',' +
            Math.floor((red ? 116 : 127) * f) +
            ')'
          ctx.fill()
          ctx.strokeStyle = 'rgba(246,235,182,.351)'
          ctx.lineWidth = 1.14
          ctx.beginPath()
          ctx.moveTo(0, 1)
          ctx.lineTo(1, height * 0.81)
          ctx.stroke()
          ctx.restore()
        }
      }
    }
    if (k === 2 && depth === 0 && r() < 0.522) {
      for (let i = 0; i < 9; i++) {
        ctx.beginPath()
        ctx.arc(x + signed(r) * 13, y + signed(r) * 11, 4.33 + r() * 5.54, 0, TAU)
        ctx.fillStyle = i % 2 ? '#ffe173' : '#e8b12a'
        ctx.fill()
      }
    }
  }
  for (const a of [-0.295, 0.157, 0]) fork(0, 0, a, 658 + r() * 191, 10.7 + r() * 3.89, 2)
  ctx.restore()
}
export function wildStem() {
  return illustrated('Sage and broom', 1536, 1024, (ctx) => {
    const r = seed(92151)
    for (let k = 0; k < 3; k++) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(k * 512 + 6, 4, 500, 1016)
      ctx.clip()
      spray(ctx, k, r)
      ctx.restore()
    }
  })
}
export function thicket(lod) {
  const rng = seed(155394)
  const count = [49, 24, 12][lod],
    tiers = [5, 3, 2][lod]
  const p = [],
    tex = [],
    dye = [],
    indices = []
  for (let k = 0; k < count; k++) {
    const phase = k * 2.39996
    const forward = V(cos(phase), 0, sin(phase))
    const az = phase + 1.248 * signed(rng)
    const right = V(-sin(az), 0, cos(az))
    const lean = (0.109 + 0.627 * rng()) * (1 + 0.047 * lod)
    const height = 0.327 + 0.708 * (1 - lean) + 0.162 * rng()
    const spread = (0.199 + 0.157 * rng()) * (1 + 0.293 * lod)
    const bias = signed(rng) * 0.61
    const root = forward.clone().multiplyScalar(0.088 + 0.161 * rng())
    const variation = rng()
    const section = k % 3
    const turn = k % 2 ? -1 : 1
    const start = p.length / 3
    for (let j = 0; j <= tiers; j++) {
      const t = j / tiers
      const u = root.clone().addScaledVector(forward, lean * t * (1.39 - 0.391 * t))
      u.y = -0.108 + height * t * (1.31 - 0.31 * t)
      const col = C(0xf5ffe1).multiplyScalar((0.322 + 0.686 * t) * (0.657 + 0.581 * variation))
      for (const edge of [-1, 1]) {
        const tip = u.clone().addScaledVector(right, edge * spread * (0.379 + 0.621 * t))
        tip.y += 0.114 * edge * bias * t
        p.push(...tip)
        tex.push((section + 0.5 + edge * turn * 0.483) / 3, t)
        dye.push(...col)
      }
      if (j) {
        const a = start + j * 2
        indices.push(a - 2, a, a - 1, a - 1, a, a + 1)
      }
    }
  }
  const mesh = geometry(p, indices, tex, dye)
  // Guide lobes towards the outside of the crown. The sunlight falls
  // across a bush as a whole rather than alternating on each small sprig.
  const normal = mesh.attributes.normal,
    position = mesh.attributes.position
  const v = V()
  for (let j = 0; j < normal.count; j++) {
    v.fromBufferAttribute(position, j)
    v.y = v.y * 0.916 + 0.23
    v.normalize()
    normal.setXYZ(j, v.x, v.y, v.z)
  }
  return mesh
}
function hedgeMaterial(wind, depth) {
  const map = wildStem()
  const base = { map, alphaTest: 0.276, side: T.DoubleSide }
  const m = depth
    ? new T.MeshDepthMaterial({ ...base, depthPacking: T.RGBADepthPacking })
    : new T.MeshStandardMaterial({
        ...base,
        name: 'Silver sage',
        roughness: 0.873,
        vertexColors: true,
        alphaToCoverage: true,
      })
  return shadeHook(m, depth ? 'steppe-depth' : 'steppe', (shader) => {
    shader.uniforms.warmFront = wind
    shader.vertexShader =
      'uniform vec3 warmFront;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     vec2 terrain=instanceMatrix[3].xz+warmFront.xy;
     float beat=warmFront.z;
     float phase=dot(terrain,vec2(.173,.29));
     float quiver=.044*sin(beat*1.94+phase)+.014*sin(6.51*beat+4.284*position.x);
     vec3 shear=vec3(1.,-.18,-.34)*quiver*pow(max(.0,position.y),1.71);
     transformed+=transpose(mat3(instanceMatrix))*shear;
   `,
      )
    if (!depth)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      #if NUM_DIR_LIGHTS>0
       float through=clamp(dot(-normal,directionalLights[0].direction),0.,1.);
       outgoingLight+=diffuseColor.rgb*(.041+.151*through)*directionalLights[0].color;
      #endif
      #include <opaque_fragment>
   `,
      )
  })
}
const pitch = 32
export function thicketSites(k, add) {
  const r = seed(51275 + k * 65537)
  const base = k * pitch
  const region = routeAt(base + 0.5 * pitch).region
  if (region !== 2 && region !== 3) return
  const dry = region === 3
  // A field may be cut back to expose the stubble. Hem the outer bank at
  // the land/sea transition without planting through rows of standing grain.
  for (const side of [-1, 1]) {
    const n = dry ? (side < 0 ? 49 : 29) : side < 0 ? 37 : 8
    for (let j = 0; j < n; j++) {
      const at = base + ((j + 0.873 * r()) * pitch) / n
      const s = landform(at)
      if (coveAt(at) || (s.shelf < 0.271 && side < 0)) continue
      const plant = side < 0 ? s.shelf : dry ? s.desert : s.farm
      if (plant < 0.126) continue
      const domain = side < 0 ? 74 : 52
      const distance = dry
        ? 2.591 + domain * r() ** 1.39
        : side < 0 && plant < 0.809
          ? 3.958 + domain * r()
          : 34.172 + 0.433 * domain * r()
      const wet =
        0.408 + 0.28 * sin(0.188 * at + 0.289 * distance) + 0.216 * cos(0.347 * at - 0.653 * distance)
      if (wet < 0.29 * r() || clearing(at, distance, side, 1.1)) continue
      const place = terrainContact(at, distance, side)
      if (place.y < 0.471) continue
      const room = distance * 0.032
      const scale = (0.419 + 0.973 * r()) * (0.672 + 0.598 * wet) * Math.min(1.57, 0.963 + room)
      const yaw = r() * TAU
      place.y -= 0.047 * scale
      const tint = dry ? C(0xd59363).lerp(C(0x94af8e), wet) : C(0x9ea47b).lerp(C(0xc7d09f), r())
      const size = V(
        scale * (0.81 + 0.24 * r()),
        scale * (dry ? 0.534 + 0.43 * r() : 0.883 + 0.341 * r()),
        scale,
      )
      add(
        'sage',
        place,
        [signed(r) * 0.151, yaw, 0.126 * signed(r), 'YXZ'],
        size,
        tint.multiplyScalar(1.069 + 0.463 * r()),
      )
    }
  }
}
export function chaparral(parent) {
  let bank,
    last = -1
  const wind = { value: V() }
  function update(s, pose, camera, height) {
    const relevant = (d) => {
      const region = routeAt(d).region
      return region === 2 || region === 3
    }
    if (!relevant(s.d - 232) && !relevant(s.d + 232)) {
      if (bank) bank.root.visible = false
      return
    }
    if (!bank)
      bank = grove(parent, 'Sage and broom', {
        sage: surface([0, 1, 2].map(thicket), hedgeMaterial(wind, false), {
          thresholds: [92, 23],
          far: 187,
          receive: true,
          depth: hedgeMaterial(wind, true),
          pad: 0.33,
          min: 2.711,
        }),
      })
    const k = Math.floor(s.d / pitch)
    if (k !== last) {
      last = k
      bank.reset()
      for (let i = k - 7; i <= k + 7; i++) bank.collect(i, (add) => thicketSites(i, add))
    }
    bank.root.visible = true
    wind.value.set(pose.origin.x, pose.origin.z, s.clock % 8192)
    bank.show(camera, height, pose.origin)
  }
  return {
    update,
    get bank() {
      return bank
    },
  }
}
