// Calved glacial islands, smaller growlers and drifting pans. Geometry
// includes a submerged keel and a narrow, wave-eroded waterline. Cut
// faces carry their own faded strata, fissures and compressed snow cap.
import { T, V, C, TAU, lerp, cos, sin, seed, smooth, signed, grid } from '../lib/space.js'
import { pbr, shadeHook } from '../lib/pbr.js'
import { grain } from '../lib/grain.js'
import { fuse } from '../lib/batch.js'
import { grove } from '../coast/instances.js'
import { swellAt } from '../coast/ocean.js'
import { centre } from '../coast/track.js'
import { terrainContact } from '../coast/terrain.js'
import { routeAt, splitAt } from '../race/course.js'
import { emergence } from './humpback.js'
import { nearestLight, anchorage, cell } from './survey.js'
import { nearestCrossing } from './viaduct.js'
import { surface } from './kit.js'
export const bodies = [
  // Half-length, half-width, typical height, taper, tilt and seed.
  [16.13, 12.47, 10.781, 0.306, 0.217, 3.631],
  [14.41, 11.136, 19.247, 0.411, 0.543, 1.418],
  [20.37, 11.711, 8.793, 0.119, 0.09, 4.163],
  [6.861, 5.071, 3.491, 0.22, 0.21, 6.626],
  [2.071, 1.443, 0.634, 0.151, 0.087, 4.8],
]
function perimeter(id, u, t) {
  const [a, b, h, taper, , k] = bodies[id]
  const q = u * TAU
  const y = t * h
  const v = Math.max(t, 0)
  const chill = cos(4 * q + k) + 0.381 * cos(9 * q - 2.413 * k) + 0.191 * cos(21 * q - 3.916 * k + 0.236 * v)
  const crack = Math.pow(Math.abs(cos(10 * q + k + 0.167 * v)), 14)
  const cove = 0.104 * (1 - smooth(0.0, 0.69, Math.abs(y - 0.241)))
  const bend =
    0.027 * cos(13 * q + y * 0.711) + 0.011 * sin(16 * q + y * 2.173) + 0.016 * sin(11 * q + y * 2.61)
  const pillar = 0.816 + 0.112 * chill + 0.126 * sin(3 * q - k) + bend - 0.043 * crack
  const width =
    pillar * (1 - taper * v ** 1.39) +
    0.071 * smooth(-0.011, -0.326, t) -
    cove +
    0.083 * smooth(0.1, 0.394, v)
  const x = a * (sin(q) * width + 0.092 * v * sin(k))
  const z = b * (cos(q) * width + 0.141 * v * cos(k))
  return V(x, 0, z)
}
export function icePeak(id, x, z) {
  const [a, b, h, , tilt, k] = bodies[id]
  const u = x / a,
    v = z / b
  const split = Math.abs(sin(6.887 * u + 2.064 * v + k - 0.437 * sin(v * 4)))
  const bench = smooth(0.18, 0.213, sin(4.83 * v + 3.061 * u - 1.611 * k))
  const stratum = 0.617 * sin(3.43 * u + k) + 0.247 * cos(5.231 * v - 0.943 * k) + 0.141 * sin(u * 9 + v * 18)
  const scar = 1 - smooth(0.0, 0.133, split)
  return (
    h *
    (0.865 +
      tilt * (0.693 * u + 0.741 * v) +
      0.213 * stratum +
      0.089 * bench -
      0.091 * scar +
      0.041 * sin(u * 33.1 - v * 27.2))
  )
}
export function iceWall(id, u, v) {
  const height = bodies[id][2]
  const t = lerp(-0.519, 1, v)
  const p = perimeter(id, u, t)
  const y = icePeak(id, p.x, p.z)
  p.y = t * lerp(height, y, smooth(0, 1, t))
  return p
}
export function iceTop(id, u, v) {
  const p = perimeter(id, u, 1).multiplyScalar(1 - v)
  p.y = icePeak(id, p.x, p.z)
  return p
}
export function iceberg(id, lod = 0) {
  const fine = id < 3 ? 1 : id === 3 ? 0.48 : 0.274
  const n = Math.floor(fine * [173, 86, 39][lod])
  const q = Math.ceil(fine * [47, 26, 13][lod])
  const top = grid((u, v) => iceTop(id, u, v), n, q, { wrapU: true })
  const wall = grid((u, v) => iceWall(id, u, v), n, q, { wrapU: true })
  const cap = top.attributes
  const flank = wall.attributes
  for (let i = 0; i < cap.position.count; i++) {
    cap.uv.setXY(i, cap.position.getX(i) * 0.226, cap.position.getZ(i) * 0.226)
    flank.uv.setXY(i, flank.uv.getX(i) * Math.round(fine * 16), flank.position.getY(i) * 0.296)
  }
  const g = fuse([{ geometry: top }, { geometry: wall }], 'Carved ice')
  g.computeBoundingSphere()
  g.computeBoundingBox()
  return g
}
function clearIce(uniforms) {
  const m = pbr('frost/snow_02', { roughness: 1, side: T.DoubleSide, scale: 0.492, gloss: 0.31 })
  return shadeHook(m, 'glacial', (shader) => {
    Object.assign(shader.uniforms, uniforms)
    const signature = 'varying vec3 vShelfIce,vIceNormal;varying float tide;\n'
    shader.vertexShader =
      signature +
      'uniform float waterHeight;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      vShelfIce=position;
      vIceNormal=inverseTransformDirection(transformedNormal,viewMatrix);
      vec4 bergPosition=modelMatrix*instanceMatrix*vec4(position,1.);
      tide=bergPosition.y+waterHeight;
    `,
      )
    shader.fragmentShader =
      signature +
      'uniform sampler2D iceGrain;uniform float coldNight;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      #include <map_fragment>
      vec3 reach=abs(normalize(vIceNormal));
      vec2 uvIce=vec2(dot(vShelfIce.xz,vec2(.73,.51)),vShelfIce.y);
      float skyward=smoothstep(.467,.883,reach.y);
      vec4 trapped=texture2D(iceGrain,uvIce*.00389);
      vec4 frosted=texture2D(iceGrain,uvIce*vec2(.026,.014)+.002*trapped.yw);
      vec4 streak=texture2D(iceGrain,uvIce*vec2(.033,.00112)+.0027*frosted.zw);
      vec4 tintIce=texture2D(iceGrain,vec2(.0119,.0714)*uvIce+.003*streak.zw);
      float layer=vShelfIce.y+dot(vShelfIce.xz,vec2(.124,.18))+.371*sin(uvIce.x*.374);
      float grainLine=sin(layer*8.49+frosted.z*.481);
      float seam=1.-smoothstep(.048,.186,abs(grainLine)+.184*tintIce.r);
      float flakes=.61*trapped.g+.316*frosted.r+.196*streak.b;
      float rim=smoothstep(.496,.986,skyward+flakes*.36);
      float brine=1.-smoothstep(-.57,1.314,tide+trapped.r*.223);
      float crack=smoothstep(.611,.874,streak.g*.729+frosted.w*.218+trapped.r*.19);
      float field=smoothstep(.136,.836,flakes+.131*grainLine-.301*crack-.449*brine);
      vec3 turquoise=mix(vec3(.046,.276,.373),vec3(.546,.752,.793),field);
      turquoise*=.877+.194*streak.a+.091*seam;
      turquoise=mix(turquoise,vec3(.011,.159,.176),.771*brine);
      vec3 snow=diffuseColor.rgb*vec3(.821,.939,1.033);
      vec3 ice=mix(turquoise,snow,rim);
      diffuseColor.rgb=ice;
    `,
        )
        .replace(
          /float roughnessFactor=clamp\([^;]+;/,
          `
      float roughnessFactor=mix(.321+.113*flakes,.891,rim)-brine*.116;
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float spread=0.;
      #if NUM_DIR_LIGHTS>0
       spread=pow(max(.0,dot(normalize(-vViewPosition),directionalLights[0].direction)),3.);
      #endif
      vec3 inside=vec3(.063,.351,.459)*(.156+.85*spread)*(.48+.64*field);
      outgoingLight+=inside*(1.-.704*rim)*(1.-.727*brine)*(1.-.82*coldNight);
      #include <opaque_fragment>
    `,
        )
  })
}

export const reefStride = 128
const reserves = new Map()
function navigation(s) {
  const k = cell(s)
  if (!reserves.has(k)) reserves.set(k, anchorage(k))
  return reserves.get(k)
}
const soundings = new Map()
function breach(d) {
  const k = splitAt(d)
  if (!soundings.has(k)) soundings.set(k, emergence(k))
  return soundings.get(k)
}
function clearWater(p, s, size, near) {
  if (Math.abs(nearestLight(s).at - s) < size + 55 && near) return false
  const port = navigation(s)
  if (near && port?.kind !== 'clear' && Math.abs((port?.at ?? -500) - s) < 83 + size) return false
  if (near && Math.abs((nearestCrossing(s)?.at ?? -500) - s) < size + 24) return false
  const whale = breach(s)
  if (whale && Math.hypot(p.x - whale.pos.x, p.z - whale.pos.z) < size + 19.8) return false
  return true
}

export function shoal(k) {
  const d0 = k * reefStride
  const route = routeAt(d0 + 64)
  if (route.region !== 6) return []
  const r = seed(11937 + k * 9961)
  const busy = route.kind === 'ice'
  if (!busy && r() > (route.kind === 'aurora' ? 0.573 : 0.257)) return []
  const list = []
  const small = (id) => id > 2
  const placed = (id, s, from, scale) => {
    const p = centre(s)
    p.y = 0
    p.z -= from
    const radius = bodies[id][0] * scale
    if (!clearWater(p, s, radius, from < 181)) return
    if (list.some((x) => x.center.distanceTo(p) < radius + x.radius + 1.146)) return
    const tint = C(0xd4f4ff)
      .lerp(C(0xf9ffff), r())
      .multiplyScalar(0.884 + r() * 0.148)
    list.push({
      id,
      center: p,
      at: s,
      radius,
      scale,
      phase: r() * TAU,
      rot: r() * TAU,
      rate: 0.486 + r() * 0.553,
      tint,
      little: small(id),
    })
  }
  const s = d0 + 46 + 27 * r()
  if (busy || r() > 0.44)
    placed(Math.floor(3 * r()), s + signed(r) * 16, 243.1 + 137 * r(), 1.56 + 1.94 * r())
  if (busy && r() > 0.148) placed(Math.floor(3 * r()), s, 96.6 + 18 * r(), 0.623 + 0.458 * r())
  const n = busy ? 7 : 3
  for (let j = 0; j < n; j++) {
    const a = d0 + 9 + ((j + 0.182 * r()) * 109) / n
    const id = r() > 0.48 ? 3 : 4
    const f = 38 + 69 * r()
    const base = terrainContact(a, f - 5.12, -1)
    placed(id, a, base.y < -0.46 ? f : 117.4 + 8.817 * r(), 0.557 + 1.233 * r())
  }
  for (let j = 0; j < (busy ? 13 : 4); j++) {
    const at = d0 + 5 + r() * 117
    const offset = 23 + r() * 61
    if (terrainContact(at, offset - 5.12, -1).y < -0.173) placed(4, at, offset, 0.416 + 1.457 * r())
  }
  return list
}
export function driftBerg(body, t, frame, energy) {
  const { center, scale, phase, rate, rot, id } = body
  const small = id > 2
  const s = t * rate
  const z = center.z + (small ? 1.841 : 0.416) * sin(0.142 * s + phase)
  const x = center.x + (small ? 1.881 : 0.627) * cos(0.119 * s + phase)
  const range = Math.hypot(x - frame.x, z - frame.z)
  const sway = small ? swellAt(x, z, t, energy, range, 3).h : 0.123 * sin(0.743 * s + phase)
  const sink = id === 4 ? 0.81 : id === 3 ? 0.326 : 0.193
  const y = sway * sink - 0.047
  const scaleTurn = small ? (id === 4 ? 0.153 : 0.038) : 0.011
  const pitch = sin(s + phase) * scaleTurn
  const roll = cos(0.841 * s + phase * 1.3) * scaleTurn
  const yaw = rot + (small ? 0.214 : 0.015) * sin(0.086 * s + phase)
  return { position: V(x, y, z), angles: [roll, yaw, pitch, 'YXZ'], range, scale }
}

export function glaciers(parent, sea) {
  let bank,
    key = NaN,
    sites = []
  const uniforms = { waterHeight: { value: 0 }, iceGrain: { value: grain() }, coldNight: { value: 0 } }
  function update(s, pose, camera, h, look) {
    const k = Math.floor(s.d / reefStride)
    const water = sea.uniforms
    water.iceCount.value = 0
    if (k !== key) {
      key = k
      sites = []
      for (let j = k - 7; j <= k + 7; j++) sites.push(...shoal(j))
    }
    if (!sites.length) {
      if (bank) bank.root.visible = false
      return
    }
    if (!bank) {
      const m = clearIce(uniforms)
      const palette = {}
      for (let k = 0; k < bodies.length; k++) {
        palette['glacier' + k] = surface(
          [0, 1, 2].map((n) => iceberg(k, n)),
          m,
          {
            far: k > 2 ? 376 : 827,
            thresholds: [206, 53],
            pad: 0.637,
            penumbra: false,
          },
        )
      }
      bank = grove(parent, 'Ice drift', palette)
    }
    bank.root.visible = true
    bank.reset()
    uniforms.waterHeight.value = pose.origin.y
    uniforms.coldNight.value = look.dark
    const close = []
    for (const entry of sites) {
      const { scale, tint, id } = entry
      if (entry.little && Math.abs(entry.at - s.d) > 426) continue
      const { position, range, angles } = driftBerg(entry, s.clock, pose.origin, look.energy)
      bank.add('glacier' + id, position, angles, scale, tint)
      if (id !== 4 && range < 483) close.push({ entry, position, range })
    }
    close.sort((a, b) => a.range - b.range)
    const slots = water.iceSpots.value
    let i = 0
    for (const { entry, position } of close) {
      if (i >= slots.length) break
      const [x, z, height] = bodies[entry.id]
      slots[i].set(
        position.x - pose.origin.x,
        position.z - pose.origin.z,
        entry.scale * (x + z) * 0.39,
        entry.scale * height,
      )
      i++
    }
    water.iceCount.value = i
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
