import { halfWheelbase } from './dimensions.js'
import { T, mesh, group, box } from './shape.js'
import { batch, cone, round } from './scenery.js'
const leaf = new T.SphereGeometry(1, 8, 6)
const crag = new T.IcosahedronGeometry(1)
function bloom(p, x, y, z, c, r) {
  for (let j = 0; j < 5; j++) {
    const a = j * Math.PI * 0.4
    round(p, c, x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, z, r * 0.5, r * 0.5, r * 0.43)
  }
  round(p, 0xffac22, x, y, z + 0.03, r * 0.59, r * 0.59, r * 0.51)
}
function roadside(r) {
  let seed = r + 17
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  const g = new T.Group(),
    field = r === 2 || r === 3,
    snow = r === 6
  const leaves = [
    [0x239267, 0x72bf4d, 0xaccf4d],
    [0x4c9825, 0xc1bc2f, 0x436f26],
    [0x8db712, 0xffb11d, 0xe8de39],
    [0x8faf57, 0x649744, 0x94bb73],
    [0xc03c17, 0xea7625, 0xe9ad28],
    [0xff829e, 0xffc7e6, 0x9c84c0],
    [0xbbe2ff, 0xfbfbff, 0xc7f1ff],
    [0x128368, 0x409f82, 0x85b250],
  ][r]
  for (let j = 0; j < 24; j++) {
    for (let side of [-1, 1]) {
      let x = j - 11.5
      const base = field ? 0xb97345 : r === 5 ? 0xbf84aa : r === 7 ? 0x17536a : 0xf3c998
      box(g, j % 2 ? (snow ? 0xe9fcff : 0xffefd4) : base, x, 0.061, 2.41 * side, 0.992, 0.132, 0.303)
      box(g, 0xfff3cd, x, 0.004, 2.047 * side, 1, 0.009, 0.061)
      if (side === 1 || field) {
        const o = mesh(
          g,
          crag,
          r === 3 ? 0xe0a46c : snow ? 0xdbefff : leaves[(j % 2) * 2],
          x,
          -0.456,
          side * 2.96,
        )
        o.scale.set(0.91, 0.503 + rnd() * 0.158, 0.87)
        o.rotation.y = rnd() * 7
      }
    }
    if (j % 3 === 0) box(g, 0xfff9d8, j - 11.18, 0.005, 1.33, 1.61, 0.009, 0.095)
    if (j % 4 === 1) {
      const x = j - 11.47
      if ([0, 1, 6].includes(r)) {
        cone(g, 0xfffbdf, x, 0.336, -2.41, 0.084, 0.122, 0.516, 10)
        cone(g, r === 1 ? 0x266bb9 : 0xf44533, x, 0.475, -2.41, 0.094, 0.101, 0.112, 10)
        round(g, 0xfffbed, x, 0.587, -2.41, 0.086, 0.051, 0.086)
      } else if ([2, 4, 5, 7].includes(r)) {
        box(g, r === 5 ? 0xba3c28 : 0x86432a, x, 0.297, -2.42, 0.133, 0.594, 0.133)
        box(g, r === 5 ? 0xe64739 : 0xc1794d, x + 2, 0.411, -2.42, 4, 0.079, 0.08)
        if (r === 7 || r === 5) {
          round(g, r === 7 ? 0xffab32 : 0xff5b51, x, 0.693, -2.42, 0.158, 0.208, 0.158)
          cone(g, 0x3b3357, x, 0.918, -2.42, 0.056, 0.185, 0.126, 8)
        }
      }
    }
    if (j % 3 === 0 || rnd() < 0.36) {
      const side = rnd() < 0.79 ? 1 : -1
      const z = side > 0 ? 2.86 : -2.58
      const h = side > 0 ? 0.45 : 0.22
      for (let i = 0; i < 12; i++) {
        const x = j - 11.5 + rnd() * 0.76
        const m = mesh(g, leaf, leaves[i % 3], x, 0.089, z + rnd() * 0.28)
        m.scale.set(0.051 + rnd() * 0.071, 0.161 + h * rnd(), 0.088)
        m.rotation.z = rnd() * 2.6 - 1.3
        if (i % 4 === 1 && !snow && r !== 3)
          bloom(g, x, 0.217 + h * rnd() * 0.72, z + 0.336, i % 3 ? 0xfff9df : 0xff5c27, 0.094)
      }
    }
    for (let k = 0; k < 16; k++) {
      const c = snow ? 0xc5ddec : k % 2 ? 0xf5ce9f : 0xe8ae7b
      round(g, c, j - 12 + rnd(), 0.002, rnd() * 4 - 2, 0.012 + rnd() * 0.061, 0.003, 0.012 + rnd() * 0.022)
    }
  }
  batch(g)
  return g
}
function wilderness(r) {
  const cluster = new T.Group()
  const seed = { v: r + 331 }
  const rnd = () => (seed.v = (seed.v * 48271) % 2147483647) / 2147483647
  for (let side of [-1, 1])
    for (let j = 0; j < 45; j++) {
      const x = rnd() * 50 - 25,
        z = side * (rnd() * 26 + 5.12)
      if (r === 2) {
        round(
          cluster,
          [0x8abf3f, 0xd9cf42, 0xe4b83c][j % 3],
          x,
          -1.128,
          z,
          4.92,
          0.11 + rnd() * 0.796,
          1.22,
        )
        for (let k = 0; k < 14; k++) {
          const h = rnd() * 0.46
          round(
            cluster,
            k % 4 ? 0xffbf13 : 0xfff3a6,
            x + rnd() * 3,
            -0.56 + h,
            z + rnd() * 0.461,
            0.098,
            0.134,
            0.097,
          )
        }
      } else if (r === 3) {
        round(cluster, j % 2 ? 0xef9f51 : 0xffc577, x, -1.68, z, 4.81, 0.76 + rnd() * 1.15, 2.32)
        if (j % 3 === 0) {
          const m = mesh(cluster, crag, 0xb9693d, x, -0.75, z)
          m.scale.set(rnd() + 0.46, rnd() + 0.41, rnd() + 0.38)
        }
      } else if (r === 5) {
        for (let k = 0; k < 4; k++)
          round(cluster, k % 2 ? 0xfff9ff : 0xc4deff, x + k * 1.17, -1.63, z, 1.886, 1 + rnd() * 1.39, 1.85)
      } else if (r === 6) {
        cone(
          cluster,
          j % 2 ? 0xbdf6ff : 0xe5faff,
          x,
          -1.122,
          z,
          rnd() * 1.25 + 0.53,
          1.12,
          rnd() * 0.42 + 0.08,
          6,
        )
      } else if (j % 5 === 0) {
        round(cluster, 0xe8fcff, x, -1.139, z, 0.82, 0.024, 0.396)
        mesh(cluster, crag, j % 2 ? 0xb77e62 : 0xdfa882, x, -1.24, z).scale.set(
          0.69,
          rnd() * 0.773 + 0.24,
          0.56,
        )
      }
    }
  batch(cluster)
  return cluster
}
function occlusion(scene, x, w, h, a) {
  const plane = new T.PlaneGeometry(w, h)
  const m = new T.Mesh(
    plane,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { alpha: { value: a } },
      vertexShader:
        'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 u;uniform float alpha;void main(){float k=1.-smoothstep(0.,.5,length(u-.5));gl_FragColor=vec4(.17,.07,.09,k*k*alpha);}',
    }),
  )
  m.rotation.x = -Math.PI / 2
  m.position.set(x, 0.012, 0)
  scene.add(m)
  return m
}
export const curvature = (d) => 0.155 * Math.sin(d * 0.0062) + 0.091 * Math.sin(d * 0.0179)
export function terrain(scene, ground) {
  // Ground and edge details share one bend field, with a straight tangent at the wheels.
  const bend = { value: 0 },
    rim = { value: new T.Vector2(-200, 200) }
  function deform(m) {
    m.material = m.material.clone()
    m.material.onBeforeCompile = (program) => {
      program.uniforms.bend = bend
      program.uniforms.rim = rim
      program.vertexShader =
        'uniform float bend; uniform vec2 rim;\n' +
        program.vertexShader.replace(
          '#include <begin_vertex>',
          `
    #include <begin_vertex>
    float xRoad=(modelMatrix*vec4(position,1.)).x;
    transformed.y-=clamp(max(xRoad-rim.y,rim.x-xRoad)*3.,0.,4.);
    transformed.z+=bend*xRoad*xRoad*inversesqrt(529.+xRoad*xRoad);
   `,
        )
    }
  }
  deform(ground)
  const shadows = [occlusion(scene, 0, 6, 2.545, 0.18)]
  for (const x of [-halfWheelbase, halfWheelbase]) shadows.push(occlusion(scene, x, 1.763, 0.612, 0.64))
  const bank = new Map()
  return (r, d, s = {}) => {
    rim.value.set(-200, 200)
    if (s.flight) {
      if (s.flightTime < s.duration / 2) rim.value.y = (4.07 - s.flightTime) * s.velocity
      else rim.value.x = (s.land - s.flightTime - 1.34) * s.velocity
    }
    for (const shadow of shadows) shadow.visible = !s.ridge && !(s.altitude > 0.08)
    bend.value = curvature(d)
    if (!bank.has(r)) {
      const root = group(scene),
        a = roadside(r),
        b = wilderness(r)
      deform(a.children[0])
      const road = [],
        land = []
      for (let j = -2; j <= 2; j++) {
        const m = a.clone()
        root.add(m)
        road.push(m)
        const f = b.clone()
        root.add(f)
        land.push(f)
      }
      bank.set(r, { root, road, land })
    }
    for (const [id, entry] of bank) entry.root.visible = id === r
    const { road, land } = bank.get(r)
    road.forEach((m, i) => {
      m.visible = !s.ridge
      m.position.x = (i - 2) * 24 - (d % 24)
    })
    land.forEach((m, i) => {
      m.position.x = (i - 2) * 50 - ((d * (s.ridge ? 1 : 0.51)) % 50)
      // Clear the shoulder for passing trains and boats without changing the road width.
      m.scale.z = 1 + (s.encounter?.focus || 0) * 1.93
    })
  }
}
