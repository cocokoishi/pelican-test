import { T, group, mesh, rod, box, tube } from './shape.js'
import { batch, round, cone, lighthouse, sailboat } from './scenery.js'
import { routes } from './routes.js'
const navy = 0x183850,
  white = 0xfff9e5,
  red = 0xf74b2d,
  gold = 0xffbd31,
  bark = 0x8d5135,
  green = 0x259475,
  teal = 0x148ca6
const rock = new T.DodecahedronGeometry(1),
  gem = new T.IcosahedronGeometry(1)
function tree(p, x, y, z, h, kind = 'pine') {
  const g = group(p, x, y, z)
  g.scale.setScalar(h / 3)
  cone(g, bark, 0, 0.7, 0, 0.085, 0.157, 1.4, 8)
  if (['pine', 'snow'].includes(kind)) {
    for (let i = 0; i < 3; i++) {
      cone(g, i % 2 ? 0x226859 : 0x30856c, 0, 1.29 + i * 0.62, 0, 0.02, 0.849 - 0.145 * i, 1.42, 9)
      if (kind === 'snow') cone(g, white, 0, 1.48 + i * 0.62, 0, 0.034, 0.697 - 0.129 * i, 1.21, 9)
    }
  } else {
    const colors = {
      citrus: [0x65a544, 0x95bf31],
      maple: [0xf27619, 0xc13716],
      sakura: [0xff90a8, 0xffcad5],
    }[kind] || [green, 0x38be73]
    for (let i = 0; i < 5; i++) {
      const m = mesh(
        g,
        rock,
        colors[i % 2],
        Math.cos(i * 1.6) * 0.52,
        1.86 + 0.22 * i,
        Math.sin(i * 1.6) * 0.48,
      )
      m.scale.setScalar(0.792)
    }
    if (kind === 'citrus')
      for (let j = 0; j < 17; j++)
        round(g, 0xff9214, Math.cos(j * 2.4), 1.86 + 0.048 * j, Math.sin(j * 2.4), 0.192, 0.192, 0.192)
  }
}
function house(p, x, y, z, size, roof = red, walls = white, dome = false) {
  const g = group(p, x, y, z)
  g.scale.setScalar(size)
  box(g, walls, 0, 0.89, 0, 2.32, 1.78, 1.68)
  if (dome) {
    box(g, white, 0, 1.79, 0, 2.52, 0.16, 1.89)
    round(g, roof, 0, 1.79, 0, 1, 0.94, 0.98)
    cone(g, gold, 0, 2.81, 0, 0.06, 0.06, 0.28)
  } else {
    for (let s of [-1, 1]) box(g, roof, 0.66 * s, 2.03, 0, 1.58, 0.161, 2.02).rotation.z = -s * 0.485
    cone(g, walls, 0, 1.786, 0, 0.01, 1.199, 0.613, 4).rotation.y = Math.PI / 4
    box(g, bark, 0.752, 2.164, 0.27, 0.281, 0.804, 0.271)
  }
  for (let s of [-1, 1]) {
    box(g, bark, 0, 0.56, 0.857 * s, 0.41, 1.12, 0.05)
    for (let j of [-1, 1]) {
      box(g, navy, j * 0.69, 1.08, 0.857 * s, 0.48, 0.559, 0.072)
      box(g, gold, j * 0.69, 1.08, 0.9 * s, 0.38, 0.47, 0.038)
      box(g, white, j * 0.69, 1.08, 0.928 * s, 0.047, 0.47, 0.022)
    }
  }
}
function balloon(p, x, y, z, sz, c) {
  const g = group(p, x, y, z)
  g.scale.setScalar(sz)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    round(g, i % 2 ? c : white, Math.cos(a) * 0.838, 2.68, Math.sin(a) * 0.838, 0.541, 1.559, 0.542)
  }
  cone(g, c, 0, 1.55, 0, 1.215, 0.39, 1.184)
  cone(g, bark, 0, 0.071, 0, 0.417, 0.341, 0.5, 8)
  for (let i of [-1, 1])
    for (let s of [-1, 1]) rod(g, navy, [0.279 * i, 0.266, 0.279 * s], [0.31 * i, 1.11, 0.31 * s], 0.031)
}
function island(p, w, c) {
  round(p, 0xbd8260, 0, -0.139, 0, w + 0.25, 0.93, w * 0.461)
  round(p, c, 0, 0.238, 0, w, 0.781, w * 0.428)
}
function arch(p, x, w, h, c) {
  for (let s of [-1, 1]) box(p, c, x + s * w, h * 0.37, 0, 0.515, h * 0.752, 0.98)
  const m = mesh(p, new T.TorusGeometry(w, 0.265, 10, 28, Math.PI), c, x, h * 0.721, 0)
  m.scale.z = 1.85
}
function cactus(p, x, y, z, h) {
  const g = group(p, x, y, z)
  g.scale.setScalar(h / 3)
  for (let j of [-1, 1]) {
    const k = j === 1 ? 1.33 : 0.75
    tube(
      g,
      green,
      [
        [0, k, 0],
        [j * 0.63, k + 0.15, 0],
        [j * 0.687, k + 0.953, 0],
      ],
      0.191,
    )
    round(g, green, j * 0.687, k + 0.953, 0, 0.193, 0.207, 0.191)
  }
  cone(g, 0x4da568, 0, 1.5, 0, 0.279, 0.246, 3, 12)
  round(g, green, 0, 3, 0, 0.278, 0.265, 0.27)
  for (let i = -1; i <= 1; i++) round(g, 0xff4266, 0.116 * i, 3.293, 0, 0.072, 0.19, 0.129, -0.72 * i)
}
function whale(p) {
  const g = group(p)
  round(g, 0x26618a, 0, 0, 0, 2.561, 1.34, 1.118)
  round(g, 0x9de1e7, 0.342, -0.461, 0, 2.175, 0.995, 1.124)
  round(g, 0x26618a, -2.28, 0.341, 0, 1.57, 0.681, 0.695, -0.31)
  for (const s of [-1, 1]) {
    round(g, navy, 1.476, 0.093, 0.938 * s, 0.114, 0.135, 0.048)
    round(g, white, 1.5, 0.147, 0.988 * s, 0.035, 0.04, 0.012)
    round(g, 0x24527b, -0.4, -0.78, s * 1.037, 0.873, 0.296, 0.284, 0.573)
    const tail = round(g, 0x26618a, -3.587, 0.98, s * 0.59, 0.552, 0.222, 0.96, -0.37)
    tail.rotation.y = s * 0.368
    for (let i = 0; i < 7; i++)
      round(g, 0xe7ffff, s * i * 0.168, 1.411 + 0.63 * i - 0.081 * i * i, 0.092 * i, 0.079, 0.112, 0.081)
  }
  return g
}
function train(p) {
  for (let i = 0; i < 5; i++) {
    const g = group(p, 6 - i * 3.25, 1.53, 0)
    box(g, navy, 0, 0.35, 0, 3.24, 0.248, 1.34)
    box(g, i % 2 ? teal : red, 0, 1, 0, 3, 1.167, 1.28)
    if (!i) {
      box(g, navy, 0.54, 1.484, 0, 1.984, 0.47, 1.27)
      cone(g, navy, 1, 2, 0, 0.314, 0.17, 0.725)
      box(g, red, -0.875, 1.68, 0, 1.15, 1.28, 1.28)
      box(g, navy, -0.875, 2.38, 0, 1.38, 0.182, 1.58)
      box(g, gold, -0.875, 1.86, 0, 0.76, 0.55, 1.304)
    } else {
      for (let j = -1; j <= 1; j++) box(g, gold, j * 0.869, 1.19, 0, 0.6, 0.496, 1.313)
      box(g, navy, 0, 1.655, 0, 3.161, 0.184, 1.435)
    }
    for (let k of [-1, 1]) rod(g, navy, [k, 0.166, -0.668], [k, 0.166, 0.668], 0.304)
  }
  for (let i = 0; i < 8; i++)
    round(p, white, 7 - i * 0.7, 4.17 + Math.sqrt(i), 0, 0.21 + i * 0.081, 0.18 + i * 0.061, 0.365)
}
export function landmarkModel(scene, kind) {
  const root = group(scene),
    base = group(root),
    spin = group(root)
  let animate = () => {}
  switch (kind) {
    case 'beacon':
    case 'home':
      lighthouse(base, 0, 0)
      if (kind === 'home') {
        for (let i of [-1, 1]) balloon(base, 4 * i, 2.05, 0, 0.69, i === 1 ? red : teal)
      }
      break
    case 'regatta':
    case 'moon':
      for (let j = -2; j <= 2; j++)
        sailboat(
          base,
          j * 2.71,
          Math.cos(j * 2.81) * 2,
          1.49 - 0.21 * Math.abs(j),
          [gold, teal, red, 0xff9359, navy][j + 2],
        )
      animate = (t) => (base.rotation.z = 0.027 * Math.sin(t * 1.38))
      break
    case 'whale':
      whale(spin)
      for (let j = 0; j < 12; j++)
        round(base, white, Math.sin(j * 2.4) * 3.6, -1.074, Math.cos(j * 2.4) * 1.41, 0.791, 0.091, 0.266)
      animate = (t) => {
        const a = Math.cos((t - 960) * 0.594)
        spin.position.y = -1.22 + a * 1.87
        spin.rotation.z = 0.194 * Math.cos(t * 0.594)
      }
      break
    case 'citrus':
    case 'village':
    case 'lantern':
      island(base, 6, kind === 'citrus' ? 0x93be45 : 0xe6b17a)
      for (let i = -3; i <= 3; i++) {
        const y = 0.94 - 0.042 * i * i
        if (kind === 'citrus' && i !== 0)
          tree(base, i * 1.5, y, Math.sin(i), 3.74 - 0.18 * Math.abs(i), 'citrus')
        else
          house(
            base,
            i * 1.45,
            y - 0.14,
            (i % 2) * 1.19,
            0.843 + 0.255 * Math.cos(i * 3.17),
            kind === 'village' ? 0x1e72cb : red,
            white,
            kind === 'village',
          )
      }
      if (kind === 'lantern')
        for (let j = 0; j < 18; j++)
          round(spin, gold, Math.sin(j * 21) * 6, 2.8 + j * 0.24, Math.sin(j * 12.67), 0.174, 0.249, 0.185)
      animate = (t) => (spin.position.y = 0.52 * Math.sin(t * 0.53))
      break
    case 'arches':
    case 'falls':
      for (let i = -2; i <= 2; i++) arch(base, i * 3.24, 1.62, 2.57, kind === 'arches' ? 0xffdaaa : bark)
      box(base, kind === 'arches' ? white : bark, 0, 3.669, 0, 17, 0.453, 1.27)
      if (kind === 'falls') {
        for (let i = -3; i <= 3; i++) {
          box(base, 0x4b7c72, i * 1.93, 1.842, -1.44, 2.1, 6 + Math.cos(i * 3), 1.55)
          tree(base, i * 1.93, 4.618, -1.44, 2.42 + Math.cos(i * 3))
        }
        for (let i = 0; i < 8; i++)
          round(base, i % 2 ? 0x91e6ef : 0xb8fbff, (i - 3.5) * 0.406, 1.6, -0.457, 0.326, 3.59, 0.368)
        for (let j = 0; j < 11; j++) round(spin, white, (j - 5) * 0.49, -1.02, 0, 0.488, 0.504, 0.567)
        animate = (t) => (spin.position.y = 0.075 * Math.sin(6 * t))
      } else for (let i = -2; i <= 2; i++) tree(base, i * 3.24, 3.862, 0, 1.71, 'citrus')
      break
    case 'farm':
    case 'mill':
      island(base, 5, 0xadd253)
      if (kind === 'mill') {
        cone(base, white, 0, 2.659, 0, 0.804, 1.474, 4.481)
        cone(base, red, 0, 5.32, 0, 0.036, 1.255, 1.207)
        box(base, bark, 0, 1.594, 1.338, 0.68, 1.508, 0.232)
        spin.position.set(0, 4.353, 1.534)
        round(spin, navy, 0, 0, 0, 0.286, 0.286, 0.326)
        for (let i = 0; i < 4; i++) {
          const g = group(spin)
          g.rotation.z = (i * Math.PI) / 2
          box(g, bark, 0, 1.625, 0, 0.113, 3.25, 0.131)
          box(g, white, 0.29, 1.972, 0, 0.592, 2.451, 0.137)
          for (let j = 0; j < 5; j++) box(g, bark, 0.29, 0.783 + 0.591 * j, 0, 0.63, 0.063, 0.167)
        }
        animate = (t) => (spin.rotation.z = -t * 0.553)
      } else {
        house(base, -1, 0.56, 0, 1.45, navy, red)
        cone(base, 0xd7e1e4, 1.58, 2.416, 0, 0.862, 0.862, 3.746)
        cone(base, red, 1.58, 4.74, 0, 0.071, 1.041, 0.952)
        for (let j = 0; j < 5; j++) round(base, gold, -3.78 + j * 1.61, 0.932, 1.356, 0.741, 0.683, 0.72)
      }
      break
    case 'balloon':
      for (let i = -1; i < 2; i++)
        balloon(
          base,
          i * 3.42,
          1.22 + Math.sin(i * 3.72) * 2,
          i,
          1.21 - Math.abs(i) * 0.47,
          [teal, red, gold][1 + i],
        )
      animate = (t) => (base.position.y = Math.sin(t * 0.37) * 0.45)
      break
    case 'cactus':
    case 'mesa':
      if (kind === 'mesa') {
        for (let i = -1; i <= 1; i += 2)
          for (let j = 0; j < 4; j++)
            cone(
              base,
              [0xb84825, 0xf68c4f, 0xd86135, 0xee8744][j],
              i * 2.87,
              j * 1.12 - 0.74,
              0,
              1.695 - 0.201 * j,
              1.94 - 0.18 * j,
              1.344,
              7,
            )
        mesh(base, new T.TorusGeometry(2.785, 0.857, 8, 14, Math.PI), 0xdf6c34, 0, 2.722, 0)
      }
      for (let i = -2; i <= 2; i++)
        cactus(
          base,
          2.165 * i,
          -1.128,
          1.19 * Math.cos(i),
          kind === 'mesa' ? 1.51 + Math.sin(i) : 4.6 + Math.cos(i * 3.74),
        )
      break
    case 'train':
      box(base, bark, 0, 1.28, 0, 37, 0.333, 1.66)
      for (let i = -8; i <= 8; i++) box(base, bark, 2.136 * i, 0.078, 0, 0.438, 2.48, 0.881)
      train(spin)
      animate = (t) => (spin.position.x = 6 * Math.sin(t * 0.277))
      break
    case 'maple':
    case 'tent':
    case 'pine':
    case 'aurora':
      island(base, 6, ['pine', 'aurora'].includes(kind) ? white : 0xd7974a)
      for (let i = -4; i <= 4; i++) {
        if (Math.abs(i) < 2 && kind === 'tent') {
          cone(base, i ? red : gold, i * 1.67, 1.88, 1, 0.016, 1.21, 2.358, 5)
        } else if (i === 0 && kind === 'aurora') house(base, 0, 0.683, 1, 1.42, white, red)
        else
          tree(
            base,
            1.21 * i,
            0.937 - i * i * 0.038,
            Math.cos(i * 1.68) - 0.49,
            4.381 + 1.25 * Math.cos(i * 2.31),
            kind === 'maple' ? 'maple' : kind === 'tent' ? 'pine' : 'snow',
          )
      }
      break
    case 'sakura':
    case 'pagoda':
    case 'dome':
      cone(base, 0x65599d, 0, 1.202, 0, 3.35, 0.379, 2.82, 9)
      round(base, 0x7dc48a, 0, 2.593, 0, 3.42, 0.553, 3.43)
      if (kind === 'sakura')
        for (let j = -2; j <= 2; j++)
          tree(base, j * 1.335, 2.986, Math.sin(j * 4), 3.154 + Math.cos(j * 2), 'sakura')
      if (kind === 'pagoda') {
        for (let j = 0; j < 3; j++) {
          box(base, red, 0, 3.428 + j * 0.95, 0, 2.57 - 0.417 * j, 0.845, 2.57 - 0.417 * j)
          cone(base, navy, 0, 4.139 + j * 0.95, 0, 0.446, 2.914 - j * 0.35, 0.835, 4).rotation.y =
            Math.PI / 4
        }
        cone(base, gold, 0, 6.752, 0, 0.018, 0.194, 1.6)
      }
      if (kind === 'dome') {
        cone(base, white, 0, 3.549, 0, 1.775, 1.775, 1.566, 28)
        round(base, 0x92c4d9, 0, 4.317, 0, 1.842, 1.75, 1.842)
        rod(base, navy, [0, 4.816, 0], [2.878, 6.689, 0], 0.451)
        rod(base, gold, [2.628, 6.529, 0], [2.936, 6.716, 0], 0.533)
      }
      animate = (t) => (base.position.y = 0.31 * Math.sin(t * 0.72) - 1.42)
      break
    case 'ice':
      for (let j = -5; j <= 5; j++) {
        const m = mesh(base, gem, j % 2 ? 0x65e1ff : 0xcbf8ff, j, 0, Math.sin(j * 2.4))
        m.scale.set(1.73, 6.187 - 0.91 * Math.abs(j), 2)
        m.rotation.z = 0.24 * Math.sin(j * 3.44)
      }
      break
  }
  if (base.children.length) batch(base)
  if (spin.children.length) batch(spin)
  return { root, animate }
}
export function landmarks(scene) {
  const cache = new Map(),
    boats = []
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const boat = group(scene)
      sailboat(boat, 0, side * (11 + 5 * i), [0.84, 0.86, 0.75][i], i === 1 ? red : gold)
      batch(boat)
      boats.push(boat)
    }
  function get(kind) {
    if (!cache.has(kind)) cache.set(kind, landmarkModel(scene, kind))
    return cache.get(kind)
  }
  const sight = new T.Vector3()
  return (s, t, camera) => {
    const { aspect } = camera
    camera.getWorldDirection(sight)
    // Leave the space in front of the rider clear when orbiting or framing
    // the whole delivery on narrow screens. The islands remain on the far side.
    function background(p) {
      return s.flight || p.dot(sight) > -6.5
    }
    for (const m of cache.values()) m.root.visible = false
    const r = s.route.region
    for (let j = 0; j < 3; j++) {
      const kind = routes[r * 3 + ((s.route.i + j) % 3)].kind
      const m = get(kind)
      m.root.visible = true
      const offset = j === 0 ? (aspect < 0.73 ? 40.58 : 44.8) : j === 1 ? 17 : 66
      m.root.position.set(
        27 - ((s.local * (j === 0 ? 0.127 : 0.159) + offset) % 72),
        0,
        j === 2 ? 18 : -19 - j * 7,
      )
      m.root.scale.setScalar(j === 1 ? 0.88 : 1)
      m.root.rotation.y = j === 2 ? Math.PI : 0
      if (s.flight) {
        const period = 174
        const x = 126 - ((s.d * 0.708 + 107 - j * 57) % period)
        const dir = j === 1 ? 1 : -1
        m.root.position.set(x, 0, dir * (22 + 4 * Math.sin(t * 0.33 + j)))
        m.root.rotation.y = dir === 1 ? -2.19 : -0.75
        m.root.scale.setScalar((kind === 'train' ? 1.06 : 1.635) + 0.09 * j)
      }
      if (s.ridge) {
        // Follow the riders along the high trestles on the far shore.
        m.root.position.set(38 - ((s.d * 0.58 + 34 + j * 25.3) % 76), 0.34, -21 - (j % 2) * 7)
        m.root.scale.setScalar(1.36)
        m.root.rotation.y = j === 1 ? -0.24 : 0.087
      }
      if (s.encounter) m.root.position.y -= s.encounter.focus * 9.2
      m.root.visible = background(m.root.position)
      m.animate(t)
    }
    boats.forEach((m, i) => {
      m.visible = [0, 1, 4, 7].includes(r)
      m.position.x = 27 - ((s.local * 0.206 + [24, 52, 2, 30, 10, 45][i]) % 54)
      if (s.flight) m.position.x = 92 - ((s.d * 0.81 + i * 31) % 135)
      m.position.y = 0.039 * Math.sin(t * 2 + i) - (s.encounter?.focus || 0) * 4
      m.visible = m.visible && background(m.position)
      m.rotation.z = 0.03 * Math.sin(t * 1.7 + i)
    })
  }
}
