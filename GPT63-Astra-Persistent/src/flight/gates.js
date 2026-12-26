import { T, group, mesh, box, rod, ring } from '../shape.js'
import { batch, round } from '../scenery.js'
import { gateAt, dock, ease } from './course.js'
const gold = 0xffbd15,
  cream = 0xfff7c8,
  hot = 0xff6c12
const basic = (color) => new T.MeshBasicMaterial({ color })
function message(p) {
  const m = group(p)
  box(m, 0xfffdf0, 0, 0, 0, 1.26, 0.82, 0.12)
  for (let i = 0; i < 10; i++)
    for (const s of [-1, 1]) {
      const x = (i - 4.5) * 0.121
      box(m, i % 2 ? 0x085cbe : 0xfe532d, x, s * 0.374, 0.062, 0.065, 0.054, 0.008).rotation.z = 0.264
    }
  for (const s of [-1, 1]) rod(m, 0xde522e, [0.616 * s, 0.321, 0.071], [0, -0.075, 0.071], 0.023)
  round(m, 0xe5361e, 0, -0.031, 0.093, 0.118, 0.125, 0.03)
  batch(m)
  return m
}
function portal() {
  const base = new T.Group()
  ring(base, hot, 0, 0, 0, 4.31, 0.191)
  ring(base, 0xffad0a, 0, 0, 0.076, 4.309, 0.168)
  ring(base, cream, 0, 0, 0.178, 4.288, 0.049)
  ring(base, 0xffcc45, 0, 0, 0.148, 4.454, 0.028)
  for (const s of [-1, 1]) {
    const g = group(base, 4.341 * s, 0, 0)
    round(g, 0xe85a14, 0, 0, 0, 0.426, 0.476, 0.312)
    round(g, gold, 0, 0, 0.188, 0.35, 0.391, 0.19)
    round(g, cream, 0, 0, 0.344, 0.227, 0.265, 0.061)
    for (let i = 0; i < 3; i++) {
      const col = i % 2 ? 0xffe5a0 : 0xfffdf1
      const len = 1.44 - 0.271 * i
      round(
        g,
        col,
        (len * 0.47 + 0.135) * s,
        0.253 - i * 0.316,
        0.028,
        len * 0.6,
        0.193,
        0.113,
        s * (0.29 - 0.09 * i),
      )
    }
  }
  for (let j = 0; j < 16; j++) {
    const a = (j * Math.PI) / 8
    if (j % 8 === 0) continue
    const m = box(
      base,
      cream,
      Math.cos(a) * 4.301,
      Math.sin(a) * 4.301,
      0.232,
      0.206,
      j % 4 === 0 ? 0.52 : 0.2,
      0.036,
    )
    m.rotation.z = a + (j % 4 ? Math.PI / 4 : 0)
  }
  const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  batch(base, mat)
  return base
}
function buildHoop(root, model) {
  const g = group(root)
  g.rotation.y = -Math.PI / 2
  const shell = model.clone()
  shell.children[0].material = shell.children[0].material.clone()
  g.add(shell)
  const aim = group(g)
  const envelope = message(aim)
  const beacon = ring(aim, basic(0xfffbac), 0, 0, 0, 0.879, 0.031)
  const twinkles = group(g)
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18
    const h = i % 3 === 0 ? 0.143 : 0.072
    round(
      twinkles,
      i % 3 ? 0xfffece : 0xffc532,
      Math.cos(a) * 3.998,
      Math.sin(a) * 3.998,
      0.039,
      h * 0.48,
      h,
      0.063,
      a,
    )
  }
  batch(twinkles, new T.MeshBasicMaterial({ vertexColors: true }))
  return { g, shell, aim, beacon, envelope, twinkles }
}
export function portals(scene) {
  const root = group(scene)
  const model = portal()
  const pool = Array.from({ length: 5 }, () => buildHoop(root, model))
  const glints = new T.InstancedMesh(new T.OctahedronGeometry(0.083), basic(0xfff8c9), 100)
  glints.frustumCulled = false
  root.add(glints)
  const temp = new T.Object3D(),
    prior = new T.Color(0xe4eaef),
    active = new T.Color(0xffffff)
  const burst = new T.InstancedMesh(new T.OctahedronGeometry(0.119), basic(0xffffff), 68)
  burst.frustumCulled = false
  const goldColor = new T.Color(0xffb62b),
    blueColor = new T.Color(0x16e1d5)
  for (let j = 0; j < burst.count; j++) burst.setColorAt(j, [goldColor, active, blueColor, active][j % 4])
  root.add(burst)
  return (f) => {
    root.visible = !!f
    if (!f) return
    const { t, path, index } = f
    const n = path.gates.length
    let count = 0
    for (let j = 0; j < pool.length; j++) {
      const { g, shell, aim, beacon, envelope, twinkles } = pool[j],
        i = index + j - 1
      const gate = path.gates[i]
      const x = gate ? (gate.at - t) * path.speed : -1000
      g.visible = !!gate && x >= -5.83 && x < 112
      if (!g.visible) continue
      const passed = j === 0,
        upcoming = j === 1
      const p = gateAt(gate, t),
        past = passed ? f.results[i] : null
      g.position.set(x, dock + p.y, p.z)
      const k = passed ? ease(0, 0.49, t - gate.at) : 0
      const appear = 1 - ease(88, 112, x)
      const scale = 0.924 + (0.076 * path.radius) / 3.4
      g.scale.setScalar((1 + 0.83 * k) * appear * scale)
      const mat = shell.children[0].material
      mat.transparent = true
      mat.opacity = (1 - k) * (upcoming || passed ? 1 : 0.63) * appear
      mat.color.copy(passed ? (past.hit ? active : prior) : upcoming ? active : prior)
      twinkles.visible = upcoming
      twinkles.rotation.z = t * 0.32
      aim.visible = !passed && x > 2.34
      if (aim.visible) {
        aim.scale.setScalar((upcoming ? 1.25 : 0.68) * ease(2.34, 5, x))
        envelope.rotation.z = 0.136 * Math.cos(t * 2.811 + gate.index)
        envelope.rotation.y = 0.352 * Math.sin(t * 2.362)
        beacon.scale.setScalar(1 + 0.106 * Math.cos(t * 4.026))
      }
      if (i < n - 1 && i >= index - 1 && i >= 0) {
        const b = path.gates[i + 1],
          q = gateAt(b, t)
        for (let u = 0.115; u < 0.921; u += 0.082) {
          const d = x + (b.at - gate.at) * path.speed * u
          if (d < 1.75 || d > 93) continue
          const w = ease(0, 1, u)
          temp.position.set(d, dock + p.y + (q.y - p.y) * w, p.z + (q.z - p.z) * w)
          temp.scale.setScalar(1.18 + 0.35 * Math.cos(u * 7 - t * 6))
          temp.updateMatrix()
          glints.setMatrixAt(count++, temp.matrix)
        }
      }
    }
    glints.count = count
    glints.instanceMatrix.needsUpdate = true
    const result = f.results.at(-1)
    const k = result ? Math.max(0, t - result.at) / 0.8 : 2
    burst.visible = !!result?.hit && k < 1
    if (!burst.visible) return
    const p = gateAt(path.gates[index - 1], result.at)
    for (let i = 0; i < burst.count; i++) {
      const a = i * 2.4,
        rad = 2.59 + Math.sqrt(k) * (2.46 + Math.sin(i * 3.411) * 1.27)
      temp.position.set(
        -k * (5 + Math.sin(i * 4.8) * 4),
        dock + p.y + Math.cos(a) * rad - k * k * 1.83,
        p.z + Math.sin(a) * rad,
      )
      temp.rotation.set(t * 2, a, t * 6)
      temp.scale.set((1 - k) * 1.43, (1 - k) * 2.48, (1 - k) * 1.43)
      temp.updateMatrix()
      burst.setMatrixAt(i, temp.matrix)
    }
    burst.instanceMatrix.needsUpdate = true
  }
}
