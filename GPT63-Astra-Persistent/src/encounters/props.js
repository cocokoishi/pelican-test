import { T, group, mesh, egg, rod } from '../shape.js'
import { batch, round } from '../scenery.js'
import { ease } from '../flight/course.js'
export const navy = 0x12344e,
  cream = 0xfff5d9,
  coral = 0xff512c,
  honey = 0xffb025,
  ice = 0xabffff,
  sea = -1.13
export const tau = Math.PI * 2
export const phase = (v) => v - Math.floor(v)
export const beat = (x, a, b, r = 1) => ease(a, a + r, x) * ease(b, b - r, x)
export const pass = (t, n = 26) => n * (ease(0, 7, t) - 1 + ease(26, 34, t)) // approach from behind and draw ahead

export function particles(
  root,
  count,
  palette,
  geometry = new T.IcosahedronGeometry(1, 0),
  material = new T.MeshLambertMaterial(),
) {
  const item = new T.Object3D(),
    draw = new T.InstancedMesh(geometry, material, count)
  // An unpopulated InstancedMesh otherwise draws full-size particles at the wheel hub.
  draw.count = 0
  draw.frustumCulled = false
  for (let i = 0; i < count; i++) draw.setColorAt(i, new T.Color(palette[i % palette.length]))
  root.add(draw)
  function put(i, x, y, z, w, h = w, d = w, rz = 0, ry = 0, rx = 0) {
    item.position.set(x, y, z)
    item.scale.set(w, h, d)
    item.rotation.set(rx, ry, rz)
    item.updateMatrix()
    draw.setMatrixAt(i, item.matrix)
  }
  function done(n = count) {
    draw.count = n
    draw.instanceMatrix.needsUpdate = true
  }
  return { put, done, draw }
}
// Reusable paper panels, pennants and fins. Smooth their camber with a
// quadrilateral grid instead of using flat image cutouts.
export function cloth(root, color, point, w = 15, h = 8) {
  const corners = [],
    indices = []
  for (let i = 0; i <= h; i++)
    for (let j = 0; j <= w; j++) {
      const a = i * (w + 1) + j
      corners.push(...point(j / w, i / h))
      if (i < h && j < w) indices.push(a, a + 1, a + w + 1, a + 1, a + w + 2, a + w + 1)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(corners, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return mesh(root, geo, color)
}
export function gaze(root, x, y, z, size = 1) {
  for (const side of [-1, 1]) {
    const g = group(root, x, y, z * side)
    g.scale.setScalar(size)
    egg(g, navy, 0, 0, 0, 0.134, 0.153, 0.066)
    round(g, cream, 0.032, 0.048, 0.06 * side, 0.042, 0.039, 0.019)
  }
}
export function spray(root, n = 78, colors = [0xb4f6ff, 0xeffaff, 0x42cfef]) {
  const drops = particles(root, n, colors)
  return (age, x, z, scale = 1) => {
    for (let j = 0; j < n; j++) {
      const angle = j * 2.4
      const u = age - (j % 13) * 0.014
      const r = 0.61 + u * (0.72 + 1.6 * phase(j * 0.723))
      const lift = u * (3.9 + 2.1 * Math.sin(j * 1.22)) - 4.7 * u * u
      const w = (0.032 + 0.064 * phase(j * 0.61)) * scale * beat(u, 0, 1.28, 0.13)
      drops.put(
        j,
        x + Math.cos(angle) * r * scale,
        sea + lift * scale,
        z + Math.sin(angle) * r * 0.75 * scale,
        w,
        w * (1.2 + Math.max(0, 1 - u) * 0.67),
        w,
      )
    }
    drops.done()
  }
}
export function rainbow(root, x, y, z, r) {
  const bands = group(root, x, y, z)
  const colors = [0xff6250, 0xff9b2f, 0xffe137, 0x5de98b, 0x48d9fc, 0x7696ff, 0xb784ff]
  const shell = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    vertexColors: true,
    side: T.DoubleSide,
    depthWrite: false,
  })
  for (let i = 0; i < colors.length; i++) {
    const a = r * (1 - i * 0.031)
    mesh(bands, new T.RingGeometry(a - 0.032 * r, a, 88, 1, 0, Math.PI), colors[i])
  }
  batch(bands, shell)
  return (k) => {
    bands.visible = k > 0.001
    shell.opacity = 0.675 * k
  }
}
export function flag(g, x, y, z, w, h, color) {
  rod(g, navy, [x, y, z], [x, y + h, z], 0.025)
  const piece = cloth(
    g,
    color,
    (u, v) => [x - u * w, y + h - h * 0.27 * (0.5 * u + v * (1 - u)), z + Math.sin(u * 7) * 0.081],
    10,
    2,
  )
  piece.material = piece.material.clone()
  piece.material.side = T.DoubleSide
  return piece
}

const shade = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  vertexShader:
    'varying vec2 o;void main(){o=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:
    'varying vec2 o;void main(){float k=1.-smoothstep(0.,1.,dot(o,o));gl_FragColor=vec4(.18,.12,.17,.39*k*k);}',
})
export function contact(group, x, y, z, width, depth) {
  const m = mesh(group, new T.PlaneGeometry(width, depth), shade, x, y, z)
  m.rotation.x = -Math.PI * 0.5
  m.castShadow = m.receiveShadow = false
  return m
}
