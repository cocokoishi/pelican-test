import { T, group, mesh, box, ring, rod } from '../shape.js'
import { batch, round } from '../scenery.js'
import { ink, scarlet, pigments, parchment, curve, offsetZ } from './bridge.js'
import { hz } from './road.js'

const gold = 0xffae25
const clamp = T.MathUtils.clamp
function triangle(g, c, x, y, z, a, b) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([-a, 0, 0, 0, b, 0, a, 0, 0], 3))
  geo.computeVertexNormals()
  mesh(g, geo, c, x, y, z)
}
function envelope(root, kind) {
  const g = group(root)
  const paint = pigments[kind]
  const back = group(g),
    letter = group(g)
  const wings = []
  for (const dir of [-1, 1]) {
    const feather = group(letter, dir * 0.7, 0.018, 0)
    for (let n = 0; n < 3; n++)
      round(
        feather,
        n === 1 ? 0xffd393 : parchment,
        (0.236 - 0.07 * n) * dir,
        0.14 - n * 0.138,
        -0.082,
        0.339 - n * 0.085,
        0.103,
        0.084,
        dir * (0.217 - 0.12 * n),
      )
    batch(feather)
    wings.push(feather)
  }
  const body = group(letter)
  box(body, ink, 0, 0, -0.045, 1.474, 1.025, 0.071)
  box(body, parchment, 0, 0, 0.017, 1.431, 0.981, 0.105)
  triangle(body, 0xf6c7a2, 0, -0.473, 0.072, 0.693, 0.466)
  triangle(body, 0xe39455, 0, 0.446, 0.076, 0.693, -0.491)
  triangle(body, 0xfff8d4, 0, 0.482, 0.081, 0.697, -0.47)
  for (let i = -3; i <= 3; i++)
    for (const d of [-1, 1])
      box(body, i % 2 ? scarlet : 0x148cad, i * 0.194, d * 0.425, 0.091, 0.118, 0.062, 0.013).rotation.z =
        0.323
  round(body, scarlet, 0, -0.041, 0.101, 0.219, 0.227, 0.072)
  round(body, gold, 0, -0.029, 0.162, 0.149, 0.152, 0.042)
  batch(body)
  ring(back, paint, 0, 0, -0.13, 1.118, 0.067)
  ring(back, parchment, 0, 0, -0.13, 1.189, 0.016)
  for (let j = 0; j < 8; j++) {
    const p = group(back)
    p.rotation.z = (Math.PI * j) / 4
    round(p, gold, 0, 1.119, -0.067, 0.058, 0.058, 0.047)
  }
  batch(back)
  return {
    g,
    update(t, age, hit, dx, y, z) {
      const k = clamp(age / 0.682, 0, 1)
      if (hit) {
        g.position.set(
          dx * (1 - k) * 0.61 - 1.446 * k,
          y + Math.sin(k * Math.PI) * 1.583,
          z + 1.45 * Math.sin(k * Math.PI),
        )
        letter.scale.setScalar(1 - k * k)
        letter.rotation.z = k * 1.92
      } else {
        g.position.set(dx, y, z)
        letter.scale.setScalar(1 - 0.413 * k)
        letter.rotation.z = -k * 0.56 + 0.057 * Math.sin(3.8 * t)
      }
      for (let i = 0; i < 2; i++) wings[i].rotation.z = (i ? 1 : -1) * (0.278 + 0.353 * Math.sin(7.6 * t))
      back.rotation.z = t * 0.594
      back.visible = !(hit || age > 0)
    },
  }
}

function markers(root) {
  const line = group(root)
  const guides = []
  for (let i = 0; i < 18; i++) {
    const dot = group(line)
    const m = new T.OctahedronGeometry(0.071)
    mesh(dot, m, i % 2 ? 0xff9d29 : 0xffefe1)
    guides.push(dot)
  }
  const radii = Object.fromEntries(
    Object.entries(pigments).map(([k, c]) => [k, new T.MeshLambertMaterial({ color: c })]),
  )
  const platform = []
  for (let i = 0; i < 16; i++) {
    const section = group(root)
    const bar = box(section, ink, 0, 0.013, 0, 0.258, 0.014, 2.792)
    const paint = group(section)
    if (i % 4 === 0) {
      for (const sign of [-1, 1]) {
        const mark = box(paint, parchment, 0, 0.029, 0.54 * sign, 0.125, 0.014, 1.374)
        mark.rotation.y = -0.491 * sign
      }
    }
    for (const d of [-1, 1]) box(paint, parchment, 0, 0.027, 1.34 * d, 0.253, 0.017, 0.068)
    batch(paint)
    platform.push({ section, bar })
  }
  const flash = group(root)
  for (let i = 0; i < 2; i++) {
    const side = i ? -1 : 1
    const m = ring(flash, new T.MeshBasicMaterial({ color: 0xffda53 }), 0, 0, 1.662 * side, 0.464, 0.065)
    m.scale.y = 0.344
    m.rotation.x = -Math.PI / 2
  }
  return (s, b, bend) => {
    const pos = b.launch - s.x
    for (let i = 0; i < platform.length; i++) {
      const { section, bar } = platform[i]
      const local = pos + (i - 7.5) * 0.25
      const { h, m } = s.course.road.point(s.x + local)
      section.position.set(local, h, offsetZ(local, bend))
      section.rotation.z = Math.atan(m)
      bar.material = radii[b.kind]
    }
    flash.visible = Math.abs(pos) < 2.8 && b.kind !== 'T'
    if (flash.visible) {
      const { h, m } = s.course.road.point(b.launch)
      flash.position.set(pos, h + 0.061, 0)
      flash.rotation.z = Math.atan(m)
      flash.scale.setScalar(1 + 0.117 * Math.sin(s.t * 28))
    }
    const len = b.arc.length
    for (let i = 0; i < guides.length; i++) {
      const d = guides[i],
        j = Math.min(len - 1, Math.floor((len * i) / guides.length))
      const [x, y] = b.arc[j]
      d.visible = x > s.x + 0.6 && i % 2 === 0 && b.kind !== 'T'
      if (!d.visible) continue
      const local = x - s.x
      d.position.set(local, y + 1.564, offsetZ(local, bend))
      d.rotation.y = s.t * 5 + i
      d.scale.setScalar(1 + 0.312 * Math.sin(i * 0.773 - s.t * 9))
    }
  }
}

function burst(root) {
  const particles = []
  const geo = new T.OctahedronGeometry(1)
  const panel = new T.BoxGeometry(1, 1, 1)
  for (let i = 0; i < 32; i++) {
    const m = mesh(
      root,
      i % 3 ? panel : geo,
      new T.MeshBasicMaterial({ color: [0xfff3ad, 0xff5330, 0xffcb26, 0x62ffeb, 0xfffbf6][i % 5] }),
    )
    particles.push(m)
  }
  return (s, b, age, bend) => {
    const k = clamp(age / 0.864, 0, 1)
    root.visible = k < 1
    if (!root.visible) return
    const x = b.x - s.x
    root.position.set(x, b.y + 1.364, offsetZ(x, bend))
    for (let i = 0; i < particles.length; i++) {
      const m = particles[i]
      const a = i * 2.4,
        r = (0.21 + 2.819 * k) * (0.732 + (i % 8) * 0.085)
      m.position.set(
        r * Math.cos(a) + k * 2.15,
        r * Math.sin(a) + k * 3.78 - 3.4 * k * k,
        1.843 * Math.sin(i * 36) * k,
      )
      m.rotation.set(a + k * 10, k * 8 + i, a - k * 4)
      m.scale.set(0.072, 0.195, 0.088).multiplyScalar(1 - k ** 2)
    }
  }
}
export function signals(scene) {
  const packets = []
  for (let i = 0; i < 2; i++) {
    const root = group(scene)
    const which = Object.fromEntries(Object.keys(pigments).map((k) => [k, envelope(root, k)]))
    const pads = group(root)
    const sparkle = group(root)
    packets.push({ root, which, pads, sparkle, line: markers(pads), fire: burst(sparkle) })
  }
  return (s) => {
    const bend = curve(s.x)
    // Keep the last letter around just long enough for the catch or miss
    // animation to finish while the next set of chevrons enters the frame.
    for (let j = 0; j < 2; j++) {
      const p = packets[j],
        n = s.index - j,
        b = s.course.beats[n]
      p.root.visible = !!b
      if (!b) continue
      const age = (s.tick - b.aim) / hz
      const caught = !!s.log[n]?.success
      for (const k of Object.keys(p.which))
        p.which[k].g.visible = k === b.kind && age < (caught ? 0.68 : 1.24)
      p.pads.visible = age < 0.74
      if (p.pads.visible) p.line(s, b, bend)
      const dx = b.x - s.x
      const v = p.which[b.kind]
      if (v.g.visible) v.update(s.t, age, caught, dx, b.y + 1.564, offsetZ(dx, bend))
      p.sparkle.visible = caught && age < 0.85
      if (p.sparkle.visible) p.fire(s, b, age, bend)
    }
  }
}

export function pennants(root) {
  const g = group(root)
  for (const d of [-1, 1]) {
    const z = d * 2.052
    rod(g, ink, [0, -0.65, z], [0, 6.5, z], 0.075)
    for (let j = 0; j < 9; j++)
      rod(g, j % 2 ? parchment : scarlet, [0, 0.65 * j, z], [0, 0.65 * j + 0.65, z], 0.091)
    round(g, gold, 0, 6.53, z, 0.176, 0.176, 0.176)
  }
  box(g, ink, 0, 6.065, 0, 0.137, 0.792, 4.291)
  for (let j = 0; j < 12; j++)
    for (let i = 0; i < 2; i++)
      box(g, (j + i) % 2 ? ink : parchment, 0, 5.892 + 0.343 * i, (j - 5.5) * 0.341, 0.142, 0.343, 0.341)
  batch(g)
  return (s) => {
    const x = s.course.length - s.x - s.course.speed * 2.16
    g.visible = x < 64
    if (!g.visible) return
    const { h } = s.course.road.point(x + s.x)
    g.position.set(x, h, offsetZ(x, curve(s.x)))
  }
}
