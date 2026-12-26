// A deck-stepped sloop, 10.8 m on the water. Body sections run from the
// transom to the stem. The mainsail and jib are two separately cut surfaces.
import { T, V, C, PI, cos, sin, spline, smooth, grid, lerp } from '../lib/space.js'
import { imageMap } from '../lib/stock.js'
import { kit } from './kit.js'
const chine = spline([
  [-5, 1.288, 0.87, -0.49],
  [-4.296, 1.504, 0.858, -0.624],
  [-3.36, 1.621, 0.865, -0.717],
  [-2.291, 1.68, 0.892, -0.784],
  [-1.228, 1.692, 0.913, -0.831],
  [0.037, 1.618, 0.937, -0.805],
  [1.074, 1.509, 0.984, -0.72],
  [2.291, 1.291, 1.037, -0.64],
  [3.527, 0.996, 1.108, -0.57],
  [4.749, 0.579, 1.231, -0.45],
  [5.54, 0.211, 1.343, -0.306],
  [5.886, 0.012, 1.418, -0.062],
])
function sheer(u, v, side) {
  const [x, r, h, k] = chine(u)
  const f = cos((1 - v) * PI * 0.5) ** 0.59
  return V(
    x - 0.484 * (1 - v) * (smooth(0.741, 1, u) - 0.161 * smooth(0.316, 0, u)),
    lerp(k, h, v),
    side * r * f,
  )
}
const ivory = 0xf4efd9,
  bronze = 0xa06938,
  chrome = 0xb9c4c1,
  dark = 0x19222c,
  hemp = 0xd7c69d,
  blue = 0x204151
export function hull(detail = true) {
  const h = kit('Cedar deck and enamel hull')
  const n = detail ? 34 : 18
  for (const side of [-1, 1]) {
    h.shape(
      grid((u, v) => sheer(u, v, side), n, detail ? 14 : 8, {
        flip: side < 0,
        shade: (u, v, p) => C(p.y < 0.012 ? 0x803929 : ivory).multiplyScalar(0.68 + 0.238 * v + 0.193 * u),
      }),
    )
    for (const [level, size, color] of [
      [0.927, 0.034, blue],
      [0.992, 0.021, bronze],
      [0.563, 0.027, dark],
    ]) {
      h.shape(
        grid((u, v) => sheer(u, level + (v - 0.5) * size, side).add(V(0, 0, 0.0087 * side)), n, 1, {
          flip: side < 0,
        }),
        color,
      )
    }
    const stations = Array.from({ length: 9 }, (_, i) => sheer(i / 8, 0.999, side))
    for (const o of stations) {
      h.post(chrome, o, o.clone().add(V(0, 0.59, 0)), 0.0186)
    }
    const rails = stations.map((p) => p.clone().add(V(0, 0.59, 0)))
    h.wire(chrome, rails, 0.0152, 19)
    if (detail)
      h.wire(
        chrome,
        stations.map((o) => o.clone().add(V(0, 0.29, 0))),
        0.0097,
        19,
      )
    h.post(chrome, [0.35, 1.019, side * 1.41], [0.276, 12.44, 0], 0.017)
    h.post(dark, [-4.662, 1.153, side * 0.219], [0.175, 15.342, 0], 0.0128)
    h.post(hemp, [0.33, 1.026, side * 1.325], [0.26, 8.21, 0], 0.0142)
    h.box(blue, -0.074, 1.379, side * 1.087, 3.584, 0.316, 0.079, [0, 0.067 * side, 0])
    for (let i = 0; i < 5; i++) {
      const x = -1.763 + i * 0.794
      h.box(ivory, x, 1.395, (1.097 - 0.069 * x) * side, 0.126, 0.328, 0.097, [0, -0.042 * side, -0.143])
      if (detail)
        h.ball(0x22313c, x, 0.642, 0.993 * sheer(0.293 + 0.069 * i, 0.802, side).z, 0.19, 0.091, 0.047)
    }
    h.box(chrome, -0.412, 1.68, 0.819 * side, 4.078, 0.054, 0.041)
    for (let j = -2; j < 3; j++)
      h.post(chrome, [j * 0.824 - 0.42, 1.578, 0.819 * side], [j * 0.824 - 0.42, 1.68, 0.819 * side], 0.022)
    if (detail) {
      h.post(blue, [-2.884, 0.971, side * 1.164], [-2.884, 1.204, side * 1.164], 0.11, 0.084, 10)
      h.post(chrome, [-2.884, 1.196, side * 1.164], [-2.884, 1.24, side * 1.164], 0.112)
      for (let j = 0; j < 3; j++) {
        const x = -2.39 + j * 1.013
        h.post(hemp, [x, 1.427, side * 1.68], [x - 0.106, 1.113, side * 1.776], 0.018)
        h.ball(j === 1 ? 0x283e53 : ivory, x - 0.106, 0.862, side * 1.752, 0.121, 0.388, 0.111, [
          0.17 * side,
          0,
          -0.065,
        ])
      }
    }
  }
  h.shape(
    grid(
      (u, v) => {
        const [x, r, y] = chine(u)
        return V(x, y + 0.047 * sin(PI * v), r * (1 - 2 * v))
      },
      n,
      5,
    ),
    0xd7be91,
  )
  h.shape(
    grid((u, v) => sheer(0, v, 1).multiply(V(1, 1, 2 * u - 1)), 4, 8),
    ivory,
  )
  h.box(ivory, -0.241, 1.162, 0, 4.633, 0.456, 2.214)
  h.box(ivory, -0.156, 1.565, 0, 4.651, 0.147, 2.173)
  h.box(blue, 1.962, 1.383, 0, 0.161, 0.31, 2.09, [0, 0, 0.303])
  h.box(blue, -2.516, 1.356, 0, 0.14, 0.49, 0.918)
  h.box(0xe7d7b2, -3.694, 1.062, 0, 2.685, 0.403, 1.742)
  h.box(bronze, -3.695, 1.275, 0, 2.161, 0.037, 1.128)
  h.post(ivory, [-4.241, 1.01, 0], [-4.241, 1.661, 0], 0.102, 0.067)
  if (detail)
    h.shape(new T.TorusGeometry(0.336, 0.027, 6, 24), bronze, [-4.199, 1.598, 0], [1, 1, 1], [0, 1.57, 0])
  h.post(chrome, [0.362, 1.599, 0], [0.164, 15.731, 0], 0.127, 0.067, 12)
  h.post(ivory, [0.255, 2.521, 0], [-4.744, 2.671, -0.953], 0.095, 0.071)
  h.post(chrome, [5.794, 1.361, 0], [0.234, 14.431, 0], 0.0314)
  for (const [y, z] of [
    [6.39, 1.119],
    [10.337, 0.812],
  ]) {
    h.post(chrome, [0.285, y, -z], [0.285, y, z], 0.033)
    for (const dir of [-1, 1]) h.post(chrome, [0.285, y, z * dir], [0.241, y + 4.28, 0], 0.014)
  }
  h.post(dark, [0.183, 15.687, 0], [0.163, 16.221, 0], 0.031)
  h.ball(0xffd97a, 0.169, 15.851, 0, 0.046, 0.086, 0.046)
  return h.build()
}
function flown(jib, u, v, reach = 0) {
  const sheet = sin(u * PI)
  const height = sin(v * PI)
  const fold = 0.012 * sin(47 * v - 7.57 * u) * (0.506 + 0.494 * u)
  if (jib) {
    const a = 5.717 - 5.381 * v
    const b = -0.306 + 0.593 * v
    return V(
      lerp(a, b, u) - 0.41 * sheet * height,
      lerp(1.592 + 0.746 * u, 14.173, v) - 0.237 * sheet * (1 - v),
      (1 - v) * (-0.774 * u - 0.817 * sheet) + 0.114 * height + fold + reach,
    )
  }
  const start = 0.187 - 0.11 * v
  const trailing = -4.713 + 4.074 * v - 0.47 * height
  const x = lerp(start, trailing, u)
  return V(
    x,
    lerp(2.643 + 0.127 * u, 15.374, v) - 0.116 * sheet * (1 - v),
    (-0.957 * u - 0.633 * sheet) * (1 - v) - 0.25 * u * height + 0.08 * height * sheet + fold + reach,
  )
}
export function sails(detail = true) {
  const cloth = kit('Cut Dacron and reinforced battens')
  for (const jib of [true, false]) {
    const u = detail ? 20 : 11,
      v = detail ? 39 : 21
    cloth.shape(
      grid((x, y) => flown(jib, x, y), u, v, {
        shade: (x, y) =>
          C(jib ? 0xf2ede1 : 0xfffef2).multiplyScalar(0.775 + 0.346 * sin(PI * x) + 0.079 * cos(41.8 * y)),
      }),
    )
    const count = jib ? 7 : 9
    if (detail) {
      for (let i = 1; i < count; i++) {
        const y = i / count
        const row = Array.from({ length: 9 }, (_, j) => flown(jib, j / 8, y))
        cloth.wire(0xbac2bf, row, 0.014, 14, 4)
      }
    }
    for (const x of [0, 1]) {
      const edge = Array.from({ length: 17 }, (_, j) => flown(jib, x, j / 16))
      cloth.wire(0xd0c3ac, edge, 0.031, 17, 5)
    }
  }
  return cloth.build()
}
export function flashes() {
  const style = kit('Team stripes and pennant')
  for (const jib of [false, true]) {
    const bands = jib
      ? [
          [0.181, 0.199],
          [0.202, 0.276],
        ]
      : [
          [0.737, 0.765],
          [0.774, 0.808],
          [0.826, 0.942],
        ]
    for (const [bottom, top] of bands) {
      for (const sign of [1, -1])
        style.shape(
          grid((u, v) => flown(jib, u, lerp(bottom, top, v), sign * 0.036), 13, 5),
          0xffffff,
        )
    }
  }
  style.shape(
    grid(
      (u, v) => V(0.191 - 1.739 * u, 15.99 + 0.262 * (v - 0.5) * (1 - 0.831 * u), 0.181 * u * sin(6 * u)),
      13,
      3,
    ),
  )
  return style.build()
}
export function sailcloth(time, tinted = false) {
  const m = new T.MeshStandardMaterial({
    name: tinted ? 'Signal dyes' : 'Racing Dacron',
    color: 0xffffff,
    side: T.DoubleSide,
    vertexColors: !tinted,
    roughness: 0.763,
    metalness: 0.007,
    normalMap: imageMap('ride/linen-normal.jpg', [4, 8]),
    normalScale: new T.Vector2(0.314, 0.316),
  })
  m.customProgramCacheKey = () => 'sloop-camber'
  m.onBeforeCompile = (shader) => {
    shader.uniforms.tideTime = time
    shader.vertexShader =
      'uniform float tideTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    float leech=smoothstep(.1,4.3,abs(position.x));
    float flag=smoothstep(15.48,15.73,position.y);
    float beat=4.768*tideTime+1.07*position.y+.83*position.x;
    transformed.z+=leech*(.073*sin(beat)+.029*sin(11.711*tideTime+.57*position.y));
    transformed.z+=flag*abs(position.x)*.118*sin(10.3*tideTime+5.3*position.x);
  `,
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    float scatter=clamp(.35+.65*abs(dot(normal,normalize(vViewPosition))),.0,1.);
    outgoingLight+=.437*scatter*diffuseColor.rgb*reflectedLight.indirectDiffuse;
    #include <opaque_fragment>
  `,
    )
  }
  return m
}
