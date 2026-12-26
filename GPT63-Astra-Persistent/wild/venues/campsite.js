// Raised timber platforms beside the mountain road. All dimensions are
// local metres. Canvas ridges, seams, ropes and light strings sag between
// anchors and the socket of each lantern is actually on the cable.
import { T, V, C, PI, TAU, sin, cos, lerp, seed, signed, grid } from '../lib/space.js'
import { pbr, shadeHook } from '../lib/pbr.js'
import { grain } from '../lib/grain.js'
import { imageMap } from '../lib/stock.js'
import { grove } from '../coast/instances.js'
import { cell } from './survey.js'
import { outposts } from './highcountry.js'
import { kit, projected, surface } from './kit.js'

const steel = 0x344343,
  oak = 0xac8356,
  shade = 0x292a28,
  cork = 0x5c4436,
  pearl = 0xf5d0a4,
  tie = 0xbbaf8d
function rope(detail, p, q, dip, color = tie, width = 0.0097) {
  const points = [0, 0.25, 0.5, 0.75, 1].map((t) => {
    const v = p.clone().lerp(q, t)
    v.y -= dip * 4 * t * (1 - t)
    return v
  })
  detail.wire(color, points, width, 13, 5)
}
function pup(gear, fabric, x, z, k, color) {
  const p = (dx, dy, dz) => V(x + dx * k, dy * k, z + dz * k)
  gear.box(shade, x, 0.117 * k, z, 3.757 * k, 0.169 * k, 3.921 * k)
  for (const side of [-1, 1]) {
    const roof = (u, v) => {
      const run = 2.173 * u
      const h = 2.547 - 2.179 * u - 0.117 * sin(PI * v) - 0.108 * sin(PI * u)
      return p(side * run, h + 0.023 * sin(v * 41.23) * sin(PI * u), 4.771 * (v - 0.5))
    }
    const cloth = grid(roof, 20, 33, { flip: side > 0 })
    fabric.shape(cloth, color)
    for (const v of [0, 0.213, 0.556, 0.77, 1]) {
      const rail = Array.from({ length: 16 }, (_, i) => roof(i / 15, v))
      gear.wire(side < 0 ? 0x553d29 : 0x754832, rail, 0.012 * k, 17, 4)
      if (v !== 0 && v !== 1 && v !== 0.556) continue
      const end = p(2.764 * side, 0.087, 5.116 * (v - 0.5))
      rope(gear, rail.at(-1), end, 0.061 * k)
      gear.post(steel, end, p(side * 2.637, -0.085, 5.114 * (v - 0.5)), 0.017 * k)
    }
    // The fabric is drawn back on either side of the doorway.
    const flap = (u, v) => {
      const height = 0.174 + 2.186 * v
      const loose = 0.662 * (1 - v) ** 0.486
      const run = lerp(loose, 1.916 * (1 - v) + 0.083, u)
      return p(side * run, height, 1.966 + 0.101 * sin(18.94 * u) * sin(PI * v) + 0.223 * (1 - u) * (1 - v))
    }
    fabric.shape(grid(flap, 12, 18, { flip: side < 0 }), C(color).multiplyScalar(0.653))
    fabric.shape(
      grid((u, v) => p(side * u * 1.993 * (1 - v), 0.124 + 2.314 * v, -1.926), 2, 3),
      0x574539,
    )
    gear.wire(
      0xd2ae7a,
      Array.from({ length: 16 }, (_, i) => flap(0, i / 15)),
      0.013 * k,
      16,
      4,
    )
    gear.box(cork, x + side * 1.957 * k, 0.303 * k, z, 0.071 * k, 0.286 * k, 3.816 * k)
    gear.post(oak, p(0, 0, side * 2.193), p(0, 2.703, side * 2.093), 0.042 * k)
  }
  gear.post(steel, p(0, 2.601, -2.282), p(0, 2.601, 2.282), 0.035 * k)
  gear.box(0x273d3d, x, 0.323 * k, z + 0.331 * k, 1.44 * k, 0.211 * k, 2.283 * k)
  gear.box(0xd6c393, x, 0.507 * k, z - 0.504 * k, 1.192 * k, 0.136 * k, 0.516 * k)
}

function geodesic(gear, fabric, x, z, k, base) {
  const peak = 1.974 * k
  const wall = (a, b) => {
    const r = (1 - 0.021 * cos(a * 8)) * cos(b) * k
    return V(x + 1.941 * r * sin(a), 0.082 + peak * sin(b), z + 2.224 * r * cos(a))
  }
  for (let j = 0; j < 8; j++) {
    const a = ((j - 0.5) * TAU) / 8
    const surface = (u, v) => wall(a + (TAU / 8) * u, 0.5 * PI * v)
    const cloth = grid(surface, 8, 18)
    const tint = j === 0 ? 0x233137 : j % 2 ? base : C(base).multiplyScalar(0.73)
    fabric.shape(cloth, tint)
    const lead = Array.from({ length: 13 }, (_, i) => surface(0, i / 12))
    gear.wire(j % 2 ? tie : steel, lead, 0.021 * k, 21, 5)
    if (j % 2 === 0) {
      const shoe = wall(a, 0.63)
      const peg = V(x + 2.633 * k * sin(a), 0.056, z + 2.93 * k * cos(a))
      rope(gear, shoe, peg, 0.041 * k)
    }
  }
  const around = Array.from({ length: 56 }, (_, i) => wall((TAU * i) / 56, 0.096))
  gear.wire(steel, around, 0.113 * k, 72, 8, true)
  const lid = (u, v) => {
    const point = wall(TAU * u, lerp(0.922, PI / 2, v))
    point.y += 0.051
    return point
  }
  fabric.shape(grid(lid, 32, 11), pearl)
}
export function cablePoint(t, z) {
  return V(17.71 * (t - 0.5), 3.654 - 0.719 * sin(PI * t) + 0.117 * t, z)
}
function deck() {
  const boards = kit('Pine planking')
  const bolts = kit('Deck supports')
  const rng = seed(721321)
  for (let j = 0; j < 24; j++) {
    const x = (((j * 47) % 13) - 6) * 0.436
    const z = (j - 11.5) * 0.331
    for (const side of [-1, 1]) {
      const span = 9.427 - side * x
      boards.box(
        C(0xffebcd).multiplyScalar(0.926 + 0.153 * rng()),
        x + side * 0.5 * span,
        -0.064,
        z,
        span - 0.036,
        0.125,
        0.322,
      )
    }
  }
  for (const side of [-1, 1]) {
    const z = side * 3.474
    boards.box(0xb28055, 0, -0.305, z, 18.951, 0.379, 0.279)
    for (let j = 0; j < 8; j++) {
      const x = (j - 3.5) * 2.611
      bolts.post(cork, [x, -7.631, z], [x, -0.03, z], 0.181, 0.143)
      if (j < 7) bolts.post(0x694c33, [x, -2.28, z], [x + 2.611, -0.38, z], 0.079)
      if (j !== 0 && j !== 7 && side > 0) continue
      bolts.post(oak, [x, -0.224, z], [x, 1.098, z], 0.071, 0.067)
      if (j < 7 && side < 0) rope(bolts, V(x, 0.982, z), V(x + 2.611, 0.982, z), 0.219, tie, 0.028)
    }
    const x = side * 9.141
    boards.box(0xd48e55, x, -0.311, 0, 0.36, 0.425, 7.196)
  }
  return { boards: projected(boards.build(), 3.664), bolts: bolts.build() }
}
function furnishings(gear, lamps) {
  // A cooking area behind the central brazier.
  const x = 0.194,
    z = -1.91
  for (const side of [-1, 1]) {
    gear.box(0xc5ad86, x, 0.819, z + side * 0.211, 3.057, 0.087, 0.399)
    gear.box(0x936845, x, 0.497, z + side * 0.852, 2.898, 0.087, 0.338)
    for (const sign of [-1, 1]) {
      gear.post(
        cork,
        [x + sign * 1.129, 0.021, z + side * 0.873],
        [x + sign * 1.129, 0.794, z + side * 0.047],
        0.057,
      )
      gear.box(cork, x + sign * 1.129, 0.414, z, 0.061, 0.102, 1.923)
    }
  }
  gear.post(0xa47943, [x - 0.172, 0.841, z], [x - 0.172, 1.129, z], 0.184, 0.174, 14)
  gear.post(steel, [x - 0.172, 1.122, z], [x - 0.172, 1.16, z], 0.188)
  gear.ball(steel, x - 0.172, 1.181, z, 0.051)
  gear.post(steel, [x - 0.082, 0.956, z], [x + 0.137, 1.113, z], 0.068, 0.041)
  gear.wire(
    steel,
    [
      [x - 0.326, 1.086, z],
      [x - 0.195, 1.337, z],
      [x - 0.003, 1.124, z],
    ],
    0.014,
  )
  for (let j = 0; j < 4; j++) {
    const px = x + (j - 1.5) * 0.591
    gear.post(j % 2 ? 0xdddcca : 0xa13d2a, [px, 0.855, z + 0.287], [px, 1.018, z + 0.287], 0.058, 0.064, 10)
    gear.ball(0x27100a, px, 1.018, z + 0.287, 0.056, 0.006, 0.056)
  }
  const r = seed(554621)
  for (let k = 0; k < 18; k++) {
    const u = 0.419 * TAU * k
    const a = V(0.43 * cos(u), 0.264 + 0.015 * k, 1.024 + 0.431 * sin(u))
    const b = V(0.23 * cos(u - PI), 0.301 + 0.021 * k, 1.024 + 0.251 * sin(u - PI))
    gear.post(C(0x4b3020).multiplyScalar(0.547 + r()), a, b, 0.072, 0.059, 7)
  }
  gear.post(steel, [0, 0.013, 1.024], [0, 0.221, 1.024], 0.494, 0.619, 25)
  for (let j = 0; j < 12; j++) {
    const a = (j * TAU) / 12
    const q = V(0.629 * cos(a), 0.152, 1.024 + 0.629 * sin(a))
    gear.ball(C(0x665949).multiplyScalar(0.62 + 0.547 * r()), q.x, q.y, q.z, 0.147, 0.136, 0.221, [0, -a, 0])
  }
  for (const side of [-1, 1]) {
    const z = side * 3.11
    for (const s of [-1, 1]) gear.post(oak, [s * 8.855, -0.114, z], [s * 8.855, 3.989, z], 0.076, 0.062)
    const track = Array.from({ length: 32 }, (_, j) => cablePoint(j / 31, z))
    gear.wire(0x303430, track, 0.013, 36, 4)
    for (let j = 1; j < 19; j++) {
      const p = cablePoint(j / 19, z)
      gear.post(steel, p, p.clone().add(V(0, -0.144, 0)), 0.026)
      lamps.ball(0xffbf74, p.x, p.y - 0.18, p.z, 0.059, 0.073, 0.059)
    }
  }
  gear.box(0x8e3c29, 1.571, 0.227, 2.359, 0.72, 0.446, 0.414)
  gear.box(0xe3d8b7, 1.571, 0.467, 2.359, 0.759, 0.073, 0.441)
  const log = V(-2.463, 0.43, 1.277)
  gear.post(cork, log.clone().add(V(0, 0, -1.42)), log.clone().add(V(0, 0, 1.42)), 0.149, 0.164)
  for (const sign of [-1, 1])
    gear.post(0x4c3122, [-2.463, 0, log.z + sign * 1.19], [-2.463, 0.417, log.z + sign * 1.19], 0.128)
}

function embers(clock) {
  const pts = [],
    q = [],
    uv = [],
    data = []
  const r = seed(112141)
  for (let i = 0; i < 255; i++) {
    const mode = i < 109 ? 0 : i < 181 ? 1 : 2
    const a = r() * TAU,
      b = r(),
      c = r()
    for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      pts.push(0.214 * cos(a), 0.573, 1.024 + 0.214 * sin(a))
      data.push(a, b, c, mode)
      uv.push(u, v)
    }
    const j = i * 4
    q.push(j, j + 1, j + 2, j, j + 2, j + 3)
  }
  const g = new T.BufferGeometry()
  g.setIndex(q)
  g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('rye', new T.Float32BufferAttribute(data, 4))
  g.boundingSphere = new T.Sphere(V(0.49, 2.136, 0.461), 3.771)
  g.boundingBox = new T.Box3(V(-1.99, 0, -2.3), V(3.87, 5.6, 3.94))
  const material = new T.ShaderMaterial({
    uniforms: { fireClock: clock, fireNoise: { value: grain() } },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    vertexShader: `
     attribute vec4 rye;
     uniform float fireClock;
     varying vec4 dye;
     varying vec2 coord;
     varying float smoke;
     varying float rise;
     void main(){
       float phase=rye.x;
       float soot=1.-step(.25,rye.w);
       float ember=step(1.5,rye.w);
       float intensity=1.-ember-soot;
       float age=fract(fireClock*(soot*.274+intensity*1.84+ember*.713)*(.731+.519*rye.z)+rye.y);
       rise=age;
       smoke=soot;
       float s=age*age;
       float sway=sin(age*7.+4.1*rye.y+fireClock*2.681);
       float h=age*(soot*4.69+intensity*.693+ember*2.71)*(.77+.343*rye.z);
       float d=(.351-.281*age)*rye.z+soot*(.184+age*.477)+ember*s*.651;
       vec3 source=vec3(cos(phase)*d+(.123+.079*sway)*h+.091*sway*s,.312+h,1.024+sin(phase)*d-.173*h);
       vec4 at=modelViewMatrix*instanceMatrix*vec4(source,1.);
       vec2 radius=vec2(soot*(.417+.614*age))+intensity*(vec2(.156,.358)*(1.-.816*age))+ember*vec2(.012,.028);
       radius*=.74+.45*rye.y;
       at.xy+=uv*radius*length(instanceMatrix[0].xyz);
       coord=uv;
       gl_Position=projectionMatrix*at;
       float fade=(1.-smoothstep(.48,1.,age))*smoothstep(.0,.149,age);
       vec3 smokeTint=mix(vec3(.369,.349,.318),vec3(.241,.254,.259),age);
       vec3 heat=mix(vec3(8.71,2.814,.373),vec3(1.73,.129,.004),smoothstep(.1,.821,age));
       dye=vec4(soot*smokeTint+(intensity+ember)*heat,fade*(.131*soot+.492*intensity+.99*ember));
     }`,
    fragmentShader: `
      varying vec2 coord;
      varying vec4 dye;
      varying float smoke,rise;
      uniform sampler2D fireNoise;
      uniform float fireClock;
      void main(){
        vec2 v=coord*vec2(.023,.028)-vec2(0.,rise*.032+fireClock*.0037);
        float q=texture2D(fireNoise,v).r;
        float a=1.-smoothstep(.11,.977,length(coord)+(.13+.329*smoke)*(q-.5));
        if(a<.003)discard;
        gl_FragColor=vec4(dye.rgb,a*dye.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  return surface(g, material, { far: 144, penumbra: false, mirror: false, pad: 1.23 })
}

export function pavilion(clock) {
  const { boards, bolts } = deck()
  const gear = kit('Campside stove, kettle and blankets')
  const lamps = kit('Light strings')
  furnishings(gear, lamps)
  const canvases = [],
    tents = []
  const colors = [
    [0xcf7730, 0x486653],
    [0x958765, 0x9d371e],
    [0x4d898a, 0xa78643],
  ]
  for (let i = 0; i < 3; i++) {
    const tent = kit('Ridge and guy lines')
    const fly = kit('Partitioned fly sheets')
    const a = i % 2 ? 1 : -1
    pup(tent, fly, 5.324 * a, 0.185, i === 0 ? 1 : 0.893, colors[i][0])
    if (i === 1) pup(tent, fly, -5.361 * a, -0.611, 0.81, colors[i][1])
    else geodesic(tent, fly, -5.361 * a, -0.521, i === 0 ? 0.853 : 1.13, colors[i][1])
    tents.push(tent.build())
    canvases.push(fly.build())
  }
  const decks = pbr('masonry/weathered_brown_planks', { vertexColors: true, roughness: 0.852, scale: 0.649 })
  const painted = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.736, metalness: 0.103 })
  const bulbs = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.314,
    emissive: 0xffae5a,
    emissiveIntensity: 4.67,
  })
  const cloth = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    normalMap: imageMap('ride/linen-normal.jpg', [3.88, 4.71]),
    normalScale: new T.Vector2(0.362, 0.362),
    roughness: 0.817,
  })
  for (const m of [decks, painted, cloth])
    shadeHook(m, 'fire-wash', (shader) => {
      shader.uniforms.fireClock = clock
      shader.vertexShader =
        'varying vec3 vLocalWood;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n vLocalWood=position;',
        )
      shader.fragmentShader =
        'varying vec3 vLocalWood; uniform float fireClock;\n' +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `
        #include <emissivemap_fragment>
        float distanceToCoal=length(vLocalWood-vec3(0.,.673,1.024));
        float glow=.866+.116*sin(11.037*fireClock)+.118*sin(21.19*fireClock);
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(2.811,.784,.201)*glow/(.413+distanceToCoal*distanceToCoal);
      `,
        )
    })
  return {
    timber: surface(boards, decks, { far: 197, receive: true }),
    pile: surface(bolts, painted, { far: 213 }),
    awning: surface(canvases, cloth, { variants: true, far: 248, receive: true }),
    ropes: surface(tents, painted, { variants: true, far: 119, penumbra: false }),
    kettle: surface(gear.build(), painted, { far: 108, penumbra: false }),
    lamps: surface(lamps.build(), bulbs, { far: 142, penumbra: false }),
    fire: embers(clock),
  }
}
export function campsite(parent) {
  let bank,
    key = -1
  const clock = { value: 0 }
  function update(s, pose, camera, h) {
    const index = cell(s.d)
    if (key !== index) {
      key = index
      const sites = outposts(s.d).filter((x) => x.kind === 'camp')
      if (!sites.length) {
        if (bank) bank.root.visible = false
        return
      }
      if (!bank) bank = grove(parent, 'Campsites in the firs', pavilion(clock))
      bank.reset()
      bank.root.visible = true
      for (const site of sites) {
        const r = seed(2871 + site.seed)
        const tone = C(0xfff3e6).multiplyScalar(0.842 + 0.123 * signed(r))
        for (const id of ['timber', 'pile', 'awning', 'ropes', 'kettle', 'lamps', 'fire']) {
          const tint = id === 'awning' || id === 'timber' ? tone : 0xffffff
          bank.add(id, site.base, site.turn, site.scale, tint, site.variant)
        }
      }
    }
    clock.value = s.clock
    if (bank?.root.visible) bank.show(camera, h, pose.origin)
  }
  return {
    update,
    get bank() {
      return bank
    },
  }
}
