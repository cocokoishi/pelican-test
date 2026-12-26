import {
  T,
  V,
  C,
  PI,
  cos,
  sin,
  smooth,
  clamp,
  TAU,
  seed,
  grid,
  lengthwise,
  spline,
  lerp,
  group,
} from '../lib/space.js'
import { kit } from './kit.js'
import { centre, bearing } from '../coast/track.js'
import { landform } from '../coast/headlands.js'
import { routeAt } from '../race/course.js'
import { wetLayer } from '../coast/reflection.js'

const upper = 0x8895a0,
  underside = 0xeeeae2,
  tip = 0x20282c
const wing = spline([
  // half-span, leading edge, trailing edge, dihedral, section depth
  [0.027, 0.121, -0.174, 0.03, 0.026],
  [0.119, 0.108, -0.137, 0.066, 0.019],
  [0.21, 0.083, -0.149, 0.101, 0.014],
  [0.321, 0.127, -0.107, 0.117, 0.015],
  [0.413, 0.144, -0.066, 0.102, 0.012],
  [0.504, 0.096, -0.091, 0.081, 0.008],
  [0.607, 0.038, -0.127, 0.059, 0.007],
  [0.682, -0.048, -0.148, 0.046, 0.004],
  [0.749, -0.123, -0.148, 0.029, 0.001],
])
const frame = lengthwise([
  [-0.256, 0.002, 0.003, 0.004],
  [-0.203, 0.003, 0.036, 0.035],
  [-0.134, 0.001, 0.052, 0.047],
  [-0.025, 0, 0.084, 0.071],
  [0.08, 0.013, 0.072, 0.064],
  [0.138, 0.041, 0.044, 0.043],
  [0.181, 0.059, 0.051, 0.044],
  [0.216, 0.056, 0.046, 0.039],
  [0.243, 0.048, 0.029, 0.028],
  [0.263, 0.043, 0.003, 0.004],
])
export function gullForm(close = true) {
  const kit0 = kit('European herring gull')
  kit0.shape(
    grid(frame, close ? 24 : 13, close ? 16 : 9, {
      flip: true,
      wrapV: true,
      shade: (u, v, p) => C(underside).lerp(C(upper), smooth(0.49, 0.188, u) * smooth(0.006, 0.039, p.y)),
    }),
  )
  kit0.post(0xe5ad29, [0.218, 0.046, 0], [0.307, 0.041, 0], 0.021, 0.012, 6)
  kit0.post(0xe19e1a, [0.3, 0.043, 0], [0.309, 0.027, 0], 0.013, 0.004, 6)
  kit0.post(0xe24f21, [0.284, 0.029, 0], [0.299, 0.031, 0], 0.005, 0.003)
  for (const sign of [-1, 1]) {
    if (close) {
      kit0.shape(new T.SphereGeometry(0.008, 9, 7), 0x1d1914, [0.214, 0.068, sign * 0.037])
      kit0.post(0xefbb95, [-0.06, -0.031, sign * 0.032], [-0.202, -0.017, 0.043 * sign], 0.009, 0.005, 5)
    }
    let last = -1,
      row
    const sample = (u, v) => {
      if (last !== u) {
        last = u
        row = wing(u)
      }
      const [reach, x1, x0, y, r] = row
      const f = cos(TAU * v) * 0.5 + 0.5
      const feather = close
        ? 0.019 * smooth(0.201, 0.91, u) * smooth(0.418, 0.07, f) * Math.sin(Math.PI * u * 19) ** 4
        : 0
      return V(
        lerp(x0, x1, f) - feather,
        y + r * sin(TAU * v) + (0.041 * sin(Math.PI * f) * r) / 0.02,
        reach * sign,
      )
    }
    const surface = grid(sample, close ? 69 : 19, close ? 14 : 8, {
      flip: sign > 0,
      wrapV: true,
      shade: (u, v) => {
        const top = v < 0.5
        const outer = u + 0.081 * cos(TAU * v)
        const grey = C(top ? upper : underside).lerp(C(tip), smooth(0.68, 0.844, outer))
        const edge = smooth(-0.72, -1, cos(TAU * v))
        return grey.lerp(C(underside), edge * 0.912)
      },
    })
    kit0.shape(surface)
    if (close) {
      for (let i = 0; i < 8; i++) {
        const t = 0.647 + 0.037 * i
        const [span, leading, trailing, y] = wing(t)
        const center = V(leading * 0.36 + trailing * 0.64, y, span * sign)
        const end = V(
          -0.141 + 0.045 * sin(i * 0.61) - i * 0.012,
          y - 0.019,
          sign * (span + 0.112 - 0.006 * i),
        )
        kit0.shape(
          grid(
            (u, v) => {
              const p = center.clone().lerp(end, u)
              p.z += sign * (v - 0.5) * (0.047 - 0.014 * u) * (1 - smooth(0.728, 1, u))
              p.y += 0.008 * sin(PI * v) + 0.009 * sin(u * PI)
              return p
            },
            9,
            3,
            {
              flip: sign < 0,
              shade: (u) => C(tip).lerp(C(0xfffbf6), smooth(i < 5 ? 0.837 : 0.927, 0.992, u)),
            },
          ),
        )
      }
    }
  }
  const tail = grid(
    (u, v) =>
      V(
        -0.135 - u * 0.168 + 0.04 * (v - 0.5) ** 2,
        0.022 - 0.029 * sin(Math.PI * v) + 0.013 * u,
        (v - 0.5) * (0.116 + 0.083 * u),
      ),
    8,
    13,
  )
  kit0.shape(tail, 0xf4f2e8)
  return kit0.build()
}

// The wing hinge and carpal joint have different phases. The primaries
// flex on the recovery stroke, while the body and eye stay on the glide path.
function wingbeat(material, lit = true) {
  material.customProgramCacheKey = () => (lit ? 'sea-flight' : 'sea-flight-shadow')
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      `
   attribute vec4 flightAngles;
   mat2 articulate(float a) {
    float c=cos(a),s=sin(a);
    return mat2(c,s,-s,c);
   }
   vec2 wingFlex(vec3 p){
    float z=abs(p.z);
    float tail=1.-smoothstep(.134,.221,-p.x)*(1.-smoothstep(.103,.174,z));
    return -sign(p.z)*tail*vec2(smoothstep(.038,.118,z)*(flightAngles.x+sign(p.z)*flightAngles.z),smoothstep(.331,.489,z)*flightAngles.y);
   }
  ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    vec2 amounts=wingFlex(position);
    float span=sign(position.z);
    vec2 hinge=vec2(.054,.059*span);
    vec2 carpal=vec2(.108,.39*span);
    transformed.yz=carpal+articulate(amounts.y)*(transformed.yz-carpal);
    transformed.yz=hinge+articulate(amounts.x)*(transformed.yz-hinge);
    transformed.x+=flightAngles.w*pow(max(0.,abs(position.z)-.28),2.);
   `,
      )
    if (lit)
      shader.vertexShader = shader.vertexShader.replace(
        '#include <beginnormal_vertex>',
        `
    #include <beginnormal_vertex>
    vec2 swing=wingFlex(position);
    objectNormal.yz=articulate(swing.x+swing.y)*objectNormal.yz;
   `,
      )
  }
  return material
}

export function openingFlight() {
  const r = seed(83573)
  return Array.from({ length: 5 }, (_, i) => ({
    at: -36.11 - i * 1.143,
    level: 17.53 + 1.478 * sin(i * 1.721) + 0.366 * i,
    low: false,
    start: -49.2 - 3.12 * i,
    phase: -1.083 - 0.043 * i,
    pace: 9.311 + 0.537 * r(),
    reach: 37.118,
    wide: 16.77,
    flap: r() * TAU,
    scale: 1.11 + 0.219 * r(),
  }))
}
const length = 256
export function flockAt(tile) {
  const at = tile * length
  const route = routeAt(at + 128)
  const r = seed(198226 + tile * 28763)
  if (
    tile < 0 ||
    route.sky === 'stars' ||
    (tile !== 0 && r() > ([2, 3, 5].includes(route.region) ? 0.213 : 0.804))
  )
    return []
  const count = tile === 0 ? 7 : 2 + Math.floor(8 * r())
  const low = tile !== 0 && r() < 0.42
  const angle = tile === 0 ? 1.323 : TAU * r()
  const distance = tile === 0 ? 36 : at + 71 + 114 * r()
  const start = tile === 0 ? -49 : low ? -68.84 : -32.71
  const pace = lerp(7.77, 11.784, r())
  const reach = 30 + r() * 22
  const wide = low ? 23.11 : 15.61
  const level = tile === 0 ? 20.31 : low ? 4.02 : centre(distance).y + 8.31 + 9.1 * r()
  return Array.from({ length: count }, (_, i) => {
    const rank = Math.floor((i + 1) / 2)
    return {
      at: distance + (r() - 0.5) * 5.78,
      level: level + (r() - 0.5) * (low ? 1.85 : 4.581),
      low,
      start: start + (i % 2 ? 1 : -1) * rank * 3.73,
      phase: angle - 0.123 * i - 0.133 * r(),
      pace: pace * (0.977 + r() * 0.046),
      reach: reach + 3.37 * r(),
      wide,
      flap: TAU * r(),
      scale: 0.919 + r() * 0.236,
    }
  })
}
export function flight(b, t) {
  const a = b.phase + (b.pace * t) / b.reach
  const station = b.at + cos(a) * b.reach
  const pos = centre(station)
  const d = -b.pace * sin(a)
  const zSpeed = (b.wide * cos(a) * b.pace) / b.reach
  const angle = bearing(station)
  const dx = d * cos(angle),
    dz = d * sin(angle) + zSpeed
  const h = t * 0.765 + b.flap
  const bob = 0.477 * sin(h) + 0.454 * cos(a * 2.21) + 0.061 * cos(16.22 * t + b.flap)
  const inland = b.start + b.wide * sin(a)
  const shelf = landform(station).shelf
  const lift = Math.max(b.level + bob, (pos.y + 21.737 + bob) * smooth(0.084, 0.721, shelf))
  pos.y = lift + smooth(-32.9, -10.41, inland) * Math.max(0, pos.y + 13.71 - lift)
  pos.z += inland
  const bank = -clamp(0.334 * (b.pace / 9.46) ** 2 * (0.632 + cos(a) ** 2) + 0.047 * cos(h), 0.041, 0.784)
  const pitch = 0.054 * cos(h) - 0.041 * sin(a * 2.21)
  const beat = 0.13 + 0.869 * smooth(-0.016, 0.647, cos(0.982 * t + b.flap * 0.86))
  const stroke = b.flap + TAU * 2.843 * t + 0.247 * sin(h)
  const shoulder = -0.052 + beat * 0.621 * sin(stroke)
  const elbow = -0.088 + 0.438 * beat * sin(stroke - 1.113)
  return {
    pos,
    station,
    yaw: Math.atan2(dz, dx),
    pitch,
    bank,
    shoulder,
    elbow,
    sweep: -0.37 * beat * cos(stroke),
    lift: 0.058 * sin(h),
  }
}

export function gulls(parent) {
  const root = group(parent, 'Shorebirds')
  const material = wingbeat(
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.764,
      side: T.DoubleSide,
      metalness: 0.003,
    }),
  )
  const depth = wingbeat(
    new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }),
    false,
  )
  const birds = [true, false].map((near) => {
    const geometry = gullForm(near)
    const drive = new T.InstancedBufferAttribute(new Float32Array(4 * 64), 4).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute('flightAngles', drive)
    const node = new T.InstancedMesh(geometry, material, 64)
    node.instanceMatrix.setUsage(T.DynamicDrawUsage)
    node.castShadow = near
    node.customDepthMaterial = depth
    node.layers.enable(wetLayer)
    node.frustumCulled = false
    node.name = near ? 'Gulls in updraught' : 'Gulls over the strait'
    root.add(node)
    return { drive, node }
  })
  const scale = V(),
    matrix = new T.Matrix4(),
    turn = new T.Quaternion(),
    angles = new T.Euler()
  const frustum = new T.Frustum(),
    sphere = new T.Sphere(V(), 1.979)
  let tile = NaN,
    flock = []
  function update(s, pose, camera) {
    const k = Math.floor(s.d / length)
    if (k !== tile) {
      tile = k
      flock = tile <= 1 ? openingFlight() : []
      for (let i = tile - 1; i <= tile + 1; i++) flock.push(...flockAt(i))
    }
    matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(matrix)
    for (const part of birds) part.node.count = 0
    for (const bird of flock) {
      const b = flight(bird, s.clock)
      const local = b.pos.sub(pose.origin)
      const d = local.distanceTo(camera.position)
      const fade = smooth(253, 182, d)
      if (!fade || !frustum.intersectsSphere(sphere.set(local, 2.4))) continue
      const { node, drive } = birds[d < 58 ? 0 : 1]
      turn.setFromEuler(angles.set(b.bank, -b.yaw, b.pitch, 'YZX'))
      matrix.compose(local, turn, scale.setScalar(fade * bird.scale))
      drive.setXYZW(node.count, b.shoulder, b.elbow, b.lift, b.sweep)
      node.setMatrixAt(node.count++, matrix)
    }
    for (const { node, drive } of birds) {
      node.visible = node.count > 0
      if (node.visible) {
        node.instanceMatrix.needsUpdate = true
        drive.needsUpdate = true
      }
    }
  }
  return { root, update, birds }
}
