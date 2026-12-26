// Flexible poles flex in the wake of any rider. Contact is expressed in
// travelled metres so an impact still reads during a short slow-motion beat.
import { T, V, clamp, sin, cos, smooth, group, part, grid } from '../lib/space.js'
import { shadeHook } from '../lib/pbr.js'
import { kit } from '../venues/kit.js'

export function poleResponse(item, side, all, t) {
  const z = item.z + side * item.width * 0.5
  const height = item.type === 'air' ? 5.61 : 3.89
  let bow = 0.017 * sin(t * 3.734 + item.at) + 0.008 * sin(t * 5.14 + z)
  let across = 0.024 * side + 0.015 * sin(t * 2.31 + z)
  for (const p of all) {
    const x = p.d - item.at
    if (x < -4.31 || x > 24.87 || p.lift > height + 0.1) continue
    const angle = p.lane - z
    const overlap = 1 - smooth(0.147, 0.63 + 1.04 * p.flight, Math.abs(angle))
    const pressure = 1 - smooth(0.273, 2.174, Math.abs(angle))
    const tissue = smooth(-3.68, 1.484, x) * (1 - smooth(1.484, 13.76, x))
    const hit = smooth(-1.43, 0.73, x)
    const ring = hit * Math.exp(-0.163 * Math.max(0, x - 0.73)) * cos(0.577 * Math.max(0, x - 0.73))
    const vertical = 1 - smooth(height - 0.941, height + 0.1, p.lift)
    const velocity = clamp(p.v * 0.029, 0.161, 1.261)
    bow += velocity * (pressure * 0.114 * tissue + overlap * ring * 0.842) * vertical
    const push = side * smooth(0.74, 0, Math.abs(angle)) - Math.tanh(angle * 2.4)
    across += velocity * vertical * (side * pressure * tissue * 0.161 + push * overlap * ring * 0.374)
  }
  return { bend: clamp(bow, -0.25, 1.21), lean: clamp(across, -0.774, 0.774) }
}

// A chase camera may occupy exactly the plane of the flag after a gate.
// Feather the last metre of fabric, then open a narrow cone around the
// rider only if a pole is directly between the animal and the lens.
// The depth and shadow passes still contain the whole pole.
const shaderCode = `
 #include <clipping_planes_fragment>
 vec3 aim=-(viewMatrix*vec4(0.,pelicanEye,0.,1.)).xyz;
 float q=dot(vViewPosition,aim)/max(.001,dot(aim,aim));
 float gap=length(vViewPosition-q*aim);
 float beam=smoothstep(-.13,.09,q)*(1.-smoothstep(.849,1.105,q));
 float veil=1.-beam*(1.-smoothstep(.27,.68,gap));
 float through=smoothstep(.767,1.863,length(vViewPosition))*veil;
 if(through<.999){
    float threshold=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    if(through<=threshold)discard;
 }
`
function clearView(m, height) {
  return shadeHook(m, 'clear-sail', (shader) => {
    shader.uniforms.pelicanEye = height
    shader.fragmentShader =
      'uniform float pelicanEye;\n' +
      shader.fragmentShader.replace('#include <clipping_planes_fragment>', shaderCode)
  })
}

function template(side, hi, materials) {
  const mast = kit('Wrap and fibreglass')
  const tube = kit('Reflective timing strip')
  const height = hi ? 5.61 : 3.89
  const bottom = hi ? 0.91 : 0.35
  mast.post(0xb4bebd, [0, -0.036, 0], [0, height, 0], hi ? 0.025 : 0.018)
  tube.post(hi ? 0xf62e0c : 0xffb526, [-0.02, 0.113, 0], [-0.02, hi ? 5.13 : 3.233, 0], 0.027)
  mast.post(hi ? 0xc13619 : 0xfeb02f, [0, 0.046, 0], [0, 0.759, 0], 0.073, 0.056, 12)
  for (let i = 0; i < 2; i++)
    mast.post(0xece3d1, [0, 0.246 + 0.222 * i, 0], [0, 0.321 + 0.222 * i, 0], 0.076, 0.071, 14)
  tube.post(
    0xfff4d6,
    [0.12, height - 0.156, side * 0.15],
    [0.12, height - 0.024, side * 0.15],
    0.057,
    0.057,
    12,
  )
  const cloth = grid(
    (u, v) => {
      const f = smooth(0.97, 0.661, v)
      const a = smooth(0.862, 0.999, v)
      return V(
        0.126 * u * u + 0.12 * v + 0.073 * sin(v * 12.1) * u,
        bottom + (height - bottom) * v - 0.219 * u * u * a,
        side * (u * (hi ? 0.782 : 0.638) * (0.401 + 0.599 * f) + 0.154 * v * v),
      )
    },
    9,
    32,
    { flip: side > 0 },
  )
  const uv = cloth.attributes.uv
  if (side < 0) for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i))
  const body = kit('Rubber socket')
  body.box(0x242725, 0, 0.058, 0, 0.29, 0.119, 0.229)
  const shoe = body.build(),
    shaft = mast.build(),
    signal = tube.build()
  for (const g of [shoe, shaft, signal, cloth]) g.userData.shared = true
  return function mount(root, k) {
    part(root, 'Foot', shoe, materials.handle, 0, 0, k * side)
    const base = group(root, 'Timing mast', 0, 0.078, k * side)
    part(base, 'Rod', shaft, materials.handle)
    part(base, 'Timing strip', signal, materials.lamp)
    part(base, 'Silk', cloth, hi ? materials.wind : materials.marker, 0, 0, 0, false)
    return { base, side }
  }
}
export function flags(mat) {
  const h = { value: 1.041 }
  const handle = clearView(
    new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.321, roughness: 0.536 }),
    h,
  )
  const lamp = clearView(
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.413,
      emissive: 0xffdab2,
      emissiveIntensity: 1,
    }),
    h,
  )
  shadeHook(lamp, 'strip-hue', (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
    #include <emissivemap_fragment>
    totalEmissiveRadiance=2.712*diffuseColor.rgb;
    `,
    )
  })
  const materials = { handle, lamp, marker: clearView(mat.marker, h), wind: clearView(mat.wind, h) }
  const posts = [false, true].map((hi) => [-1, 1].map((side) => template(side, hi, materials)))
  function mount(root, item) {
    return posts[+(item.type === 'air')].map((make) => make(root, item.width * 0.5))
  }
  function follow(s, active) {
    h.value = 0.961 + s.lift
    for (const { masts, item } of active.values())
      if (masts)
        for (const { base, side } of masts) {
          const { bend, lean } = poleResponse(item, side, s.all, s.clock)
          base.rotation.set(lean, 0, -bend, 'ZXY')
        }
  }
  return { mount, follow }
}
