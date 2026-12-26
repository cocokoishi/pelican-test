import { T, group, mesh, egg, rod, box, ring } from '../shape.js'
import { cone, batch, round } from '../scenery.js'
import { model } from '../pilots.js'
import { swimmer } from './coast.js'
import { navy, cream, coral, ice, honey, phase, particles, contact, pass, gaze } from './props.js'
const snow = 0xebfbff
function pine(g, x, y, z, k) {
  const tree = group(g, x, y, z)
  tree.scale.setScalar(k)
  rod(tree, navy, [0, 0, 0], [0, 1.482, 0], 0.172)
  for (let j = 0; j < 4; j++) {
    const r = 1.234 - j * 0.186,
      h = 1.469 + j * 0.781
    cone(tree, j % 2 ? 0x17546c : 0x0e6573, 0, h, 0, 0.041, r, 1.883, 9)
    cone(tree, snow, 0, h + 0.214, 0, 0.07, r * 0.929, 1.669, 9)
  }
}
export function cabins(root) {
  const slope = group(root)
  for (let j = 0; j < 33; j++) {
    const x = 3.143 * j
    round(slope, snow, x, -0.733, 0, 3.222, 1.927, 4.213)
    pine(slope, x, 0.721, -1.736 + 2.183 * Math.sin(j * 2.4), 0.634 + 0.944 * phase(j * 0.703))
  }
  batch(slope)
  const cable = group(root)
  const altitude = (x) => 5.324 - 0.0381 * x + 0.00211 * x * x
  for (let j = -31; j <= 31; j++) rod(cable, navy, [j, altitude(j), 0], [j + 1, altitude(j + 1), 0], 0.046)
  batch(cable)
  const pods = Array.from({ length: 7 }, (_, i) => {
    const pivot = group(root),
      body = group(pivot)
    const c = [coral, 0xeea107, 0x117a9f][i % 3]
    for (let side of [-1, 1]) {
      rod(body, navy, [0.136 * side, -0.086, 0], [0.774 * side, -1.086, 0], 0.057)
      ring(body, navy, 0.207 * side, 0.104, 0, 0.124, 0.034)
      for (let other of [-1, 1])
        rod(body, c, [1.451 * side, -1.041, 0.772 * other], [1.298 * side, -2.755, 0.751 * other], 0.091)
      box(body, snow, 0.013, -2.32, side * 0.822, 2.966, 0.144, 0.083)
      box(body, c, 0, -1.663, 0.774 * side, 0.106, 1.257, 0.124)
      round(body, 0xffea77, 1.452, -2.616, side * 0.522, 0.129, 0.094, 0.091)
    }
    box(body, c, 0, -2.72, 0, 2.912, 0.787, 1.667)
    box(body, c, 0, -1.068, 0, 3.223, 0.224, 1.874)
    box(body, snow, 0, -0.932, 0, 3.092, 0.201, 1.796)
    box(body, navy, 0, -3.158, 0, 2.72, 0.159, 1.567)
    // Snowflake badge on the carriage.
    for (let j = 0; j < 3; j++)
      box(body, cream, 0, -2.732, 0.851, 0.67, 0.082, 0.057).rotation.z = (j * Math.PI) / 3
    batch(body)
    for (let j = 0; j < 2; j++) {
      const buddy = model(pivot, (i * 2 + j + 2) % 8, false)
      buddy.position.set(j * 1.349 - 0.674, -2.471, 0.382)
      buddy.rotation.y = -0.988
      buddy.scale.setScalar(1.049)
    }
    return pivot
  })
  return (t, act) => {
    const x = 20 - 4.642 * t
    slope.position.set(x, 0, -14.751)
    cable.position.set(0, 9.883 * (1 - Math.min(1, t / 3, (34 - t) / 3)), -8.279)
    pods.forEach((g, i) => {
      const x = (t - 17) * (3.934 + act * 0.415) + i * 14.576 - 46.895
      g.visible = Math.abs(x) < 26
      g.position.set(x, altitude(x) + cable.position.y, -8.279)
      g.rotation.set(0.131 * Math.cos(t + i), -0.139, 0.104 * Math.sin(1.567 * t + i) + 0.069)
    })
  }
}
function penguin(parent, scarf) {
  const g = group(parent)
  const ink = 0x18344c
  const body = group(g)
  egg(body, ink, 0, 1.134, 0, 0.741, 1.123, 0.751)
  egg(body, cream, 0.422, 1.134, 0, 0.412, 0.993, 0.581)
  egg(body, ink, 0.189, 2.116, 0, 0.678, 0.653, 0.664)
  for (let s of [-1, 1]) {
    egg(body, cream, 0.551, 2.085, 0.247 * s, 0.343, 0.462, 0.349)
    egg(body, honey, 0.267, 0.11, s * 0.351, 0.444, 0.119, 0.228)
  }
  egg(body, honey, 0.894, 1.937, 0, 0.321, 0.141, 0.287)
  gaze(body, 0.854, 2.192, 0.295, 1.018)
  ring(body, scarf, 0.071, 1.631, 0, 0.631, 0.137).rotation.x = Math.PI * 0.5
  egg(body, scarf, -0.671, 1.498, 0.292, 0.556, 0.107, 0.146, 0.116)
  cone(body, scarf, 0.189, 2.663, 0, 0.497, 0.626, 0.376, 18)
  round(body, snow, 0.193, 2.972, 0, 0.244, 0.256, 0.265)
  ring(body, snow, 0.189, 2.504, 0, 0.586, 0.079).rotation.x = Math.PI * 0.5
  batch(body)
  const arms = [-1, 1].map((s) => {
    const arm = group(g, 0.083, 1.526, 0.521 * s)
    egg(arm, ink, -0.069, -0.461, 0.247 * s, 0.294, 0.67, 0.14)
    arm.rotation.z = -0.769
    return arm
  })
  return { g, arms }
}
export function skaters(root) {
  const sheet = group(root)
  const mat = 0x85d5ea
  box(sheet, mat, 61, -0.727, 0, 122, 1.028, 8.885)
  box(sheet, snow, 61, -0.142, 0, 122, 0.176, 9.203)
  for (let i = 0; i < 95; i++) {
    const x = 1.273 * i,
      y = phase(i * 0.692) * 0.416
    round(sheet, ice, x, -0.04, Math.sin(i * 2.4) * 3.861, 0.91, 0.019, 0.122)
    round(sheet, snow, x, -0.065, 4.513, 0.961, y, 0.771)
    if (i % 3 === 0) {
      const block = mesh(sheet, new T.OctahedronGeometry(1), i % 2 ? mat : 0x5cb8da, x, 0, -5.628)
      block.scale.set(3.071, 1.281 + phase(i * 0.689) * 5.066, 2.444)
    }
  }
  batch(sheet)
  const team = Array.from({ length: 6 }, (_, i) => {
    const pivot = group(root)
    const shadow = contact(pivot, 0, 0, 0, 4.313, 1.909)
    const { g, arms } = penguin(pivot, [coral, 0x3497af, 0xff7992, honey][i % 4])
    return { pivot, g, arms, shadow }
  })
  const mist = particles(root, 150, [cream, ice])
  return (t, act) => {
    const start = 14 - t * 4.72
    sheet.position.set(start, 0, -10.353)
    team.forEach(({ pivot, g, arms, shadow }, i) => {
      const x =
        -7.538 + pass(t, 31) + Math.sin(0.611 * t) * 2.938 - (i % 3) * 4.938 + Math.floor(i / 3) * 8.592
      const z = -7.952 - Math.floor(i / 3) * 3.166 + Math.cos(t * 1.112 + i) * 0.825
      const a = 0.92 * t - 1.34 * i + act
      const jump = Math.max(0, Math.sin(a * 2.418)) ** 2
      const glide = Math.min(1, Math.max(0, (Math.cos(a) - 0.063) * 2))
      const scale = i === 0 ? 1.221 : 0.654 + phase(i * 0.713) * 0.436
      pivot.position.set(x, -0.037, z)
      pivot.scale.setScalar(scale)
      pivot.rotation.y = -0.342 + 0.197 * Math.cos(a)
      pivot.visible = x > start && x < start + 122
      const pitch = 1.433 * glide + 0.108 * Math.sin(4.37 * t + i)
      g.rotation.set(0.203 * Math.cos(a * 2), 0, -pitch)
      g.position.set(-glide, 1.386 * jump + 0.639 * glide, 0)
      shadow.scale.x = 1.047 + 0.471 * glide - 0.364 * jump
      arms.forEach(
        (arm, j) => (arm.rotation.x = (j ? -1 : 1) * (0.427 + 0.4 * Math.sin(a * 6.371) + 0.54 * glide)),
      )
      for (let j = 0; j < 25; j++) {
        const u = phase(j * 0.639 + t * 1.948)
        const r = pivot.visible ? 0.082 * (1 - u) * (1 - jump) : 0
        mist.put(
          i * 25 + j,
          x - 0.438 - u * 1.281,
          0.016 + 0.462 * u * phase(j * 0.641),
          z + 0.52 * Math.sin(j),
          r,
          r,
          r,
        )
      }
    })
    mist.done()
  }
}
// The moon whale has an animated star field in local space. Its Fresnel rim
// follows the flippers as they turn, so it stays legible under the aurora.
export function ghost(root) {
  const pod = [swimmer(root, true, 0x1354ad, 0x4bd8e3), swimmer(root, true, 0x2056a7, 0x70d1de)]
  const time = { value: 0 }
  const sheen = new T.ShaderMaterial({
    uniforms: { time },
    side: T.DoubleSide,
    vertexColors: true,
    vertexShader: `varying vec3 tint,pt,eye,n;void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    pt=position;eye=-p.xyz;n=normalMatrix*normal;tint=color;
    gl_Position=projectionMatrix*p;
   }`,
    fragmentShader: `varying vec3 tint,pt,eye,n;
   uniform float time;
   float id(vec3 p){return fract(sin(dot(p,vec3(82.178,5.672,18.647)))*4789.383);}
   void main(){
    float rim=pow(1.-abs(dot(normalize(n),normalize(eye))),2.);
    float w=sin(2.*pt.x+pt.z+time*.854+cos(pt.y*6.+time));
    vec3 dust=pt*11.;
    vec3 a=fract(dust)-.5;
    float p=id(floor(dust));
    float spark=step(.691,p)*(1.-smoothstep(.035,.116,length(a)))*(.72+.28*sin(4.*time+p*21.));
    vec3 c=tint*(.381+.33*w)+vec3(.006,.07,.135)+vec3(.157,.854,1.)*rim+vec3(.097,.091,.24)*max(0.,-w);
    if(tint.b<.115)c=tint;
    else c+=vec3(.957,1.,1.)*spark;
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`,
  })
  for (const whale of pod)
    whale.g.traverse((m) => {
      if (m.isMesh) m.material = sheen
    })
  const points = particles(
    root,
    158,
    [0x6dfff6, 0xb4e9ff, 0xffffff, 0xffd677],
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  return (t, act) => {
    time.value = t
    const x = pass(t, 44) - 9.66 + 1.387 * Math.sin(t * 0.42 + act)
    const y = 3.472 + 1.039 * Math.sin(t * 0.748)
    pod.forEach(({ g, swing }, i) => {
      const a = 0.748 * t - 1.261 * i
      g.position.set(x - i * 5.147, y - i * 1.53, -9.634 - i * 2.854 + Math.sin(a * 1.254))
      g.rotation.set(0.221 * Math.sin(a), -0.41 + 0.259 * Math.sin(a * 0.735), 0.249 * Math.cos(a))
      g.scale.setScalar(i ? 1.012 : 1.931)
      swing(t + i)
    })
    for (let j = 0; j < 158; j++) {
      const f = phase(t * 0.339 + 0.788 * j),
        a = j * 2.4 + 3.988 * f
      const r = 0.096 * Math.sin(Math.PI * f) * (0.751 + 0.245 * Math.sin(t * 2.613 + j))
      points.put(
        j,
        x + 2 - 15.07 * f,
        y + Math.cos(a) * (1.52 + 0.855 * f),
        -9.78 + Math.sin(a) * 2.267,
        r * 0.69,
        r * 1.66,
        r * 0.613,
      )
    }
    points.done()
  }
}
