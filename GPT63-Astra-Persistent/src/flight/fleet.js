import { T, group, box, mesh, rod, egg } from '../shape.js'
import { round, batch } from '../scenery.js'
import { model } from '../pilots.js'
import { ease } from './course.js'

const ivory = 0xfff3ce,
  scarlet = 0xf44c25,
  teal = 0x056e87,
  navy = 0x102c4b,
  yellow = 0xffbf35
function stripe(parent, c, a, b, scale = 1) {
  // A band following the hull meridian: longitudinal angle from the pole.
  const geo = new T.SphereGeometry(1, 40, 10, 0, Math.PI * 2, Math.acos(b), Math.acos(a) - Math.acos(b))
  const patch = mesh(parent, geo, c)
  patch.scale.set(1.86 * scale, 5.125 * scale, 1.86 * scale)
  patch.rotation.z = -Math.PI / 2
}
function airship(scene) {
  const root = group(scene),
    hull = group(root)
  const swatches = [
    [-1, scarlet],
    [-0.744, ivory],
    [-0.62, teal],
    [-0.56, ivory],
    [-0.38, scarlet],
    [0.38, ivory],
    [0.56, teal],
    [0.62, ivory],
    [0.83, scarlet],
    [1],
  ]
  for (let j = 0; j < swatches.length - 1; j++)
    stripe(hull, swatches[j][1], swatches[j][0], swatches[j + 1][0])
  for (const side of [-1, 1]) {
    // Gold winged mail insignia on both sides.
    const badge = group(hull, 0, 0, 1.841 * side)
    badge.rotation.y = side === 1 ? 0 : Math.PI
    box(badge, ivory, 0, 0, 0, 1.427, 0.925, 0.115)
    for (const s of [-1, 1]) {
      rod(badge, scarlet, [s * 0.696, 0.451, 0.066], [0, -0.063, 0.066], 0.037)
      for (let i = 0; i < 3; i++)
        round(
          badge,
          yellow,
          s * (0.996 - 0.09 * i),
          0.292 - 0.207 * i,
          -0.012,
          0.395 - 0.079 * i,
          0.081,
          0.072,
          s * 0.244,
        )
    }
    for (let j of [-1, 1]) {
      rod(hull, navy, [1.69 * j, -1.361, side * 0.91], [1.063 * j, -2.205, side * 0.465], 0.036)
      const tail = group(hull, -4.221, 0, 0)
      tail.rotation.x = j === 1 ? Math.PI * 0.5 : 0
      round(tail, scarlet, 0.057, 1.159 * side, 0, 0.673, 1.165, 0.123, 0.41 * side)
      round(tail, ivory, 0.06, 1.176 * side, 0, 0.505, 0.949, 0.138, 0.41 * side)
    }
    const prow = group(hull, 0, -2.253, side * 0.481)
    for (let k = -2; k <= 2; k++) {
      box(prow, ivory, 0.457 * k, 0, 0, 0.39, 0.396, 0.123)
      box(prow, 0x1d6082, 0.457 * k, 0, side * 0.015, 0.33, 0.31, 0.152)
      box(prow, 0x9adffd, 0.457 * k - 0.036, 0.035, side * 0.093, 0.141, 0.037, 0.008).rotation.z = 0.61
    }
  }
  egg(hull, navy, 0, -2.512, 0, 1.683, 0.552, 0.641)
  box(hull, scarlet, 0, -1.99, 0, 2.74, 0.153, 1.19)
  egg(hull, yellow, 1.457, -2.498, 0, 0.239, 0.241, 0.272)
  const prop = group(root, -1.925, -2.437)
  for (let i = 0; i < 3; i++) {
    const arm = group(prop)
    arm.rotation.x = (i * 2 * Math.PI) / 3
    round(arm, teal, 0, 0.494, 0, 0.078, 0.592, 0.124)
    round(arm, yellow, 0, 0.979, 0, 0.069, 0.084, 0.091)
  }
  rod(hull, navy, [-2.053, -2.437, 0], [-1.427, -2.437, 0], 0.109)
  round(prop, yellow, -0.034, 0, 0, 0.159, 0.159, 0.159)
  batch(prop)
  batch(hull)
  return { root, prop }
}
function cluster() {
  const g = new T.Group()
  const points = [
    [-0.25, 0.176, 0, 1.15],
    [0.875, 0.21, 0.283, 0.713],
    [1.635, 0.08, 0.25, 0.453],
    [-1.49, -0.122, 0.295, 0.576],
    [-1.079, 0.157, -0.214, 0.893],
  ]
  for (const [x, y, z, r] of points) round(g, 0xfffdfb, x, y, z, r * 1.237, r, r)
  round(g, 0xf9fbff, 0, -0.312, 0.155, 2.206, 0.443, 1.127)
  batch(g)
  return g
}
function mailFloat(parent, c) {
  const g = group(parent)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    round(g, i % 2 ? c : ivory, Math.cos(a) * 0.847, 0, Math.sin(a) * 0.847, 0.477, 1.405, 0.477)
  }
  const skirt = mesh(g, new T.CylinderGeometry(1.148, 0.378, 1.103, 12), c, 0, -1.086)
  skirt.rotation.y = Math.PI / 12
  for (let j of [-1, 1])
    for (let k of [-1, 1])
      rod(g, navy, [0.247 * j, -1.56, 0.247 * k], [0.298 * j, -2.291, 0.298 * k], 0.026)
  box(g, 0xb66b36, 0, -2.441, 0, 0.73, 0.562, 0.739)
  box(g, navy, 0, -2.163, 0, 0.76, 0.078, 0.78)
  round(g, yellow, 0, -1.798, 0, 0.091, 0.231, 0.087)
  batch(g)
  return g
}
export function fleet(scene) {
  const craft = airship(scene)
  const formation = group(scene)
  const cloud = cluster()
  const clouds = Array.from({ length: 18 }, (_, i) => {
    const w = cloud.clone()
    formation.add(w)
    w.scale.setScalar(1.387 + 0.605 * Math.cos(i * 2.34))
    w.rotation.y = i * 2.33
    return w
  })
  const balloons = [scarlet, teal, yellow, 0xe87fbc].map((c, i) => {
    const b = mailFloat(formation, c)
    b.scale.setScalar(1.153 + 0.202 * i)
    return b
  })
  const escorts = new Map()
  return (s, t) => {
    const { root, prop } = craft
    const local = s.local / 6
    formation.visible = !!s.flight
    root.visible = !!s.flight
    if (!s.flight) {
      // A brief flypast at the start, middle and end of each postal leg.
      const visit = [14, 213, 446].findIndex((q) => Math.abs(q - local) < 14)
      root.visible = visit >= 0
      if (!root.visible) return
      const d = local - [14, 213, 446][visit]
      root.rotation.set(0, -0.305, 0.036 * Math.sin(t * 1.4))
      const size = 0.512 + 0.047 * (s.route.i % 3)
      root.scale.setScalar(size * ease(14, 10, Math.abs(d)))
      root.position.set(-7.31 - d * 2.33, 4.292 + 0.244 * Math.sin(t * 0.719), -14)
      prop.rotation.x = t * 9.764
      return
    }
    const f = s.run
    prop.rotation.x = t * 11.42
    const pass = Math.floor((t + 5) / 23)
    const side = pass % 2 ? 1 : -1
    const x = 88 - ((t + 5) % 23) * 5.06
    root.position.set(x, 14.894 + 2.647 * Math.sin(t * 0.349), side * (18.214 + 3.107 * Math.sin(t * 0.49)))
    root.rotation.set(0.057 * Math.cos(t), side * 1.089, 0.046 * Math.sin(t * 0.931))
    root.scale.setScalar(1.46 * ease(88, 64, x) * ease(-28, -17, x))
    for (let j = 0; j < clouds.length; j++) {
      const g = clouds[j],
        x = 99 - ((s.d * 0.841 + j * 31.791) % 136)
      g.position.set(
        x,
        6.57 + 5.46 * Math.sin(j * 1.5 + 1.72) + 0.76 * Math.cos(t * 0.51 + j),
        (j % 2 ? 1 : -1) * (18.7 + ((j * 7.13) % 23)),
      )
      const gap = g.position.distanceTo(root.position)
      const size = (1.387 + 0.605 * Math.cos(j * 2.34)) * ease(5.8, 11, gap)
      g.scale.setScalar(size)
    }
    for (let j = 0; j < balloons.length; j++) {
      const x = 122 - ((s.d * 0.517 + j * 42.664 + 75) % 172)
      balloons[j].position.set(
        x,
        12.374 + 6.017 * Math.sin(j * 4.76 + t * 0.368),
        (j % 2 ? 1 : -1) * (20 + j * 3.77),
      )
      balloons[j].rotation.x = 0.094 * Math.sin(j * 2.12 + t * 0.595)
    }
    for (const escort of escorts.values()) escort.visible = false
    // A familiar pilot flies alongside mid-course, staying clear of the scoring corridor.
    if (f && Math.abs(f.t - f.path.last * 0.56) < 9) {
      const i = s.route.region
      if (!escorts.has(i)) escorts.set(i, model(formation, i))
      const companion = escorts.get(i),
        v = (f.t - f.path.last * 0.56) / 9
      companion.visible = true
      companion.scale.setScalar(1.51 * ease(1, 0.7, Math.abs(v)))
      companion.position.set(
        3.87 + v ** 3 * 24,
        f.y + 3.67 + 0.21 * Math.sin(t * 3.51),
        f.z + 6.457 + 0.47 * Math.cos(t * 1.95),
      )
      companion.rotation.set(
        0.134 * Math.cos(t * 3),
        1.992 - 0.24 * Math.sin(t * 0.93),
        0.094 * Math.cos(t * 2.689),
      )
    }
  }
}
