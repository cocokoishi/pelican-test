import { T, V, mesh } from '../shape.js'
import { ease } from './course.js'

// Sample the world-space tip of the outer primary. Each sample keeps its
// downrange distance, so older vortices are left behind as the bird advances.
function ribbon(parent, color) {
  const n = 45
  const vertices = new T.BufferAttribute(new Float32Array(6 * n), 3)
  const opacity = new T.BufferAttribute(new Float32Array(2 * n), 1)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', vertices)
  geometry.setAttribute('strength', opacity)
  const indices = []
  for (let j = 0; j < n - 1; j++) {
    const a = 2 * j
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
  }
  geometry.setIndex(indices)
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: { tint: { value: new T.Color(color) } },
    vertexShader: `
    attribute float strength;
    varying float a;
    void main(){a=strength;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
    varying float a;
    uniform vec3 tint;
    void main(){gl_FragColor=vec4(tint,a);
     #include <colorspace_fragment>
    }`,
  })
  const m = mesh(parent, geometry, mat)
  m.frustumCulled = m.castShadow = m.receiveShadow = false
  const history = []
  return (f, tip) => {
    const prev = history[0]
    if (!f || !tip || f.spread < 0.8 || (prev && f.t - prev.t > 0.38) || (prev && f.t < prev.t)) {
      m.visible = false
      history.length = 0
      return
    }
    if (!prev || f.t - prev.t > 1 / 100) {
      history.unshift({ p: tip.localToWorld(V(0, 0, 0.98)), t: f.t })
      if (history.length > n) history.pop()
    }
    m.visible = history.length >= 2
    const alpha = ease(0.8, 1, f.spread)
    geometry.setDrawRange(0, Math.max(0, (history.length - 1) * 6))
    for (let j = 0; j < history.length; j++) {
      const last = history[j],
        age = f.t - last.t
      const k = 1 - ease(0.04, 0.56, age),
        width = 0.009 + 0.036 * k
      const p = last.p
      for (let b = 0; b < 2; b++) {
        vertices.setXYZ(
          2 * j + b,
          p.x - age * f.path.speed,
          p.y + (b ? 0.5 : -0.5) * width,
          p.z + (b ? 1 : -1) * width,
        )
        opacity.setX(2 * j + b, k * alpha * 0.63)
      }
    }
    vertices.needsUpdate = opacity.needsUpdate = true
  }
}
export function contrails(scene, rider) {
  const streaks = [ribbon(scene, 0xfff0b7), ribbon(scene, 0xfff0b7)]
  let ends
  return (f) => {
    if (f?.spread > 0.8 && !ends) {
      ends = []
      rider.traverse((m) => {
        if (m.name === 'primary-tip') ends.push(m)
      })
    }
    streaks.forEach((fn, i) => fn(f, ends?.[i]))
  }
}
