import { T, V, C, cos, sin, clamp, TAU, smooth, grid, spline, lengthwise } from '../lib/space.js'
import { kit } from './kit.js'
import { mottled } from '../lib/grain.js'

// The narrow caudal peduncle, long melon and separate rostrum are lofted
// along X. The mouth seam terminates below the dark patch around the eye.
const stations = [
  [-1.369, -0.057, 0.013, 0.031],
  [-1.313, -0.049, 0.046, 0.043],
  [-1.193, -0.046, 0.081, 0.055],
  [-1.014, -0.016, 0.097, 0.063],
  [-0.841, 0.007, 0.132, 0.091],
  [-0.644, 0.019, 0.159, 0.127],
  [-0.372, 0.031, 0.211, 0.17],
  [-0.191, 0.034, 0.243, 0.198],
  [0.015, 0.021, 0.272, 0.226],
  [0.317, 0.018, 0.284, 0.242],
  [0.591, 0.011, 0.281, 0.239],
  [0.829, 0.018, 0.252, 0.209],
  [0.971, 0.011, 0.223, 0.169],
  [1.077, 0.018, 0.174, 0.123],
  [1.118, 0.015, 0.131, 0.093],
  [1.121, 0.001, 0.081, 0.066],
  [1.116, -0.039, 0.037, 0.034],
  [1.116, -0.065, 0.002, 0.014],
]
const beak = [
  [0.914, -0.097, 0.084, 0.121],
  [1.013, -0.092, 0.082, 0.117],
  [1.121, -0.088, 0.068, 0.096],
  [1.234, -0.079, 0.056, 0.074],
  [1.334, -0.071, 0.049, 0.056],
  [1.413, -0.066, 0.038, 0.037],
  [1.435, -0.065, 0.023, 0.026],
  [1.438, -0.065, 0.001, 0.002],
]
function flank(u, v, p) {
  const edge = -0.036 + 0.113 * sin(p.x * 2.19 - 1.21) + 0.025 * cos(9.112 * p.x)
  const eye = Math.exp(-(((p.x - 0.87) / 0.234) ** 2) - ((p.y - 0.019) / 0.047) ** 2)
  const saddle = 0.033 + 0.046 * sin(4.813 * p.x + 0.167)
  const dark = smooth(saddle - 0.031, saddle + 0.098, p.y)
  const mask = smooth(0.107, 0.934, p.x)
  const line = 0.011 * sin(9.311 * p.x) + 0.063 * cos(2.241 * p.x)
  const lateral = smooth(-0.029, 0.007, p.y - line) * (1 - smooth(0.011, 0.041, p.y - line))
  const belly = smooth(edge + 0.036, edge - 0.061, p.y) + 0.21 * mask
  const gray = C(0x7996a3).lerp(C(0x253e4d), dark)
  gray.lerp(C(0x202e3b), 0.423 * lateral + 0.36 * mask)
  gray.lerp(C(0xd8dedb), clamp(belly * 0.821))
  gray.lerp(C(0x152a37), eye * 0.929)
  return gray
}
const fins = {
  spine: [
    [0.178, 0.156, -0.653, 0.078],
    [0.24, 0.046, -0.551, 0.059],
    [0.307, -0.061, -0.386, 0.046],
    [0.414, -0.217, -0.369, 0.031],
    [0.535, -0.353, -0.447, 0.019],
    [0.596, -0.466, -0.512, 0.011],
    [0.609, -0.52, -0.527, 0.002],
  ],
  fluke: [
    [0, -1.104, -1.394, 0.04, -0.043],
    [0.054, -1.118, -1.483, 0.036, -0.036],
    [0.138, -1.176, -1.534, 0.032, -0.027],
    [0.228, -1.283, -1.547, 0.022, -0.033],
    [0.315, -1.434, -1.58, 0.016, -0.058],
    [0.386, -1.575, -1.638, 0.007, -0.087],
    [0.408, -1.655, -1.663, 0.002, -0.097],
  ],
  wing: [
    [0.147, 0.674, 0.279, 0.057, -0.133],
    [0.221, 0.542, 0.267, 0.048, -0.184],
    [0.299, 0.411, 0.249, 0.031, -0.228],
    [0.379, 0.274, 0.175, 0.019, -0.278],
    [0.439, 0.123, 0.069, 0.011, -0.326],
    [0.456, 0.057, 0.039, 0.003, -0.357],
  ],
}
function fin(kind, side) {
  const f = spline(fins[kind])
  const spine = kind === 'spine'
  return grid(
    (u, v) => {
      const [span, leading, trailing, thick, height] = f(u)
      const a = v * TAU
      const chord = 0.5 * (leading - trailing)
      const x = 0.5 * (leading + trailing) + chord * cos(a)
      const w = thick * sin(a) * (0.841 + 0.203 * cos(a))
      return spine ? V(x, span, w) : V(x, height + w + 0.029 * chord * cos(a), span * side)
    },
    28,
    20,
    {
      flip: !spine && side > 0,
      wrapV: true,
      shade: (u, v) => {
        const pale = spine ? 0.081 : 0.51 * smooth(0.1, -0.71, sin(v * TAU))
        return C(0x28404e).lerp(C(0xc6dbd7), pale + 0.231 * (1 - u))
      },
    },
  )
}
function trimmings(model) {
  const rim = 0x192633,
    iris = 0x050e13
  const tip = spline(beak)
  const curve = spline(stations)
  for (const side of [-1, 1]) {
    const jaw = []
    for (let i = 0; i < 19; i++) {
      const u = 0.117 + i * 0.0467
      const [x, y, , z] = tip(u)
      jaw.push(V(x, y + 0.006, side * z))
    }
    model.wire(0x1f2931, jaw, 0.0054, 25, 5)
    const [x, y, , z] = curve(0.664)
    model.ball(rim, x, y - 0.013, side * (z - 0.004), 0.042, 0.022, 0.009)
    model.ball(iris, x + 0.007, y - 0.013, side * (z + 0.001), 0.015, 0.015, 0.011)
    model.ball(0xb8f9fa, x + 0.011, y - 0.009, side * (z + 0.012), 0.0032, 0.0034, 0.0017)
  }
  model.ball(0x19303d, 0.766, 0.278, 0, 0.046, 0.011, 0.062)
  model.ball(0x09111c, 0.761, 0.285, 0, 0.036, 0.0064, 0.042)
}
export function flexTail(p, strength) {
  // Integral of a continuously increasing curvature from ribcage to
  // flukes. The transverse axes rotate with it, preserving body volume.
  const d = clamp((0.731 - p.x) / 2.4)
  const angle = 0.831 * strength * d * d
  const span = 2.4 * d
  const h = p.y
  const loss = span * angle * angle * (0.1 - (angle * angle) / 216)
  const bow = span * angle * (1 / 3 - (angle * angle) / 42)
  return V(p.x + loss - h * sin(angle), h * cos(angle) - bow, p.z)
}
export function dolphinMesh() {
  const animal = kit('Bottlenose dolphin')
  animal.shape(grid(lengthwise(stations), 90, 41, { flip: true, wrapV: true, shade: flank }))
  const rostrum = (u, v) => C(0x405260).lerp(C(0xc7cbca), smooth(0.05, -0.12, cos(v * TAU)))
  animal.shape(grid(lengthwise(beak), 35, 27, { wrapV: true, flip: true, shade: rostrum }))
  animal.shape(fin('spine', 1))
  for (const side of [-1, 1]) {
    animal.shape(fin('fluke', side))
    animal.shape(fin('wing', side))
  }
  trimmings(animal)
  const g = animal.build()
  const start = g.attributes.position
  g.morphAttributes.position = []
  g.morphAttributes.normal = []
  for (const strength of [-1, 1]) {
    const form = new T.BufferGeometry()
    form.setIndex(g.index)
    const point = start.clone()
    const v = V()
    for (let i = 0; i < point.count; i++) {
      const q = flexTail(v.fromBufferAttribute(start, i), strength)
      point.setXYZ(i, ...q)
    }
    form.setAttribute('position', point)
    form.computeVertexNormals()
    g.morphAttributes.position.push(point)
    g.morphAttributes.normal.push(form.attributes.normal)
  }
  g.computeBoundingBox()
  g.computeBoundingSphere()
  return g
}
export function dolphinSkin() {
  const m = new T.MeshPhysicalMaterial({
    name: 'Wet dolphin skin',
    roughness: 0.298,
    metalness: 0.042,
    vertexColors: true,
    clearcoat: 0.886,
    clearcoatRoughness: 0.081,
    side: T.DoubleSide,
  })
  return mottled(
    m,
    'flank-dapple',
    `
    float wetDapple=.86+.196*cloud.x+.143*cell.g;
    float scar=smoothstep(.759,.91,cloud.x*cell.z+.099*pore.x);
    diffuseColor.rgb=diffuseColor.rgb*wetDapple+.112*scar;
 `,
  )
}
