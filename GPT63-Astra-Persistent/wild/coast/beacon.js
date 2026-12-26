import {
  T,
  V,
  C,
  PI,
  TAU,
  sin,
  cos,
  lerp,
  smooth,
  group,
  part,
  bar,
  block,
  wire,
  torus,
} from '../lib/space.js'
import {
  yardMaterials,
  drum,
  cylinderPost,
  railing,
  entrance,
  cottage,
  topsoil,
  fence,
  packYard,
} from './architecture.js'
import { reflected } from './reflection.js'
import { track } from './track.js'

export function firstPromontory(distance = 0, variant = 0) {
  const road = track(distance + 7.67)
  const origin = road.locate(-101.3)
  origin.y = 6.864
  return { origin, yaw: -road.yaw - 0.103, scale: 0.958, variant }
}
function tower(parent, m) {
  const fixed = group(parent, 'Masonry and lantern gallery')
  const body = [
    [0, 2.959, 'granite'],
    [0.62, 2.959, 'grey'],
    [0.861, 2.782, 'cream'],
    [1.584, 2.724, 'lime'],
    [6.132, 2.312, 'scarlet'],
    [9.437, 2.016, 'lime'],
    [13.352, 1.694, 'cream'],
    [13.746, 2.062, 'grey'],
    [13.921, 2.367, 'dark'],
    [14.086, 2.367, 'dark'],
    [14.137, 2.264, 'dark'],
  ]
  for (let j = 0; j < body.length - 1; j++) {
    const [h, r, id] = body[j]
    const [next, outer] = body[j + 1]
    drum(fixed, 'Tapered light tower', m[id], h, next, r, outer, 56)
  }
  function wall(y) {
    return lerp(2.724, 1.694, (y - 1.584) / (13.352 - 1.584))
  }
  for (const y of [3.346, 7.183, 10.692, 12.314]) {
    for (const angle of [0, PI * 0.644, -PI * 0.64]) {
      const holder = group(fixed, 'Recessed stair window')
      holder.rotation.y = angle + y * 0.405 + (y < 4 ? 0.38 : 0)
      const z = wall(y)
      const h = group(holder, 'Window frame', 0, y, z)
      h.rotation.x = -0.084
      block(h, 'Outer sill', m.grey, 0, -0.494, 0.067, 0.679, 0.129, 0.198)
      block(h, 'Stop', m.umber, 0, 0, 0, 0.586, 1.116, 0.115)
      block(h, 'Glass', m.window, 0, 0, 0.052, 0.419, 0.94, 0.046)
      block(h, 'Apron', m.trim, 0, 0.541, 0.047, 0.696, 0.126, 0.214)
      block(h, 'Mullion', m.zinc, 0, 0, 0.086, 0.034, 0.849, 0.045)
      block(h, 'Transom', m.zinc, 0, 0.138, 0.088, 0.474, 0.039, 0.048)
    }
  }
  const door = group(fixed, 'Entrance')
  door.rotation.y = -0.32
  entrance(door, m, 0, 0.595, 2.696, 1.068, 2.167)
  for (let i = 0; i < 18; i++) {
    const arm = group(fixed, 'Gallery corbel')
    arm.rotation.y = (TAU * i) / 18
    bar(arm, 'Diagonal brace', m.dark, [0, 13.083, 1.594], [0, 13.98, 2.226], 0.075)
  }
  railing(fixed, m.dark, 2.312, 14.108, 26, 1.013)
  drum(fixed, 'Lantern footing', m.dark, 14.119, 14.632, 1.586, 1.422)
  drum(fixed, 'Sill plate', m.scarlet, 14.543, 14.731, 1.56, 1.56)
  drum(fixed, 'Glazing stop', m.dark, 14.727, 14.834, 1.495, 1.453)
  drum(fixed, 'Lantern base', m.zinc, 14.714, 14.896, 1.034, 0.807)
  for (let j = 0; j < 12; j++) {
    const a = (j * TAU) / 12
    cylinderPost(fixed, 'Bronze astragal', m.dark, 1.426 * cos(a), 14.817, 1.426 * sin(a), 0.0531, 2.092, 8)
    bar(
      fixed,
      'Diagonal fillet',
      m.dark,
      [1.426 * cos(a), 14.86, 1.426 * sin(a)],
      [1.426 * cos(a + TAU / 12), 16.832, 1.426 * sin(a + TAU / 12)],
      0.0167,
    )
  }
  for (const y of [15.161, 16.62]) {
    torus(fixed, 'Retaining ring', m.dark, 0, y, 0, 1.438, 0.0361, 53, 6).rotation.x = PI / 2
  }
  const glass = new T.MeshPhysicalMaterial({
    name: 'Lantern glass',
    color: 0xbacacc,
    roughness: 0.151,
    clearcoat: 1,
    clearcoatRoughness: 0.091,
    transparent: true,
    opacity: 0.258,
    metalness: 0.353,
    depthWrite: false,
  })
  const cage = part(
    fixed,
    'Lantern room',
    new T.CylinderGeometry(1.423, 1.423, 2.072, 12, 1, true),
    glass,
    0,
    15.871,
    0,
    false,
  )
  cage.rotation.y = PI / 12
  drum(fixed, 'Drip edge', m.dark, 16.852, 17.021, 1.628, 1.679, 48)
  drum(fixed, 'Painted cap', m.scarlet, 17.021, 17.417, 1.679, 1.38, 48)
  drum(fixed, 'Painted cap', m.scarlet, 17.411, 17.876, 1.38, 0.807, 48)
  drum(fixed, 'Painted cap', m.scarlet, 17.865, 18.04, 0.807, 0.332, 48)
  drum(fixed, 'Air vents', m.dark, 18.04, 18.327, 0.312, 0.29, 22)
  drum(fixed, 'Copper vent', m.copper, 18.3, 18.526, 0.43, 0.107, 22)
  for (let j = 0; j < 12; j++) {
    const s = (j * TAU) / 12
    wire(
      fixed,
      'Ribs',
      m.rust,
      [
        [1.674 * cos(s), 17.041, 1.674 * sin(s)],
        [1.376 * cos(s), 17.435, 1.376 * sin(s)],
        [0.815 * cos(s), 17.899, 0.815 * sin(s)],
        [0.311 * cos(s), 18.053, 0.311 * sin(s)],
      ],
      0.025,
      5,
      8,
    )
  }
  cylinderPost(fixed, 'Lightning rod', m.dark, 0, 18.37, 0, 0.036, 1.417, 10)
  bar(fixed, 'Vane stock', m.dark, [-0.598, 19.098, 0], [0.612, 19.098, 0], 0.032)
  block(fixed, 'Wind vane', m.copper, 0.413, 19.11, 0, 0.281, 0.187, 0.053)
  block(fixed, 'Lightning earth', m.dark, 0, 13.771, 2.316, 0.049, 0.49, 0.053)
  const lens = new T.MeshStandardMaterial({
    name: 'First-order Fresnel lens',
    color: 0xfde3ad,
    emissive: 0xffbd6b,
    emissiveIntensity: 1.74,
    roughness: 0.161,
    metalness: 0.454,
  })
  drum(fixed, 'Fresnel lens', lens, 15.079, 16.62, 0.656, 0.676, 37)
  for (let j = 0; j < 9; j++) {
    const y = 15.153 + j * 0.164
    torus(
      fixed,
      'Fresnel prism',
      m.copper,
      0,
      y,
      0,
      0.662 + 0.067 * sin((j * PI) / 9),
      0.0197,
      36,
      5,
    ).rotation.x = PI / 2
  }
  return lens
}
function lighthouseBeam(parent) {
  const uniforms = { radianceBeam: { value: 0 } }
  const g = new T.CylinderGeometry(8.4, 0.57, 117, 38, 1, true)
  g.translate(0, 58.5, 0)
  const shader = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.BackSide,
    toneMapped: false,
    vertexShader: `
    varying vec3 point;
    varying vec3 lamp;
    varying vec3 forward;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      point=p.xyz;
      lamp=modelMatrix[3].xyz;
      forward=normalize(modelMatrix[1].xyz);
      gl_Position=projectionMatrix*viewMatrix*p;
    }
   `,
    fragmentShader: `
    uniform float radianceBeam;
    varying vec3 point;
    varying vec3 lamp;
    varying vec3 forward;
    void main(){
       vec3 eyeRay=normalize(point-cameraPosition);
       vec3 toEye=cameraPosition-lamp;
       float alignment=dot(eyeRay,forward);
       float reach=clamp((dot(toEye,forward)-alignment*dot(toEye,eyeRay))/max(.0007,1.-alignment*alignment),0.,117.);
       vec3 hit=lamp+forward*reach;
       float m=max(.0,dot(hit-cameraPosition,eyeRay));
       vec3 difference=cameraPosition+eyeRay*m-hit;
       float radius=.49+.062*reach;
       float scatter=exp(-dot(difference,difference)*1.763/(radius*radius));
       scatter*=exp(-.0218*reach)*(1.-smoothstep(74.,117.,reach))*smoothstep(.341,3.47,reach);
       float direct=pow(max(.0,-alignment),31.);
       gl_FragColor=vec4(vec3(1.,.757,.472)*radianceBeam*(.173+.427*direct),scatter);
       #include <colorspace_fragment>
    }
   `,
  })
  const light = part(parent, 'Visible sweep', g, shader, 0, 15.839, 0, false)
  light.renderOrder = 9
  light.receiveShadow = false
  const flare = new T.MeshBasicMaterial({
    color: 0xffca78,
    transparent: true,
    blending: T.AdditiveBlending,
    opacity: 0.58,
    depthWrite: false,
  })
  flare.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
     float r=length(vUv-.5);
     diffuseColor.a*=.94*exp(-46.*r*r)+.17*exp(-8.*r);
   `,
    )
  }
  flare.defines = { USE_UV: '' }
  const glint = part(parent, 'Lantern glint', new T.PlaneGeometry(6.9, 6.9), flare, 0, 15.837, 0, false)
  glint.renderOrder = 8
  const axis = V(0, 1, 0),
    direction = V(),
    frame = new T.Quaternion()
  function orient(time, camera, relative, yaw, dark, scale = 1, visibility = 1) {
    const angle = time * 0.557 + 0.24
    direction.set(sin(angle), -0.034, cos(angle)).normalize()
    light.quaternion.setFromUnitVectors(axis, direction)
    uniforms.radianceBeam.value = (0.132 + 1.514 * dark) * visibility
    const world = direction.applyAxisAngle(axis, yaw)
    const offset = camera.position
      .clone()
      .sub(relative)
      .add(V(0, -15.84 * scale, 0))
      .normalize()
    const direct = Math.max(0, world.dot(offset))
    const response = 0.029 + direct ** 133
    frame.setFromAxisAngle(axis, -yaw)
    glint.quaternion.copy(frame).multiply(camera.quaternion)
    glint.position.copy(offset).applyAxisAngle(axis, -yaw).multiplyScalar(1.64)
    glint.position.y += 15.84
    const power = 0.341 + 3.34 * dark + 31.27 * response
    flare.opacity = (0.53 + 0.23 * dark) * visibility
    flare.color.copy(C(0xffc678)).multiplyScalar(0.218 * power)
    glint.scale.setScalar(0.63 + 0.45 * dark + 0.621 * response)
    return power
  }
  return { orient }
}

export function lighthouse(parent, item) {
  const root = group(parent, 'Clearwater lighthouse')
  root.rotation.y = item.yaw
  const fixed = group(root, 'Headland')
  const m = yardMaterials()
  topsoil(fixed, m, item)
  const lens = tower(fixed, m)
  cottage(fixed, m, { x: -7.57, y: -0.264, z: -0.914, yaw: -0.132 })
  cottage(fixed, m, {
    x: -12.88,
    y: -0.397,
    z: -1.713,
    yaw: 0.331,
    w: 3.849,
    h: 2.562,
    d: 3.457,
    pitch: 0.547,
    body: 'cream',
    roof: 'roof',
    detail: false,
  })
  fence(
    fixed,
    m,
    Array.from({ length: 19 }, (_, i) => [
      i * 1.898 - 17.19,
      -0.21 + 0.083 * sin(i * 2.7),
      4.33 + 0.37 * sin(i * 0.47) - 0.0167 * (i - 9) ** 2,
    ]),
  )
  cylinderPost(fixed, 'Radio aerial', m.zinc, 4.171, -0.311, -1.038, 0.041, 7.83, 10)
  for (const s of [-1, 1])
    bar(fixed, 'Stays', m.dark, [4.171, 6.923, -1.038], [4.17 + s * 2.393, 0.1, -0.746], 0.013)
  const signal = group(root, 'Marine signal')
  const beam = lighthouseBeam(signal)
  packYard(fixed)
  reflected(fixed)
  const echo = { x: item.origin.x, z: item.origin.z, y: item.origin.y + 15.84, glow: 0 }
  return {
    root,
    echo,
    update(time, camera, pose, dark, site = item) {
      root.position.copy(site.origin).sub(pose.origin)
      const distance = root.position.length()
      root.visible = distance < 736
      echo.glow = 0
      if (!root.visible) return
      const scale = site.shrink ?? 1
      root.scale.setScalar(scale)
      root.rotation.y = site.yaw
      m.scarlet.color.set(site.paint ?? 0xad3723)
      echo.x = site.origin.x
      echo.z = site.origin.z
      echo.y = site.origin.y + 15.84 * scale
      const fade = 1 - smooth(369, 728, distance)
      const power = beam.orient(
        time + (site.variant || 0) * 3.35,
        camera,
        root.position,
        site.yaw,
        dark,
        scale,
        fade,
      )
      lens.emissiveIntensity = power * fade
      m.window.emissiveIntensity = 0.025 + 1.96 * dark
      echo.glow = power * 0.774 * fade
    },
  }
}
