import { T, V, C, PI, TAU, cos, sin, spline, smooth, grid, seed, signed, lerp } from '../lib/space.js'
import { grove } from '../coast/instances.js'
import { centre } from '../coast/track.js'
import { routeAt } from '../race/course.js'
import { imageMap } from '../lib/stock.js'
import { kit, surface } from './kit.js'

const profile = spline([
  [3.82, 1.17],
  [4.86, 1.38],
  [6.714, 2.479],
  [8.64, 4.087],
  [10.486, 5.564],
  [12.37, 6.688],
  [14.361, 7.257],
  [16.488, 7.122],
  [18.496, 6.55],
  [20.212, 5.074],
  [21.636, 3.352],
  [22.268, 1.792],
  [22.46, 0.816],
  [22.55, 0.017],
])
const colors = [
  [0xcf3d20, 0xf1a336, 0xf2d897, 0x9e2c1c],
  [0x183f52, 0x639a98, 0xf3e9ce, 0xe6983a],
  [0xd9b763, 0xe9dfcc, 0x752128, 0x953729],
  [0x32444a, 0xb5482d, 0xda8a43, 0xe8d4a2],
]
function panel(id, i, h) {
  const p = colors[id]
  if (h < 4.93) return C(0x292a26)
  if (h < 5.67 || h > 22.117) return C(p[3])
  if (id === 0) return C(p[i % 3])
  if (id === 1) return C(p[h > 14.61 && h < 16.177 ? 3 : i % 2 ? 0 : 1])
  if (id === 2) return C(p[(Math.floor(h * 0.61 + i * 0.49) % 2) + (h > 8.26 && h < 17.54 ? 2 : 0)])
  return C(p[(Math.floor(h * 0.474 + 0.4 * Math.cos(i * 0.52)) + 4) % 4])
}
// Two seam vertices per gore preserve hard changes of fabric dye without
// flattening the narrow dents made by the load tapes.
export function envelope(id) {
  const body = kit('Ripstop gores')
  for (let i = 0; i < 24; i++) {
    const angle = (TAU * i) / 24
    body.shape(
      grid(
        (u, v) => {
          const [height, w] = profile(u)
          const a = angle + (TAU * v) / 24
          const r = w * (1 - 0.036 * (1 - sin(PI * v)) ** 3)
          return V(r * cos(a), height, r * sin(a))
        },
        52,
        7,
        {
          shade: (u, v) => {
            const [h] = profile(u)
            const shadow = 0.774 + 0.19 * sin(PI * v) + 0.096 * sin(PI * u)
            return panel(id, i, h).multiplyScalar(shadow)
          },
        },
      ),
    )
  }
  return body.build()
}
function wicker() {
  const m = kit('Braided basket, twin burners and suspension wires')
  m.box(0x916035, 0, 0.57, 0, 1.877, 1.158, 1.418)
  m.box(0x413127, 0, 0.061, 0, 2.041, 0.128, 1.493)
  m.box(0x4c3224, 0, 1.161, 0, 1.987, 0.196, 1.484)
  for (let j = 0; j < 11; j++)
    m.box(j % 2 ? 0x784827 : 0xa6794e, 0, 0.174 + j * 0.086, 0, 1.921, 0.047, 1.458)
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      m.post(0x382c23, [x * 0.883, 1.138, z * 0.639], [x * 0.914, 2.968, z * 0.661], 0.052)
      m.post(0x302c2a, [x * 0.901, 2.899, z * 0.661], [x * 1.36, 5.987, z * 1.157], 0.022)
      m.post(0x302c2a, [x * 0.901, 2.899, z * 0.661], [x * 0.932, 4.114, z * 0.733], 0.017)
      m.post(0x524d43, [x * 0.914, 2.968, z * 0.661], [-x * 0.914, 2.968, z * 0.661], 0.023)
      m.post(0x524d43, [x * 0.914, 2.968, z * 0.661], [x * 0.914, 2.968, -z * 0.661], 0.024)
    }
  for (const x of [-0.26, 0.26]) m.post(0x34353a, [x, 2.722, 0], [x, 3.214, 0], 0.219, 0.261, 12)
  return m.build()
}
function translucent() {
  const silk = new T.MeshStandardMaterial({
    name: 'Cold and backlit nylon',
    side: T.DoubleSide,
    roughness: 0.614,
    metalness: 0.019,
    vertexColors: true,
    normalMap: imageMap('ride/linen-normal.jpg', [4.29, 43.71]),
    normalScale: new T.Vector2(0.237, 0.237),
  })
  silk.customProgramCacheKey = () => 'burner-nylon'
  silk.onBeforeCompile = (shader) => {
    const vary = 'varying vec2 basketLight;\n'
    shader.vertexShader =
      vary +
      shader.vertexShader.replace(
        '#include <color_vertex>',
        `
    #include <color_vertex>
    #ifdef USE_INSTANCING_COLOR
     vColor.rgb=color.rgb;
     basketLight=vec2(position.y,instanceColor.r);
    #else
     basketLight=vec2(position.y,0.);
    #endif
   `,
      )
    shader.fragmentShader =
      vary +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     float fire=exp(-.139*max(.0,basketLight.x-5.7))*basketLight.y;
     float scatter=.098+.38*(1.-smoothstep(6.,18.,basketLight.x));
     outgoingLight+=diffuseColor.rgb*vec3(.994,.36,.084)*fire*3.18;
     #if NUM_DIR_LIGHTS>0
      outgoingLight+=diffuseColor.rgb*directionalLights[0].color*.167*scatter;
     #endif
     #include <opaque_fragment>
   `,
      )
  }
  return silk
}
function family() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.627 })
  const jet = kit('Propane flame')
  jet.post(0xffdf65, [0, 0, 0], [0, 1.713, 0], 0.193, 0.076, 9)
  return {
    aerostat: surface(
      colors.map((_, i) => envelope(i)),
      translucent(),
      { variants: true, far: 682, pad: 2.2, penumbra: false },
    ),
    wicker: surface(wicker(), m, { far: 491, penumbra: false }),
    flame: surface(
      jet.build(),
      new T.MeshStandardMaterial({ color: 0xff7433, emissive: 0xff992b, emissiveIntensity: 4.1 }),
      { far: 251, penumbra: false },
    ),
  }
}
const pitch = 384
export function hangar(k) {
  const from = k * pitch
  if (from < 0) return []
  const route = routeAt(from + 0.5 * pitch)
  const r = seed(27822 + k * 38162)
  const show = route.kind === 'balloon'
  const yes =
    show ||
    (route.region === 2 && r() < 0.316) ||
    (['citrus', 'beacon', 'home', 'sakura', 'regatta'].includes(route.kind) && k % 13 === 4)
  if (!yes) return []
  const n = show ? 2 + Math.floor(2 * r()) : 1
  return Array.from({ length: n }, (_, j) => {
    const station = from + (pitch * (j + 0.5)) / n + signed(r) * 18
    const base = centre(station)
    const near = show && j === 0
    const side = near || r() < 0.566 ? -1 : 1
    base.z += side * (near ? 47 + 30 * r() : 84 + 131 * r())
    base.y += side < 0 ? (near ? 20 : 28) + 46 * r() : 66 + 68 * r()
    return {
      id: Math.floor(r() * 4),
      at: station,
      base,
      scale: 0.71 + 0.669 * r(),
      phase: TAU * r(),
      yaw: TAU * r(),
      rate: 0.85 + 0.24 * r(),
    }
  })
}
export function ascend(b, clock) {
  const t = b.rate * clock
  const q = 0.0461 * t + b.phase
  const jet = cos(1.178 * t + b.phase) + 0.41 * sin(0.641 * t + b.yaw)
  const fire = smooth(0.434, 1.014, jet) * (0.866 + 0.134 * cos(12.77 * t + b.phase))
  const center = b.base
    .clone()
    .add(V(27.41 * sin(q), 4.816 * cos(0.137 * t + b.phase) + 0.298 * fire, 13.807 * sin(q * 0.718 + 0.144)))
  const yaw = b.yaw + 0.174 * sin(q * 1.794)
  const angle = 0.017 * sin(0.686 * t) + 0.024 * cos(q + 0.179)
  const roll = 0.023 * sin(0.869 * t + b.yaw)
  return { center, angles: [roll, yaw, angle, 'YXZ'], fire }
}
export function balloons(parent) {
  let bank,
    last = NaN,
    items = []
  function update(s, pose, camera, height) {
    const i = Math.floor(s.d / pitch)
    if (last !== i) {
      last = i
      items = []
      for (let k = i - 2; k <= i + 2; k++) items.push(...hangar(k))
    }
    if (!items.length) {
      if (bank) bank.root.visible = false
      return
    }
    if (!bank) bank = grove(parent, 'Balloon festival', family())
    bank.reset()
    bank.root.visible = true
    for (const b of items) {
      const { center, angles, fire } = ascend(b, s.clock)
      const q = new T.Quaternion().setFromEuler(new T.Euler(...angles))
      bank.add('aerostat', center, q, b.scale, C(0xffffff).setRGB(fire, 1, 1), b.id)
      bank.add('wicker', center, q, b.scale)
      if (fire > 0.011) {
        const p = V(0, 3.211, 0).multiplyScalar(b.scale).applyQuaternion(q).add(center)
        bank.add('flame', p, q, [0.976 * b.scale, lerp(0.06, 1, fire) * b.scale, b.scale])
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
