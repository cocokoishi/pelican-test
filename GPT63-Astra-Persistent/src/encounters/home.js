import { T, group, rod, egg, box, ring, loft, mesh } from '../shape.js'
import { round, batch, cone } from '../scenery.js'
import { model } from '../pilots.js'
import { navy, cream, coral, honey, tau, pass, phase, particles, beat, sea } from './props.js'
import { ease, blend } from '../flight/course.js'
const gold = 0xffdf69
const glowVertex = `varying vec2 coords;void main(){
 vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
 coords=uv*2.-1.;
 center.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));
 gl_Position=projectionMatrix*center;
}`
function halo(g, color, x, y, z, size) {
  const m = mesh(
    g,
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: { tint: { value: new T.Color(color) } },
      vertexShader: glowVertex,
      fragmentShader: `uniform vec3 tint;varying vec2 coords;
   void main(){float k=max(0.,1.-length(coords));gl_FragColor=vec4(tint,.57*k*k);}`,
    }),
    x,
    y,
    z,
  )
  m.castShadow = m.receiveShadow = false
  m.scale.setScalar(size)
  return m
}
function star(p, x, y, z, h, c = gold) {
  const shape = new T.Shape()
  for (let i = 0; i < 11; i++) {
    const a = i * tau * 0.1,
      r = h * (i % 2 ? 0.48 : 1)
    if (i === 0) shape.moveTo(0, h)
    else shape.lineTo(r * Math.sin(a), r * Math.cos(a))
  }
  shape.closePath()
  return mesh(
    p,
    new T.ExtrudeGeometry(shape, {
      depth: 0.27 * h,
      bevelSize: 0.064 * h,
      bevelThickness: 0.067 * h,
      bevelSegments: 1,
    }),
    c,
    x,
    y,
    z,
  )
}
export function moon(root) {
  const orbit = group(root)
  const arc = new T.Shape()
  // Two intersecting circles form an extruded crescent with softly bevelled edges.
  const R = 2.657,
    r = 2.413,
    dx = 1.284,
    tx = (R * R - r * r + dx * dx) / (2 * dx)
  const a = Math.acos(tx / R),
    b = Math.acos((tx - dx) / r)
  arc.absarc(0, 0, R, a, tau - a, false)
  arc.absarc(dx, 0, r, tau - b, b, true)
  arc.closePath()
  const lunar = mesh(
    orbit,
    new T.ExtrudeGeometry(arc, {
      depth: 0.366,
      bevelSegments: 4,
      bevelThickness: 0.082,
      bevelSize: 0.092,
      curveSegments: 60,
    }),
    new T.MeshStandardMaterial({ color: gold, emissive: 0xff9424, emissiveIntensity: 1.184 }),
  )
  lunar.rotation.z = 0.318
  halo(orbit, 0xffad24, -0.659, 0, -0.838, 10.41)
  const chains = group(orbit)
  for (let i = 0; i < 5; i++) {
    const a = 3.663 + i * 0.341
    const x = Math.cos(a) * 2.476,
      y = Math.sin(a) * 2.476,
      len = 0.336 + 0.631 * phase(i * 0.691)
    rod(chains, gold, [x, y, 0.468], [x, y - len, 0.468], 0.016)
    star(chains, x, y - len, 0.468, 0.176 + 0.096 * phase(i * 0.478))
  }
  for (let j = 0; j < 10; j++) {
    const a = j * 2.4,
      r = 3.793 + phase(j * 0.713) * 1.433
    star(
      chains,
      r * Math.cos(a),
      r * Math.sin(a),
      -0.559,
      0.083 + 0.147 * phase(j * 0.319),
      j % 2 === 0 ? gold : cream,
    )
  }
  batch(chains, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  const swing = group(orbit, 0.557, 2.665, 0.187)
  const chair = group(swing)
  for (let side of [-1, 1]) {
    rod(chair, honey, [0, 0, 0], [1.041 * side, -3.201, 0.2], 0.035)
    round(chair, coral, 1.035 * side, -3.217, 0.2, 0.179, 0.171, 0.169)
  }
  box(chair, 0xd46036, 0, -3.266, 0.184, 2.528, 0.159, 0.726)
  for (let i = 0; i < 5; i++) round(chair, gold, (i - 2) * 0.526, -3.283, 0.555, 0.074, 0.074, 0.04)
  batch(chair)
  const rabbit = model(swing, 7, false)
  rabbit.position.set(0, -3.119, 0.228)
  rabbit.rotation.y = -1.023
  rabbit.scale.setScalar(1.651)
  const specks = particles(
    root,
    103,
    [cream, gold, 0x77eafa],
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial(),
  )
  return (t, act) => {
    const x = pass(t, 33) - 8.65 + 0.938 * Math.sin(0.412 * t)
    orbit.position.set(x, 3.092 + 0.338 * Math.cos(0.635 * t), -9.052)
    orbit.rotation.set(0.044, 0.419 + 0.141 * Math.sin(t * 0.51), 0.062 * Math.cos(0.677 * t))
    swing.rotation.x = 0.622 * Math.cos(1.679 * t + act)
    swing.rotation.z = 0.091 * Math.sin(1.679 * t + act)
    for (let j = 0; j < 103; j++) {
      const a = t * 0.374 + 2.4 * j,
        r = 3.465 + phase(j * 0.472) * 5.68
      const h = 0.067 * (0.64 + 0.363 * Math.cos(t * 3.441 + j))
      specks.put(
        j,
        x + r * Math.cos(a),
        3.179 + r * Math.sin(a),
        -9 + 3.419 * Math.sin(1.761 * j),
        h,
        h * 1.963,
        h,
      )
    }
    specks.done()
  }
}
function lamp(root, type) {
  const bulb = group(root)
  const shade = [0xff6a19, 0xec2216, 0xffab20][type]
  const silk = new T.MeshBasicMaterial({ color: shade })
  egg(bulb, silk, 0, 0, 0, 0.542, 0.714, 0.537)
  const ribs = group(bulb)
  for (let i = 0; i < 8; i++) {
    const p = group(ribs)
    p.rotation.y = (tau * i) / 8
    const a = ring(p, 0xbd2315, 0, 0, 0, 0.542, 0.012)
    a.scale.y = 1.316
  }
  for (const s of [-1, 1]) {
    cone(ribs, navy, 0, 0.654 * s, 0, 0.286, 0.286, 0.166, 14)
    cone(ribs, honey, 0, 0.628 * s, 0, 0.307, 0.307, 0.061, 12)
  }
  rod(ribs, honey, [0, -0.811, 0], [0, -0.641, 0], 0.019)
  round(ribs, gold, 0, -0.805, 0, 0.084, 0.076, 0.073)
  cone(ribs, coral, 0, -0.912, 0, 0.062, 0.098, 0.226, 8)
  batch(ribs)
  halo(bulb, 0xff5d1c, 0, 0, 0, 3.134)
  halo(bulb, 0xffdb62, 0, 0, 0.468, 1.546)
  return bulb
}
export function lanterns(root) {
  const models = Array.from({ length: 3 }, (_, i) => lamp(root, i))
  const lights = Array.from({ length: 26 }, (_, i) => {
    if (i < 3) return models[i]
    const copy = models[i % 3].clone()
    root.add(copy)
    return copy
  })
  const boats = Array.from({ length: 5 }, (_, i) => {
    const g = group(root),
      vessel = group(g)
    loft(vessel, 0x943821, [
      [-2.147, 0.493, 0, 0.01, 0.022],
      [-1.571, 0.214, 0, 0.236, 0.529],
      [0, 0.088, 0, 0.419, 0.756],
      [1.457, 0.223, 0, 0.247, 0.55],
      [2.118, 0.588, 0, 0.011, 0.012],
    ])
    rod(vessel, honey, [-1.446, 0.38, 0], [-1.446, 2.287, 0], 0.039)
    rod(vessel, honey, [1.446, 0.38, 0], [1.446, 2.287, 0], 0.039)
    rod(vessel, coral, [-1.448, 2.287, 0], [1.448, 2.287, 0], 0.042)
    box(vessel, gold, 0, 0.251, 0.722, 2.048, 0.074, 0.068)
    batch(vessel)
    const pal = model(g, (i * 2 + 7) % 8, false)
    pal.position.set(0.233, 0.531, 0.474)
    pal.scale.setScalar(1.178)
    pal.rotation.y = -0.989
    for (let j = 0; j < 3; j++) {
      const l = models[j].clone()
      l.scale.setScalar(0.47)
      l.position.set((j - 1) * 1.207, 1.941, 0.099)
      g.add(l)
    }
    return g
  })
  const sky = particles(
    root,
    221,
    [0xff9438, 0xffdb76, 0xff5d39, 0xffe99d],
    new T.SphereGeometry(1, 7, 4),
    new T.MeshBasicMaterial(),
  )
  const glints = particles(
    root,
    215,
    [0xffab19, 0xffa341, 0xff5317],
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.681,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  return (t, act) => {
    const enter = beat(t, 0, 34, 4)
    boats.forEach((g, i) => {
      const x =
        pass(t, 44) - 8.227 + (i === 0 ? 0.88 * Math.sin(t * 0.58) : i * 6.319 - 14.651 + 0.977 * (t - 17))
      const z = -7.631 - 3.341 * i + 0.627 * Math.sin(t * 0.571)
      g.position.set(x, sea + 0.206 + 0.091 * Math.sin(1.428 * t + i), z)
      g.rotation.set(0.061 * Math.sin(t + i), -0.13, 0.063 * Math.cos(1.45 * t + i))
      g.scale.setScalar(i === 0 ? 1.316 : 1)
      for (let j = 0; j < 43; j++) {
        const u = phase(t * 0.491 + j * 0.63321)
        const w = enter * 0.596 * Math.sin(Math.PI * u)
        glints.put(
          i * 43 + j,
          x + 1.216 * Math.sin(1.627 * j) + 0.133 * Math.cos(t * 2.114 + j),
          sea + 0.041,
          z + 0.486 + u * 4.353,
          w,
          0.009,
          0.039 * enter,
        )
      }
    })
    glints.done()
    lights.forEach((g, j) => {
      const f = phase(t * (0.068 + 0.016 * act) + j * 0.64968)
      const s = 0.43 + 0.536 * phase(j * 0.755)
      g.position.set(
        10.58 - 31.197 * phase(0.618034 * j + 0.164) - 3.931 * f + 0.834 * Math.sin(1.344 * t + j),
        -0.137 + f * 9.637,
        -7.7 - 8.821 * phase(j * 0.661),
      )
      g.rotation.z = 0.118 * Math.cos(t * 0.967 + j)
      g.scale.setScalar(enter * s * beat(f, 0, 1, 0.166))
    })
    for (let j = 0; j < 221; j++) {
      const f = phase(t * 0.053 + phase(Math.sin(j * 35.558) * 6109.419))
      const size = (0.058 + 0.144 * phase(0.863 * j)) * enter * beat(f, 0, 1, 0.106)
      sky.put(
        j,
        16.55 - 48.711 * phase(Math.sin(j * 41.117 + 2.41) * 9326.41) - 7.118 * f,
        sea + 0.176 + 15.82 * f,
        -17.71 - 18.34 * phase(j * 0.637),
        size,
        size * 1.442,
        size,
      )
    }
    sky.done()
  }
}
// Sample a continuous set of luminous points around each wheel, frame
// tube and handlebar. In the last act the lights draw a letter and a heart.
function drawing(i, shape) {
  const line = (a, b, k) => [blend(a[0], b[0], k), blend(a[1], b[1], k)]
  const path = (segments, k) => {
    const v = k * (segments.length - 1),
      j = Math.floor(v)
    return line(segments[j], segments[j + 1], v - j)
  }
  if (shape === 0) {
    if (i < 168) {
      const a = (i * tau) / 84
      return [(i < 84 ? -2.04 : 2.04) + 1.363 * Math.cos(a), -0.673 + 1.363 * Math.sin(a)]
    }
    return path(
      [
        [-2.04, -0.673],
        [-0.881, 1.068],
        [-0.404, -0.673],
        [-2.04, -0.673],
        [-0.404, -0.673],
        [1.361, 0.951],
        [-0.881, 1.068],
        [-1.182, 1.674],
        [-1.681, 1.674],
        [-0.788, 1.674],
        [-1.114, 1.674],
        [-0.881, 1.068],
        [1.361, 0.951],
        [2.04, -0.673],
        [1.157, 1.619],
        [1.945, 1.793],
      ],
      (i - 168) / 202,
    )
  }
  const a = (i * tau) / 370
  if (shape === 1)
    return [
      3.08 * Math.sin(a) ** 3,
      0.18 + 0.164 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)),
    ]
  return path(
    [
      [-3.03, 1.928],
      [3.03, 1.928],
      [3.03, -1.928],
      [-3.03, -1.928],
      [-3.03, 1.928],
      [0, -0.226],
      [3.03, 1.928],
      [0, -0.226],
      [-3.03, 1.928],
    ],
    i / 370,
  )
}
export function reunion(root) {
  const friends = Array.from({ length: 8 }, (_, j) => {
    const g = model(root, j)
    g.rotation.y = -0.72
    return g
  })
  const colors = [0xffca28, 0xffe97e, 0xfffab7, 0xffdb79, 0xff9141]
  const lights = particles(root, 370, colors, new T.SphereGeometry(1, 6, 4), new T.MeshBasicMaterial())
  const sparkles = particles(
    root,
    472,
    [0xfdc474, 0xffeee0, 0xe77686, 0x59faff],
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
  )
  const shapes = [0, 1, 2].map((k) => Array.from({ length: 370 }, (_, i) => drawing(i, k)))
  return (t, act) => {
    const reveal = beat(t, 0.416, 33, 4)
    const frame = ease(9.515, 12.14, t) + ease(18.44, 21.158, t)
    const from = Math.min(1, Math.floor(frame)),
      k = frame - from
    for (let i = 0; i < 370; i++) {
      const a = shapes[from][i],
        b = shapes[from + 1][i]
      const x = blend(a[0], b[0], k),
        y = blend(a[1], b[1], k)
      const r = 0.064 + 0.019 * Math.sin(t * 2.49 + i * 2.41)
      const d = 1 - reveal
      lights.put(
        i,
        -10.628 + 1.18 * x + d * 18 * Math.cos(i * 2.43),
        3.413 + y + d * 11 * Math.sin(i * 7.61),
        -13.738 - 0.312 * x + 0.331 * Math.sin(3.31 * i) * Math.sin(k * Math.PI),
        r * reveal,
      )
    }
    lights.done()
    for (let i = 0; i < 472; i++) {
      const n = Math.floor(i / 118),
        a = 2.4 * i
      const f = phase(t * 0.278 + n * 0.31 + act * 0.183)
      const r = (0.183 + 0.817 * phase(i * 0.665)) * Math.sqrt(f) * 4.615
      const w = 0.108 * reveal * (1 - f)
      sparkles.put(
        i,
        [-22, -2, -16, 4][n] + r * Math.cos(a),
        4.636 + n * 0.485 + r * Math.sin(a) - f * f * 2.886,
        -16.71 + Math.sin(a * 3.447) * r,
        w,
        w * 1.516,
        w,
        a,
      )
    }
    sparkles.done()
    friends.forEach((g, j) => {
      const u = phase(t / 31.116 - j / 8)
      g.visible = u < 0.526
      const f = u / 0.526
      g.position.set(
        -21.69 + f * 32.83,
        1.426 + Math.sin(f * Math.PI * 2 + j * 0.791) * 0.65 + (j % 2) * 0.883,
        -6.325 - (j % 3) * 1.91 + Math.sin(t * 0.471 + j),
      )
      g.rotation.set(
        0.251 * Math.cos(2 * t + j),
        -0.746 + 0.106 * Math.sin(t + j),
        0.151 * Math.sin(t * 1.541),
      )
      g.scale.setScalar(0.977 * reveal)
    })
  }
}
