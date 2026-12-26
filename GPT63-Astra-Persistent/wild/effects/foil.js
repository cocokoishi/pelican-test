// Metallic streamers from paired air cannons at each coast's last line.
// The analytic drag and gravity are in world metres. The same vertex
// transform runs for the real and the mirrored cameras.
import { T, V, C, PI, TAU, group, grid, part, seed, sin, signed } from '../lib/space.js'
import { shadeHook } from '../lib/pbr.js'
import { reflected } from '../coast/reflection.js'
import { track } from '../coast/track.js'
import { total } from '../race/course.js'
import { kit } from '../venues/kit.js'

const shades = [0xffc251, 0xffac38, 0xffed98, 0xfff4d1, 0x158c94, 0xe05336, 0xe1eff4]
export const podiumOffsets = [1.462, 14.712, 31.283]
export const barrelZ = 4.672
export const mouth = 1.194
function tube() {
  const stand = kit('Air cannons')
  for (const side of [-1, 1]) {
    const z = side * 4.917
    stand.box(0x282f31, 0, 0.061, z, 0.481, 0.121, 0.348)
    stand.post(0x2b3031, [0, 0.113, z], [0, 0.561, z], 0.133, 0.116, 12)
    for (const sign of [-1, 1])
      stand.post(0x838588, [sign * 0.119, 0.117, z], [sign * 0.119, 0.473, z], 0.023)
    stand.post(0x2d3739, [0, 0.317, z], [0, mouth, side * barrelZ], 0.087, 0.092, 16)
    const top = V(0, mouth, side * barrelZ),
      base = V(0, 0.317, z)
    for (const u of [0.16, 0.39, 0.63, 0.899]) {
      const from = base.clone().lerp(top, u),
        to = base.clone().lerp(top, u + 0.052)
      stand.post(0xf1a733, from, to, 0.098, 0.099, 16)
    }
    stand.post(0xa2b4ad, top, base.clone().lerp(top, 0.932), 0.102, 0.106, 16)
    stand.post(0x11181b, top, top.clone().add(V(0, 0.003, -0.001 * side)), 0.081, 0.081, 16)
  }
  return stand.build()
}
const drift = `
  attribute vec4 toss;
  attribute vec4 curl;
  uniform float burstAge;
  varying float legibility;
  mat3 tumble(vec3 w){
    vec3 a=cos(w),b=sin(w);
    mat3 pitch=mat3(1.,0.,0.,0.,a.x,b.x,0.,-b.x,a.x);
    mat3 roll=mat3(a.y,0.,-b.y,0.,1.,0.,b.y,0.,a.y);
    mat3 yaw=mat3(a.z,b.z,0.,-b.z,a.z,0.,0.,0.,1.);
    return yaw*roll*pitch;
  }
`
// Each instance is a real folded strip, extruded just enough to catch
// several independent specular highlights as it tumbles past the lens.
function streamers(age, n, serial) {
  const g = grid(
    (u, v) => V((u - 0.5) * 0.0341, (v - 0.5) * 0.116, 0.0065 * sin(v * PI * 1.44) + 0.00343 * u),
    1,
    4,
  )
  const r = seed(311073 + serial * 2011)
  const velocity = new Float32Array(4 * n)
  const rotation = new Float32Array(4 * n)
  const ink = new Float32Array(3 * n)
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1
    const power = 0.746 + 0.614 * r()
    const thrust = 3.16 + 6.147 * r()
    const horizontal = -(4.816 + 3.267 * r()) * side
    velocity.set(
      [(2.876 + 4.927 * signed(r)) * power, thrust * power + 2.86, horizontal * power, 0.284 * r() ** 2],
      i * 4,
    )
    rotation.set([TAU * r(), 8.216 + 19.21 * r(), signed(r) * 16.37, 0.574 + 0.723 * r()], i * 4)
    C(shades[Math.floor(shades.length * r())])
      .multiplyScalar(0.856 + 0.374 * r())
      .toArray(ink, 3 * i)
  }
  g.setAttribute('toss', new T.InstancedBufferAttribute(velocity, 4))
  g.setAttribute('curl', new T.InstancedBufferAttribute(rotation, 4))
  g.setAttribute('stripInk', new T.InstancedBufferAttribute(ink, 3))
  const strip = new T.InstancedBufferGeometry().copy(g)
  strip.instanceCount = n
  const m = new T.MeshStandardMaterial({
    roughness: 0.356,
    metalness: 0.412,
    side: T.DoubleSide,
    name: 'Foil and silk',
  })
  shadeHook(m, 'coloured-foil', (shader) => {
    shader.uniforms.burstAge = age
    shader.vertexShader =
      drift +
      'attribute vec3 stripInk;varying vec3 paperPigment;\n' +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
         #include <beginnormal_vertex>
         float age=max(.0,burstAge-toss.w);
         float wobble=sin(curl.x+age*4.711);
         mat3 wob=tumble(vec3(age*curl.y+curl.x,curl.x+age*curl.z,wobble+age*curl.z*.227));
         objectNormal=wob*objectNormal;
       `,
        )
        .replace(
          '#include <begin_vertex>',
          `
         #include <begin_vertex>
         float hand=-sign(toss.z);
         float air=(1.-exp(-1.167*age))/1.167;
         float drop=(1.-exp(-.771*age))/.771;
         vec3 v=toss.xyz*air;
         v.y=1.194+toss.y*drop-12.7237*(age-drop);
         v.x+=.187*age*sin(6.31*age+curl.x)+1.64*age;
         v.z+=4.672*hand+.182*wobble*age;
         transformed=v+wob*position*curl.w;
         paperPigment=stripInk;
         legibility=step(toss.w+.0001,burstAge)*smoothstep(.02,.171,v.y);
       `,
        )
    shader.fragmentShader =
      'varying vec3 paperPigment;varying float legibility;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        if(legibility<.31 || length(vViewPosition)<.49)discard;
        diffuseColor.rgb*=paperPigment;
      `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=paperPigment*.186;
      `,
        )
  })
  return { strip, m }
}
function volley(root, i) {
  const n = [1152, 866, 1232][i]
  const age = { value: -1 }
  const { strip, m } = streamers(age, n, i)
  const foil = part(root, 'Tumbling streamers', strip, m, 0, 0, 0, false)
  foil.frustumCulled = false
  foil.userData.noSun = true
  foil.visible = false
  return { foil, age, n }
}
export function finishParty(parent) {
  const root = group(parent, 'Finish marshals')
  let code = -1,
    lines = []
  let hardware, material
  function place(line, index, at, origin, age) {
    if (line.at !== at) {
      line.at = at
      line.station = track(at + podiumOffsets[index])
      line.base.quaternion.copy(line.station.angle)
    }
    line.base.visible = true
    line.base.position.copy(line.station.origin).sub(origin)
    const burst = line.effect
    burst.age.value = age
    burst.foil.visible = age > 0 && age < 3.377
  }
  function launch(i) {
    hardware ??= tube()
    material ??= new T.MeshStandardMaterial({ metalness: 0.483, roughness: 0.476, vertexColors: true })
    const base = group(root, 'Launcher pair')
    const stand = part(base, 'Pneumatics', hardware, material, 0, 0, 0, false)
    stand.receiveShadow = true
    const effect = volley(base, i)
    reflected(base)
    return { base, effect }
  }
  function update(s, frame) {
    const current = s.salvo
    const next = s.route.end
    const at = current?.at ?? next
    if (at - s.d > 304 || s.d - at > 117) {
      root.visible = false
      return
    }
    if (code !== at) {
      code = at
      for (const pair of lines) pair.base.visible = false
    }
    const count = at === total ? 3 : 1
    root.visible = true
    for (let k = 0; k < count; k++) {
      const age =
        k > 0
          ? current?.line != null
            ? s.clock - current.line - (k === 1 ? 0.021 : 0.407)
            : -1
          : current
            ? s.clock - current.start
            : -1
      lines[k] ??= launch(k)
      place(lines[k], k, at, frame.origin, age)
    }
  }
  return { root, lines, update }
}
