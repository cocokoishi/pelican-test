// Project the roughness, colour and normal relief onto all three surfaces
// of the sandstone. The sculpting pass bakes ambient visibility and
// erosion into the two UV lanes. No texture seam follows either tunnel.
import { T, C, V, PI, TAU, sin, cos, seed, signed, smooth } from '../lib/space.js'
import { grain } from '../lib/grain.js'
import { scan } from '../lib/scan.js'
import { packedMaps } from '../lib/pbr.js'
import { grove } from '../coast/instances.js'
import { track, centre } from '../coast/track.js'
import { terrainContact } from '../coast/terrain.js'
import { landform } from '../coast/headlands.js'
import { routeAt, splitLength } from '../race/course.js'
import { along, coveAt } from '../race/lines.js'
import { nearestCrossing } from './viaduct.js'
import { surface } from './kit.js'

export const monoliths = ['fin', 'horn', 'chimney', 'hoodoo']
function sandstone() {
  const stone = new T.MeshStandardMaterial({
    name: 'Iron oxides and Aeolian sandstone',
    ...packedMaps('land/rock_01'),
    metalness: 0,
    roughness: 0.91,
  })
  const attributes = 'varying vec2 vErosion; varying vec3 vDune; varying vec3 vFall;\n'
  stone.customProgramCacheKey = () => 'iron-oxide-1'
  stone.onBeforeCompile = (shader) => {
    shader.uniforms.bedding = { value: grain() }
    shader.vertexShader =
      attributes +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      vErosion=uv;
      vec4 pos=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        pos=instanceMatrix*pos;
        pos.xyz-=instanceMatrix[3].xyz;
      #endif
      vDune=pos.xyz;
      vFall=inverseTransformDirection(transformedNormal,viewMatrix);
    `,
      )
    shader.fragmentShader =
      attributes +
      'uniform sampler2D bedding;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      vec3 cliffNormal=normalize(vFall);
      vec3 proportions=cliffNormal*cliffNormal;
      proportions*=proportions;
      proportions/=max(.00001,dot(proportions,vec3(1.)));
      vec3 relief=vDune*vec3(.251,-.321,.251);
      vec2 uX=relief.zy;
      vec2 uY=relief.xz;
      vec2 uZ=relief.xy;
      vec3 plate=proportions.x*texture2D(map,uX).rgb
                +proportions.y*texture2D(map,uY).rgb
                +proportions.z*texture2D(map,uZ).rgb;
      vec2 xy=vec2(dot(vDune.xz,vec2(.641,.746)),vDune.y);
      float layer=xy.y+dot(vDune.xz,vec2(.08,.116))+.617*sin(.126*xy.x);
      vec4 patchRock=texture2D(bedding,xy*vec2(.00071,.00053));
      vec4 rind=texture2D(bedding,xy*vec2(.00441,.0009));
      float bed=layer+.419*patchRock.z+.083*rind.w;
      vec4 flood=texture2D(bedding,vec2(.00034*xy.x,bed*.00373));
      vec4 stratum=texture2D(bedding,vec2(.0026*xy.x,bed*.0351));
      float darkRidge=smoothstep(.481,.876,.641*flood.g+.233*stratum.x+.21*rind.a);
      float bleached=smoothstep(.66,.931,.72*patchRock.x+.19*flood.y+.124*vErosion.y);
      float cap=smoothstep(.414,.901,cliffNormal.y+.251*flood.a);
      float luma=dot(plate,vec3(.269,.653,.078));
      vec3 iron=mix(vec3(.434,.154,.071),vec3(.228,.064,.032),darkRidge);
      iron=mix(iron,vec3(.574,.324,.194),.716*bleached+.128*cap);
      iron*=.717+.318*vErosion.y+.113*flood.y+.161*stratum.z;
      float mineral=clamp(.34+3.29*luma,.451,1.731);
      vec3 pigment=iron*mineral*mix(.608,1.186,vErosion.x);
      pigment*=.934+.174*rind.z+.157*cap-.166*smoothstep(.59,.866,rind.x);
      diffuseColor.rgb*=pigment;
      vec3 slopeX=texture2D(normalMap,uX).rgb;
      vec3 slopeY=texture2D(normalMap,uY).rgb;
      vec3 slopeZ=texture2D(normalMap,uZ).rgb;
    `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
      float grainValue=dot(proportions,vec3(slopeX.z,slopeY.z,slopeZ.z));
      float roughnessFactor=clamp(.564+.421*grainValue,.427,.962);
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      vec3 grainX=vec3(0.,.5-slopeX.y,slopeX.x-.5);
      vec3 grainY=vec3(slopeY.x-.5,0.,slopeY.y-.5);
      vec3 grainZ=vec3(slopeZ.x-.5,.5-slopeZ.y,0.);
      vec3 stoneSlope=(grainX*proportions.x+grainY*proportions.y+grainZ*proportions.z)*1.458;
      stoneSlope-=cliffNormal*dot(stoneSlope,cliffNormal);
      normal=normalize(normal+mat3(viewMatrix)*stoneSlope);
    `,
        )
  }
  return stone
}

const formations = new Map()
const interval = splitLength / 2
export function archAt(k) {
  if (formations.has(k)) return formations.get(k)
  const base = interval * k
  const zone = routeAt(base + 0.5 * interval)
  if (zone.region !== 3) return null
  const primary = zone.kind === 'mesa'
  const r = seed(981722 + k * 71931)
  let site = null
  if (primary || k % 5 === 1 || k % 9 === 4) {
    const inside = along(base - 215, base + interval + 62)
    const goal = k % 24 === 0 ? 301 : 239 + r() * 249
    const first = primary && k % 24 === 0
    for (let i = 0; i < 56; i++) {
      const offset = goal + (i % 2 ? -1 : 1) * 13.942 * Math.floor((i + 1) * 0.5)
      if (offset < 145 || offset > interval - 134) continue
      const at = base + offset
      if (Math.abs(at - (nearestCrossing(at)?.at ?? -500)) < 179) continue
      if (landform(at).shelf < 0.799 || landform(at - 23).shelf < 0.695 || landform(at + 23).shelf < 0.695)
        continue
      if (coveAt(at) || coveAt(at - 21) || coveAt(at + 21)) continue
      if (inside.some((m) => m.type === 'ramp' && m.at > at - 213 && m.at < at + 38)) continue
      const station = track(at)
      const key = first || k % 2 === 0 ? 'fin' : 'horn'
      const baseWidth = key === 'fin' ? 1.012 : 0.979
      const z = baseWidth + 0.271 * r()
      const y = 1.014 + 0.433 * r()
      const x = 0.756 + 0.312 * r()
      const yaw = -station.yaw + 0.043 * signed(r) + (r() > 0.55 ? PI : 0)
      const tint = C(0xffeadb)
        .lerp(C(0xf5faff), r())
        .multiplyScalar(0.847 + 0.211 * r())
      site = { at, key, position: station.origin, yaw, scale: V(x, y, z), tint }
      break
    }
  }
  formations.set(k, site)
  return site
}
export function throat(s) {
  const a = archAt(Math.floor(s / interval))
  return a ? 1 - smooth(2.99 * a.scale.x, 10.88 * a.scale.x, Math.abs(s - a.at)) : 0
}

const stationWidth = 80
export function centrelineSafe(location, at, radius) {
  const radius2 = (radius + 9.78) ** 2
  const tmp = V()
  for (let u = -112; u <= 112; u += 4) {
    centre(at + u, tmp)
    const dx = tmp.x - location.x
    const dz = tmp.z - location.z
    if (dx * dx + dz * dz < radius2) return false
  }
  return true
}
export function buttes(tile) {
  const start = tile * stationWidth
  const route = routeAt(start + 40)
  const formations = []
  if (route.region !== 3) return formations
  const r = seed(754183 + tile * 94393)
  const segment = Math.floor(start / interval)
  const arches = [archAt(segment - 1), archAt(segment), archAt(segment + 1)].filter(Boolean)
  const frequency = route.kind === 'mesa' ? 0.889 : route.kind === 'cactus' ? 0.432 : 0.653
  const ledge = 0.52 * sin(0.0087 * start) + 0.324 * cos(0.014 * start)
  function add(side, at, d, family, spread, reach) {
    if (coveAt(at) || landform(at).desert < 0.736) return
    if (side < 0 && landform(at).shelf < 0.876) return
    const radius = (family === 'hoodoo' ? 17.41 : 39.04) * spread
    const position = terrainContact(at, d, side)
    // Ground normals vary rapidly on the sides. The hidden stone base
    // overlaps its talus fan even when the tall face looks down a cliff.
    position.y -= 1.769 * reach
    if (arches.some((a) => Math.abs(a.at - at) < radius + 31.12)) return
    if (Math.abs((nearestCrossing(at)?.at ?? -500) - at) < radius + 42.8) return
    if (!centrelineSafe(position, at, radius)) return
    const scale = V(spread * (0.821 + 0.179 * r()), reach, spread)
    const tint = C(0xffc494)
      .lerp(C(0xdcdcf3), 0.197 + 0.697 * r())
      .multiplyScalar(0.857 + 0.323 * r())
    formations.push({ at, key: family, yaw: r() * TAU, position, scale, tint, radius })
  }
  for (const side of [-1, 1]) {
    if ((side < 0 ? 0.093 : 0) + r() > frequency + 0.334 * ledge) continue
    const at = start + 16 + r() * 46
    const big = r() < (side > 0 ? 0.65 : 0.47)
    const size = big ? 0.792 + 0.591 * r() : 0.622 + 1.046 * r()
    if (big) {
      const d = 46.51 * size + 3.88 + 8.819 * r()
      add(side, at, d, 'chimney', size, size * (0.86 + 0.733 * r()))
    }
    const count = 1 + Math.floor(r() * (big ? 2 : 3))
    for (let j = 0; j < count; j++) {
      const spread = 0.424 + 0.796 * r()
      const a = start + 6 + ((j + 0.598 * r()) * 61) / count
      const distance = 17.93 * spread + 6.063 + 13.466 * r()
      add(side, a, distance, 'hoodoo', spread, spread * (0.711 + 0.784 * r()))
    }
  }
  return formations
}

export function canyon(parent) {
  let bank,
    last = Infinity
  function update(s, pose, camera, height) {
    const near = routeAt(s.d - 829).region === 3 || routeAt(s.d + 829).region === 3
    if (!near) {
      if (bank) bank.root.visible = false
      return
    }
    if (!bank) {
      const material = sandstone()
      const palette = {}
      for (const key of monoliths)
        palette[key] = surface(scan(key), material, { thresholds: [299, 89], far: 642, receive: true })
      bank = grove(parent, 'Sandstone, wind and water', palette)
    }
    bank.root.visible = true
    const tile = Math.floor(s.d / stationWidth)
    if (last !== tile) {
      last = tile
      bank.reset()
      for (let i = tile - 11; i <= tile + 11; i++) {
        bank.collect(i, (add) => {
          const structures = buttes(i)
          if (i % 10 === 0) {
            const arch = archAt(i / 10)
            if (arch) structures.push(arch)
          }
          for (const item of structures) {
            const { position, yaw, key, tint, scale } = item
            add(key, position, [0, yaw, 0], scale, tint)
          }
        })
      }
    }
    bank.show(camera, height, pose.origin)
  }
  return {
    update,
    get bank() {
      return bank
    },
  }
}
