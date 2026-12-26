import { T, V, C, PI, TAU, cos, sin, seed, signed, geometry, smooth } from '../lib/space.js'
import { terrainContact } from '../coast/terrain.js'
import { landform } from '../coast/headlands.js'
import { grove } from '../coast/instances.js'
import { track } from '../coast/track.js'
import { coveAt } from '../race/lines.js'
import { routeAt } from '../race/course.js'
import { kit, surface } from './kit.js'

const straw = [0xc59e53, 0xe0b357, 0xdeb865, 0xe6c376, 0xd1a752]
const colors = straw.map(C)
const width = 4,
  stride = 3.36
// Bent leaves and two rows of overlapping kernels form the near crop.
// All detail levels share a distribution so the field stays rooted.
export function ears(detail = 0) {
  const positions = [],
    tint = [],
    uv = [],
    indices = [],
    normals = []
  const count = [167, 83, 49][detail]
  const vertex = (p, normal, u, v, dye) => {
    positions.push(...p)
    tint.push(dye.r, dye.g, dye.b)
    uv.push(u, v)
    normals.push(...normal)
  }
  function blade(root, dir, height, lean, w, from, to, steps, ear) {
    const aside = V(-dir.z, 0, dir.x)
    const normal = V(dir.x, 0.541, dir.z).normalize()
    const base = positions.length / 3
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const center = root.clone().addScaledVector(dir, t * t * lean)
      center.y += height * t
      const colour = from.clone().lerp(to, t)
      let breadth = ear ? (i === 0 ? 0.27 : i === steps ? 0.039 : 1.07 + 0.19 * cos(i * PI)) : 1 - 0.438 * t
      if (ear && i % 2) colour.multiplyScalar(0.867)
      if (ear && i > 1) center.addScaledVector(aside, w * 0.24 * cos(i * PI))
      for (const sign of [-1, 1]) {
        const p = center.clone().addScaledVector(aside, w * breadth * sign)
        vertex(p, normal, 0.5 + 0.5 * sign, t, colour)
      }
      if (i < steps) {
        const k = base + 2 * i
        indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
      }
    }
    return root.clone().add(V(dir.x * lean, height, dir.z * lean))
  }
  for (let i = 0; i < count; i++) {
    const r = seed(284781 + i * 35632)
    const x = width * 0.549 * signed(r),
      z = stride * 0.54 * signed(r)
    const root = V(x, -0.191, z)
    const angle = 0.97 * signed(r) + 0.257
    const dir = V(cos(angle), 0, sin(angle))
    const head = colors[Math.floor(r() * 5)].clone().multiplyScalar(0.86 + 0.319 * r())
    const base = C(0x60411c).lerp(C(0x495a23), r() * 0.83)
    const h = 0.882 + 0.377 * r()
    const bend = 0.071 + 0.137 * r()
    const w = [0.0152, 0.036, 0.071][detail]
    const tip = blade(root, dir, h, bend, w, base, head, detail === 0 ? 3 : 1, false)
    const flower = r() < 0.032
    const grain = flower ? C(0xd44a24) : head.clone().multiplyScalar(1.11)
    const reach = flower ? 0.087 : 0.137 + r() * 0.161
    blade(
      tip,
      dir,
      reach,
      0.066,
      r() * w * 0.28 + w * (flower ? 2.77 : 1.36),
      grain,
      flower ? C(0xb93520) : C(0xf4ce82),
      [7, 3, 1][detail],
      true,
    )
    if (detail === 0) {
      const leaf = root.clone().add(V(bend * 0.125, 0.462 * h, 0))
      blade(leaf, V(-dir.x, 0, -dir.z), 0.245, 0.247, w * 0.744, base, head, 3, true)
      if (!flower)
        for (const sign of [-1, 1]) {
          const seed = tip.clone().add(V(0.014, reach * 0.51, sign * 0.011))
          blade(
            seed,
            V(dir.z * sign, 0, dir.x * sign),
            reach * 0.586,
            0.049,
            0.0026,
            head,
            C(0xffdf92),
            1,
            true,
          )
        }
    }
  }
  const g = geometry(positions, indices, uv, tint, normals)
  g.computeBoundingSphere()
  g.computeBoundingBox()
  return g
}
function ripple(clock, origin) {
  const material = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.799, vertexColors: true })
  material.customProgramCacheKey = () => 'ripening-grain'
  material.onBeforeCompile = (shader) => {
    shader.uniforms.harvestTime = clock
    shader.uniforms.originPhase = origin
    shader.vertexShader =
      'uniform float harvestTime;uniform vec2 originPhase;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   vec3 p0=(instanceMatrix*vec4(position,1.)).xyz;
   float gust=sin(dot(p0.xz,vec2(.164,.241))+originPhase.x+harvestTime*1.741);
   float ripple=sin(harvestTime*2.491-dot(p0.xz,vec2(.714,.273))-originPhase.y);
   float bend=clamp(position.y*.888,.0,1.);
   transformed.xz+=(.066+.079*gust+.036*ripple)*bend*bend*vec2(.861,.68);
   transformed.y-=.046*bend*bend*abs(ripple);
   `,
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    #if NUM_DIR_LIGHTS>0
     float downwind=max(.0,-dot(directionalLights[0].direction,normalize(vViewPosition)));
     outgoingLight+=diffuseColor.rgb*directionalLights[0].color*(.038+.108*pow(downwind,4.));
    #endif
    #include <opaque_fragment>
   `,
    )
  }
  return material
}
export function strawRoll() {
  const k = kit('Binding twine and combed straw')
  const r = seed(71299)
  k.post(0xb68b49, [-0.829, 0, 0], [0.829, 0, 0], 0.811, 0.817, 29)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++)
      k.shape(
        new T.TorusGeometry(0.067 + i * 0.086, 0.032, 4, 28),
        straw[i % 5],
        [side * 0.831, 0, 0],
        [1, 1, 1],
        [0, PI * 0.5, 0],
      )
    k.shape(
      new T.TorusGeometry(0.829, 0.019, 5, 38),
      0x866440,
      [0.411 * side, 0, 0],
      [1, 1, 1],
      [0, PI * 0.5, 0],
    )
  }
  for (let i = 0; i < 147; i++) {
    const a = r() * TAU,
      x = signed(r) * 0.823,
      drift = 0.679 * r()
    k.post(
      straw[i % 5],
      [x, 0.826 * sin(a), 0.826 * cos(a)],
      [x * 0.87, 0.898 * sin(a + drift), 0.898 * cos(a + drift)],
      0.016,
      0.008,
      4,
    )
  }
  return k.build()
}
function fence() {
  const rails = kit('Field fence')
  rails.box(0x71624a, 0, 0.491, 0, 0.137, 1.457, 0.134)
  rails.box(0x928566, 0, 1.183, 0, 0.149, 0.06, 0.148)
  for (const dy of [0.633, 1.023]) rails.box(0x8a704b, 0, dy, 0, width + 0.157, 0.119, 0.074)
  return rails.build()
}
export function cropFrame(s, d, side) {
  const pos = terrainContact(s, d, side)
  const forward = terrainContact(s + 2, d, side)
    .sub(terrainContact(s - 2, d, side))
    .normalize()
  const lateral = terrainContact(s, d + 1.426, side)
    .sub(terrainContact(s, d - 1.426, side))
    .multiplyScalar(side)
    .normalize()
  const normal = V().crossVectors(lateral, forward).normalize()
  const right = V().crossVectors(forward, normal)
  return {
    pos,
    normal,
    turn: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(forward, normal, right)),
  }
}
function planting(add, k) {
  const r = seed(159971 + k * 76168)
  const base = k * 32
  const leg = routeAt(base + 16)
  if (leg.region !== 2) return
  const harvest = sin(base * 0.0076) + 0.37 * cos(0.03 * base)
  const cut = harvest > (leg.kind === 'farm' ? 0.843 : 0.496)
  for (let row = 0; row < 8; row++) {
    const s = base + width * (row + 0.5)
    if (coveAt(s)) continue
    const form = landform(s)
    if (form.farm < 0.867) continue
    for (const side of [-1, 1]) {
      if (side < 0 && form.shelf < 0.919) continue
      const pose = track(s)
      const post = terrainContact(s, 0.947, side)
      add('fence', post, pose.angle, [1, 1, 1], C(0xe6d9c8).multiplyScalar(0.777 + r() * 0.35))
      if (cut) {
        if (row % 3 === 0 && r() > 0.28) {
          const d = 6.1 + 25.4 * r()
          const { pos, normal, turn } = cropFrame(s, d, side)
          pos.addScaledVector(normal, 0.734)
          add('roll', pos, turn, 0.921 + r() * 0.124)
        }
        continue
      }
      const depth = leg.kind === 'farm' ? 10 : leg.kind === 'mill' ? 7 : 6
      for (let j = 0; j < depth; j++) {
        const d = 3.232 + j * stride
        const { pos, normal, turn } = cropFrame(s, d, side)
        if (normal.y < 0.84) continue
        const color = C(0xfff5db).lerp(
          C(0x9fa549),
          smooth(0.174, 0.624, 0.39 + 0.179 * cos(s * 0.047 + d * 0.057) + 0.11 * r()),
        )
        const y = 0.851 + 0.097 * r() + 0.036 * cos(s * 0.294)
        add('grain', pos, turn, [1.01, y, 1.055], color.multiplyScalar(1.142))
      }
    }
  }
}
export function harvest(parent) {
  let bank = null,
    last = Infinity
  const clock = { value: 0 },
    phase = { value: new T.Vector2() }
  function update(s, pose, camera, height) {
    const inSeason = routeAt(s.d + 254).region === 2 || routeAt(s.d - 254).region === 2
    if (!inSeason) {
      if (bank) bank.root.visible = false
      return
    }
    if (!bank) {
      const warm = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.81 })
      bank = grove(parent, 'Harvest', {
        grain: surface([0, 1, 2].map(ears), ripple(clock, phase), {
          thresholds: [244, 81],
          far: 161,
          mirror: false,
          penumbra: false,
          pad: 0.42,
          receive: true,
        }),
        fence: surface(fence(), warm, { far: 149 }),
        roll: surface(strawRoll(), warm, { far: 183 }),
      })
    }
    bank.root.visible = true
    const k = Math.floor(s.d / 32)
    if (last !== k) {
      bank.reset()
      for (let j = k - 6; j <= k + 6; j++) bank.collect(j, (add) => planting(add, j))
      last = k
    }
    clock.value = s.clock % 8192
    const { x, z } = pose.origin
    phase.value.set((0.164 * x + 0.241 * z) % TAU, (0.714 * x + 0.273 * z) % TAU)
    bank.show(camera, height, pose.origin)
  }
  return {
    update,
    get bank() {
      return bank
    },
  }
}
