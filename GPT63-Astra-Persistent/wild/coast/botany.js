import { T, V, C, TAU, PI, cos, sin, lerp, seed, signed, smooth, geometry } from '../lib/space.js'
import { pbr, shadeHook, materialPair } from '../lib/pbr.js'
import { scan } from '../lib/scan.js'
import { terrainPoint } from './terrain.js'
import { grove } from './instances.js'
import { zoneAt } from './track.js'

const herbs = ['shrub_03', 'flower_gazania', 'crystalline_iceplant']
export const herbAssets = herbs.flatMap((id) => ['botany/' + id + '.bin', ...materialPair('botany/' + id)])

const windVertex = `
  #include <begin_vertex>
  vec3 rootWind=(modelMatrix*instanceMatrix[3]).xyz;
  vec2 field=rootWind.xz+wOrigin;
  float slow=sin(1.4*wTime-dot(field,vec2(.889,.521)));
  float gust=sin(dot(field,vec2(-2.478,-1.211))+2.954*wTime+slow);
  float leaf=sin(7.11*wTime+position.x*13.+position.z*8.73+gust);
  float h=clamp(position.y*3.9,.0,1.6);
  float velocity=.281+.087*slow+.091*gust+.026*leaf;
  float force=max(0.,position.y)*h*wStrength*velocity;
  vec3 drag=vec3(.46,-.038,.879)*force;
  vec3 sway=transpose(mat3(instanceMatrix))*drag;
  float amplitude=max(.01,length(instanceMatrix[1].xyz));
  transformed+=sway/amplitude;
`
function breeze(material, uniforms, lit) {
  return shadeHook(material, 'marine-breeze' + (lit ? 'lit' : 'depth'), (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader =
      `
     uniform float wTime;
     uniform float wStrength;
     uniform vec2 wOrigin;
     ` + shader.vertexShader.replace('#include <begin_vertex>', windVertex)
    if (!lit) return
    shader.fragmentShader =
      'uniform float leafFrost;\n' +
      shader.fragmentShader
        .replace(
          '#include <opaque_fragment>',
          `
       #if NUM_DIR_LIGHTS>0
         vec3 sunlight=directionalLights[0].color;
         vec3 direct=directionalLights[0].direction;
         float forward=max(0.,-dot(direct,normalize(vViewPosition)));
         float opposite=max(0.,-dot(normal,direct));
         float translucency=(.071+.235*pow(forward,3.32))*opposite;
         outgoingLight+=diffuseColor.rgb*sunlight*translucency*vec3(1.,.867,.421);
       #endif
       outgoingLight+=diffuseColor.rgb*.013;
       #include <opaque_fragment>
    `,
        )
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.598,.643,.693),leafFrost*.418);
    `,
        )
  })
}

// Each tuft contains broad green basal leaves, pale tips, awns and a few
// dry, heavily curved blades. It is painted and flexed in three dimensions.
function grassTuft(blades, steps, rng) {
  const p = [],
    n = [],
    uv = [],
    tint = [],
    idx = []
  const rf = (a, b) => lerp(a, b, rng())
  const blade = (az, from, rise, run, thickness, drift, col, bladeSteps, floret = false) => {
    const d = V(sin(az), 0, cos(az))
    const side = V(cos(az), 0, -sin(az))
    const head = p.length / 3
    const lean = 0.17 * signed(rng)
    const tone = col.clone()
    for (let i = 0; i <= bladeSteps; i++) {
      const t = i / bladeSteps
      const climb = t * (1 - t * t * drift)
      const centre = from.clone().addScaledVector(d, run * t * t)
      centre.y += rise * climb
      centre.x += lean * rise * t
      const half = floret
        ? thickness * (0.316 + 0.744 * sin(PI * t) ** 0.59)
        : thickness * (1 - t * t * (drift < 0.04 ? 0.49 : 0.972))
      const stem = V(
        2 * run * t * d.x + lean * rise,
        rise * (1 - 3 * t * t * drift),
        2 * run * t * d.z,
      ).normalize()
      const normal = V().crossVectors(stem, side).normalize()
      normal.y += 0.241
      normal.normalize()
      const light = floret ? 0.69 + 0.389 * t : 0.376 + 0.814 * smooth(0.02, 0.897, t)
      tone.copy(col).multiplyScalar(light)
      for (const s of [-1, 1]) {
        const delta = s * half
        p.push(centre.x + delta * side.x, centre.y, centre.z + delta * side.z)
        n.push(normal.x, normal.y, normal.z)
        tint.push(tone.r, tone.g, tone.b)
        uv.push(0.5 + s * 0.5, t)
      }
      if (i < bladeSteps) {
        const offset = head + 2 * i
        idx.push(offset, offset + 2, offset + 1, offset + 1, offset + 2, offset + 3)
      }
    }
    return from
      .clone()
      .addScaledVector(d, run)
      .add(V(lean * rise, rise * (1 - drift), 0))
  }
  for (let j = 0; j < blades; j++) {
    const a = TAU * rng(),
      offset = 0.117 * Math.sqrt(rng())
    const start = V(offset * sin(a), (-0.029 * offset) / 0.141, offset * cos(a))
    const growth = rf(0.121, 0.353) * (1.094 - offset * 1.9)
    const breadth = rf(0.00175, 0.00426)
    const cast = rf(0.03, 0.118) + offset * 0.38
    const tint = C(0x657132).lerp(C(0xb8a35f), rng() ** 2)
    tint.multiplyScalar(rf(0.667, 1.166))
    const stem = rng() < 0.064
    const length = stem ? growth * 1.523 : growth
    const end = blade(a, start, length, cast, breadth, stem ? 0.038 : rf(0.027, 0.331), tint, steps)
    if (stem) {
      const k = rf(0.037, 0.083)
      const stalkColor = C(0xdec284).multiplyScalar(rf(0.717, 1.094))
      for (let i = 0; i < 2; i++) blade(a + PI * 0.5 * i, end, k, 0.008, 0.00371, 0, stalkColor, 3, true)
    }
  }
  const shape = geometry(p, idx, uv, tint, n)
  shape.computeBoundingSphere()
  return shape
}
function library(uniforms) {
  const result = {}
  for (const id of herbs) {
    const main = pbr('botany/' + id, {
      side: T.DoubleSide,
      uvClamp: true,
      scale: 0.569,
      gloss: 0.463,
      alphaTest: 0.323,
      alphaToCoverage: true,
    })
    const shadow = new T.MeshDepthMaterial({
      map: main.map,
      side: T.DoubleSide,
      alphaTest: 0.36,
      depthPacking: T.RGBADepthPacking,
    })
    result[id] = {
      geometry: scan(id),
      variants: true,
      material: breeze(main, uniforms, true),
      depth: breeze(shadow, uniforms, false),
      cast: true,
      // max drag .485 * height factor 1.6 * wind 1.301, uniform scales
      shadowSway: 1.046,
      pad: 0.438,
      far: id === 'shrub_03' ? 37 : 19,
      min: id === 'shrub_03' ? 8.67 : 6.23,
    }
  }
  const rng = seed(41863)
  const blade = new T.MeshStandardMaterial({
    name: 'Marram grass',
    vertexColors: true,
    side: T.DoubleSide,
    color: 0xfffaed,
    roughness: 0.878,
  })
  const depth = new T.MeshDepthMaterial({ side: T.DoubleSide, depthPacking: T.RGBADepthPacking })
  result.marram = {
    geometry: [grassTuft(54, 5, rng), grassTuft(28, 3, rng), grassTuft(16, 2, rng)],
    material: breeze(blade, uniforms, true),
    depth: breeze(depth, uniforms, false),
    shadowSway: 1.046,
    pad: 0.74,
    far: 87,
    thresholds: [34.2, 12.41],
    cast: true,
  }
  return result
}

export function flora(parent) {
  const uniforms = {
    wTime: { value: 0 },
    wStrength: { value: 1 },
    wOrigin: { value: new T.Vector2() },
    leafFrost: { value: 0 },
  }
  const bank = grove(parent, 'Rock-pool succulents and dune grass', library(uniforms))
  let last = NaN
  function populate(s0, planting) {
    const rng = seed(663147 + s0 * 3169)
    const which = zoneAt(s0)
    const dry = which === 3
    const brush = C([0xdde3bc, 0xd3e899, 0xfce1a1, 0xe1a871, 0xd4b978, 0x88ad6e, 0x8f9da1, 0xbdb999][which])
    const count = which === 6 ? 47 : dry ? 89 : 339
    for (const side of [1, -1]) {
      for (let j = 0; j < count; j++) {
        const s = s0 + 16 * rng()
        const d = 0.157 + (side < 0 ? 1.504 : 3.117) * rng() ** 1.4
        const active = smooth(0.157, 0.566, d)
        const drift = 0.491 + 0.164 * sin(0.78 * s + d * 1.83) + 0.141 * sin(s * 1.715 + d * 4.17)
        if (rng() > 0.379 + drift || planting(s, side, d)) continue
        const angular = rng() * TAU
        const pos = terrainPoint(s, d, side)
        const sig = (0.29 + 0.71 * active) * (0.42 + 1.33 * drift) * (0.691 + 0.656 * rng())
        pos.y -= 0.011
        bank.add(
          'marram',
          pos,
          [0.117 * signed(rng), angular, 0.156 * signed(rng)],
          sig,
          brush.clone().multiplyScalar(0.84 + 0.49 * rng()),
        )
      }
      for (let j = 0; j < (dry ? 8 : which === 6 ? 0 : 45); j++) {
        const s = s0 + 16 * rng()
        const d = 0.391 + rng() * 1.23
        if (planting(s, side, d)) continue
        const pos = terrainPoint(s, d, side)
        const azimuth = TAU * rng()
        pos.y -= 0.011
        const density = 0.864 + 0.329 * cos(0.411 * s)
        if (rng() < 0.37) {
          const tint = C(dry ? 0xd09853 : 0xc7d888).multiplyScalar(0.719 + 0.664 * rng())
          bank.add(
            herbs[0],
            pos,
            [0.0291, azimuth, 0.11 * signed(rng)],
            (0.448 + rng() * 0.72) * density,
            tint,
            j % 4,
          )
        } else if (rng() < 0.604) {
          const tint = C(0xfff4ad).multiplyScalar(0.951 + 0.633 * rng())
          bank.add(herbs[1], pos, [0, azimuth, -0.14 * signed(rng)], 1.11 + rng() * 0.806, tint, j % 6)
        } else {
          bank.add(
            herbs[2],
            pos,
            [0.1 * signed(rng), azimuth, 0.0677 * signed(rng)],
            0.971 + 0.68 * rng(),
            C(0xdecc97),
            j % 4,
          )
        }
      }
    }
  }
  function place(d, pose, look, camera, height, t, planting = () => false) {
    const k = Math.floor(d / 16)
    if (k !== last) {
      bank.reset()
      for (let a = k - 5; a <= k + 5; a++) bank.collect(a, () => populate(a * 16, planting))
      last = k
    }
    const { origin } = pose
    uniforms.wTime.value = t % 4096
    uniforms.wStrength.value = look.wind ?? 1
    uniforms.wOrigin.value.set(origin.x, origin.z)
    uniforms.leafFrost.value = look.ice || 0
    bank.show(camera, height, origin)
  }
  return { place, bank }
}
