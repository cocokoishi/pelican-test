import { T, V, TAU, cos, sin, smooth, abs, geometry, group, part, wire } from '../lib/space.js'
import { batch } from '../lib/batch.js'
import { radius } from './fit.js'
import { face, rivet, ferrule } from './machine.js'

export const count = 36,
  step = TAU / count
export const wireRadius = 0.001033
export const hubPlate = 0.02984

// Each flange takes alternate rim holes. Half the elbows exit on the near
// side of their flange and half on the far side. Three-cross tangential
// lacing leaves room for the valve in the gap between two parallel spokes.
export function lace(i, width, offset) {
  const side = i % 2 ? 1 : -1
  const trailing = Math.floor(i / 2) % 2 ? 1 : -1
  const pin = (i + 0.5) * step + offset
  const exit = pin + 6 * step * trailing
  const index = (i + 6 * trailing + count) % count
  const nipple = V(0.29033 * cos(exit), 0.29033 * sin(exit), 0.0025 * side)
  const elbow = V(hubPlate * cos(pin), hubPlate * sin(pin), side * width)
  const start = elbow.clone()
  start.z += side * trailing * 0.00297
  const bend = start.clone().lerp(nipple, 0.168)
  bend.z -= side * trailing * 0.00227
  return { elbow, start, bend, nipple, index, pin, side, trailing }
}

// A rolling wire covers an arc during the exposure. The two sides of a
// ribbon follow the travel of its endpoints. Its opacity is the overlap
// of the wire's projected diameter with that arc, integrated over time.
// At a stop we show the actual round wire and the J-bend at its hub.
function sweptWires(parent, spans, source) {
  const positions = [],
    normals = [],
    uv = [],
    tri = []
  for (const { start, bend, nipple } of spans) {
    const pts = [start, bend, nipple]
    const head = positions.length / 3
    for (let i = 0; i < 3; i++) {
      const tangent = pts[Math.min(2, i + 1)]
        .clone()
        .sub(pts[Math.max(0, i - 1)])
        .normalize()
      for (const s of [-1, 1]) {
        positions.push(...pts[i])
        normals.push(...tangent)
        uv.push(i * 0.5, s)
      }
      if (i === 2) continue
      const a = head + i * 2
      tri.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
    }
  }
  const g = geometry(positions, tri, uv, null, normals)
  const beta = { value: 0 }
  const shade = source.clone()
  shade.transparent = true
  shade.depthWrite = false
  shade.side = T.DoubleSide
  shade.forceSinglePass = true
  shade.customProgramCacheKey = () => 'spoke-shutter'
  shade.onBeforeCompile = (shader) => {
    shader.uniforms.shutterArc = beta
    const header = 'varying vec2 vExposure;\n'
    shader.vertexShader =
      header +
      'uniform float shutterArc;\n' +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
    #include <beginnormal_vertex>
    const float gauge=${wireRadius.toFixed(7)};
    vec3 toCamera=-(modelViewMatrix*vec4(position,1.)).xyz;
    vec3 sight=normalize((vec4(toCamera,0.)*modelViewMatrix).xyz);
    vec3 lateral=normalize(cross(sight,normal));
    vec3 velocity=vec3(-position.y,position.x,0.);
    float slope=dot(velocity,lateral);
    float spread=abs(slope)*shutterArc;
    float timeout=uv.y*shutterArc*(slope<0.?-1.:1.);
    vec3 swing=position+velocity*timeout-vec3(position.xy,0.)*.5*timeout*timeout;
    vExposure=vec2(uv.y,spread/gauge);
    objectNormal=normalize(cross(normal,lateral)+.104*uv.y*lateral);
  `,
        )
        .replace('#include <begin_vertex>', 'vec3 transformed=swing+lateral*uv.y*gauge;')
    shader.fragmentShader =
      header +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    float sigma=max(vExposure.y,.001);
    float coverage=(1.-abs(vExposure.x))*(1.+sigma)/(2.*sigma);
    diffuseColor.a*=clamp(coverage,0.,min(1.,1./sigma));
  `,
      )
  }
  const ribbons = part(parent, 'Spokes in motion', g, shade, 0, 0, 0, false)
  ribbons.renderOrder = 3
  return { beta, ribbons, shade }
}
export function wheelLacing(parent, m, width, offset = 0) {
  const raw = group(parent, 'Round spokes')
  raw.userData.keep = true
  const wireMaterial = m.spokes.clone()
  wireMaterial.transparent = true
  wireMaterial.depthWrite = false
  const spans = []
  for (let i = 0; i < count; i++) {
    const span = lace(i, width, offset)
    spans.push(span)
    const { start, bend, elbow, nipple, side, trailing } = span
    const lead = start.clone().lerp(bend, 0.033)
    wire(raw, 'Drawn steel wire', wireMaterial, [lead, bend, nipple], wireRadius, 9, 5)
    const inner = elbow.clone()
    inner.z += side * trailing * 0.00193
    const turn = start.clone().lerp(bend, 0.011)
    wire(parent, 'J-bend', m.alloy, [elbow, inner, turn, lead], wireRadius, 8, 7)
    const seat = elbow.clone()
    seat.z -= side * trailing * 0.00167
    rivet(parent, m.nickel, seat, [0, 0, -side * trailing], 0.00213)
    const axis = nipple.clone().sub(bend).normalize()
    const socket = ferrule(
      parent,
      'Spoke nipple',
      i % 4 === 0 ? m.brass : m.alloy,
      -0.0109,
      0.0116,
      0.00181,
      0.00234,
      0.00043,
      10,
    )
    socket.position.copy(nipple)
    face(socket, axis)
  }
  for (const node of batch(raw)) node.renderOrder = 2
  const { ribbons, beta, shade } = sweptWires(parent, spans, m.spokes)
  ribbons.userData.keep = true
  return (speed) => {
    const v = abs(speed)
    const mix = smooth(0.237, 1.437, v)
    beta.value = Math.min(0.164, v / (2 * radius * 235))
    shade.opacity = 0.971 * mix
    wireMaterial.opacity = 1 - mix
    wireMaterial.depthWrite = mix < 0.049
    raw.visible = mix < 0.999
    ribbons.visible = mix > 0.001
  }
}
