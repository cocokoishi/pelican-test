import * as T from 'three'
export { T }
export const V = (...p) => new T.Vector3(...p)
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
const materials = new Map()
export function mat(c) {
  if (c.isMaterial) return c
  if (!materials.has(c)) materials.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.68 }))
  return materials.get(c)
}
export function mesh(p, geo, c, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat(c))
  p.add(m)
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  return m
}
const ballGeo = new T.SphereGeometry(1, 32, 24),
  cube = new T.BoxGeometry(),
  rodGeo = new T.CylinderGeometry(1, 1, 1, 16)
export function egg(p, c, x, y, z, w, h, d, angle = 0) {
  const m = mesh(p, ballGeo, c, x, y, z)
  m.scale.set(w, h, d)
  m.rotation.z = angle
  return m
}
export function box(p, c, x, y, z, w, h, d) {
  const m = mesh(p, cube, c, x, y, z)
  m.scale.set(w, h, d)
  return m
}
const up = V(0, 1, 0)
export function link(m, a, b, r) {
  const dir = V(...b).sub(V(...a))
  m.position.set(...a).addScaledVector(dir, 0.5)
  m.scale.set(r, dir.length(), r)
  m.quaternion.setFromUnitVectors(up, dir.normalize())
  return m
}
export function rod(p, c, a, b, r) {
  return link(mesh(p, rodGeo, c), a, b, r)
}
export function ring(p, c, x, y, z, r, t) {
  return mesh(p, new T.TorusGeometry(r, t, 12, 80), c, x, y, z)
}
export function tube(p, c, points, r) {
  return mesh(
    p,
    new T.TubeGeometry(new T.CatmullRomCurve3(points.map((a) => V(...a))), points.length * 6, r, 12),
    c,
  )
}
// Smooth elliptical sections along the x axis. Each section is [x,y,z,height radius,width radius].
export function loft(p, c, sections) {
  const curve = (i) =>
    new T.CatmullRomCurve3(
      sections.map((s) => V(s[i], s[i + 1], s[i + 2] ?? 0)),
      false,
      'catmullrom',
      0.45,
    )
  const centers = curve(0),
    sizes = curve(3),
    vertices = [],
    indices = [],
    n = 32,
    k = 6 * (sections.length - 1)
  for (let i = 0; i <= k; i++) {
    const a = centers.getPoint(i / k),
      b = sizes.getPoint(i / k)
    for (let j = 0; j < n; j++) {
      const t = (j * 2 * Math.PI) / n
      vertices.push(a.x, a.y + b.x * Math.cos(t), a.z + b.y * Math.sin(t))
      if (i < k) {
        const u = i * n + j,
          v = i * n + ((j + 1) % n)
        indices.push(u, v, u + n, v, v + n, u + n)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return mesh(p, geo, c)
}

// Only call this for rigid children. The wheel, crank, feet and head move
// as parent groups, so their individual fasteners can share one draw call.
export function instanceDetails(root, includeRoot = true) {
  const parents = []
  root.traverse((parent) => {
    if (parent.isGroup && (parent !== root || includeRoot)) parents.push(parent)
  })
  for (const parent of parents) {
    const sets = new Map()
    for (const m of parent.children) {
      if (
        !m.isMesh ||
        m.name ||
        !m.visible ||
        m.children.length ||
        m.isInstancedMesh ||
        m.material.transparent ||
        m.scale.x * m.scale.y * m.scale.z <= 0
      )
        continue
      const key = [m.geometry.id, m.material.id, +m.castShadow, +m.receiveShadow, m.renderOrder].join('/')
      if (!sets.has(key)) sets.set(key, [])
      sets.get(key).push(m)
    }
    for (const parts of sets.values()) {
      if (parts.length < 2) continue
      const m = parts[0],
        draw = new T.InstancedMesh(m.geometry, m.material, parts.length)
      draw.castShadow = m.castShadow
      draw.receiveShadow = m.receiveShadow
      draw.renderOrder = m.renderOrder
      parts.forEach((child, i) => {
        child.updateMatrix()
        draw.setMatrixAt(i, child.matrix)
        parent.remove(child)
      })
      parent.add(draw)
    }
  }
}
