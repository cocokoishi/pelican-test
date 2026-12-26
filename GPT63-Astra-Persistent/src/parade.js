import { curvature } from './terrain.js'
import { T, group, rod, mesh } from './shape.js'
import { batch, round } from './scenery.js'
// Short arrival procession. Pennants pass above both sides of the rider.
export function parade(scene) {
  const root = group(scene),
    gate = group(root)
  const colors = [0xff4421, 0xffb916, 0xffeee6, 0x00aca2, 0x387ad1]
  for (let side of [-1, 1]) {
    rod(gate, 0x195374, [0, 0, 2.346 * side], [0, 6.93, 2.346 * side], 0.049)
    round(gate, 0xffbf2a, 0, 6.931, side * 2.346, 0.125, 0.126, 0.127)
  }
  const point = (z) => [0, 5.905 + 0.146 * z * z, z]
  for (let i = 0; i < 15; i++) {
    const z = -2.325 + i * 0.31
    rod(gate, 0x3b4a4a, point(z), point(z + 0.31), 0.016)
    const flag = new T.BufferGeometry()
    const [, y, k] = point(z + 0.155)
    flag.setAttribute(
      'position',
      new T.Float32BufferAttribute([...point(z), ...point(z + 0.301), -0.116, y - 0.378, k], 3),
    )
    flag.computeVertexNormals()
    mesh(gate, flag, colors[i % colors.length])
  }
  batch(gate)
  const portals = Array.from({ length: 6 }, () => {
    const g = gate.clone()
    root.add(g)
    return g
  })
  const ribbons = new T.InstancedMesh(
    new T.PlaneGeometry(0.052, 0.126),
    new T.MeshLambertMaterial({ side: T.DoubleSide }),
    320,
  )
  const tmp = new T.Object3D()
  for (let i = 0; i < ribbons.count; i++) ribbons.setColorAt(i, new T.Color(colors[i % 5]))
  ribbons.frustumCulled = false
  root.add(ribbons)
  const display = group(root)
  const bursts = []
  for (let j = 0; j < 4; j++) {
    const pos = new Float32Array(156 * 3)
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(pos, 3))
    const sparks = new T.Points(
      geo,
      new T.PointsMaterial({
        color: [0xffd746, 0xff87bf, 0x82ffed, 0xff873c][j],
        size: 0.122,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    sparks.frustumCulled = false
    sparks.position.set([-19.4, 3, -14.7, 5.6][j], [4.9, 5.5, 6.6, 3.8][j], -21 - j)
    display.add(sparks)
    bursts.push(sparks)
  }
  return (s, t) => {
    const remaining = s.flight ? (s.duration - s.flightTime) * s.velocity : 2880 - s.local
    root.visible = !s.retry && remaining < (s.flight ? 85 : 148)
    if (!root.visible) return
    display.visible = s.flight || s.route.i % 3 === 2
    gates(remaining, s.d)
    ribbons.visible = remaining < 92
    if (ribbons.visible)
      for (let i = 0; i < ribbons.count; i++) {
        const x = 8 - ((i * 3.342 + 6 * t) % 16)
        const h = 7 - ((i * 6.319 + t * 2.29) % 8)
        const z = Math.sin(i * 26.452) * 2.33 + 0.54 * Math.sin(t * 2 + i)
        tmp.position.set(x, h, z)
        tmp.rotation.set(i + t * 6, x * 2, t * 4.345 + i)
        tmp.updateMatrix()
        ribbons.setMatrixAt(i, tmp.matrix)
      }
    ribbons.instanceMatrix.needsUpdate = true
    if (display.visible)
      bursts.forEach((m, j) => {
        const f = ((t + j * 0.916) % 3.7) / 3.7
        const p = m.geometry.attributes.position
        const scale = Math.sin((Math.min(1, f * 1.6) * Math.PI) / 2) * 2.2
        m.material.opacity = Math.min(1, (1 - f) * 2.1)
        for (let i = 0; i < p.count; i++) {
          const a = i * 2.4,
            r = scale * (0.52 + 0.5 * Math.sin(i * 6.48))
          p.setXYZ(i, r * Math.cos(a), r * Math.sin(a) - 1.57 * f * f, r * Math.sin(13 * i))
        }
        p.needsUpdate = true
      })
  }
  function gates(rem, d) {
    gate.visible = false
    portals.forEach((m, i) => {
      const x = rem - 105 + i * 18
      m.position.set(x, 0, (curvature(d) * x * x) / Math.sqrt(529 + x * x))
    })
  }
}
