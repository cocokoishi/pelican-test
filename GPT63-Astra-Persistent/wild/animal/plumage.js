import { T, V, C, clamp, lerp, sin, seed, signed, part, geometry, tangentFrame } from '../lib/space.js'
import { mottled } from '../lib/grain.js'
import { imageMap } from '../lib/stock.js'

// Thin keratin transmits a portion of the light from the far side. The
// view-dependent component is strongest on individual backlit barb tips.
export function transmit(m, amount = 0.11, sheen = 0.17) {
  const shaderKey = 'keratin-' + amount + '-' + sheen
  m.customProgramCacheKey = () => shaderKey
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    vec3 gaze=normalize(vViewPosition);
    float rimScatter=pow(1.-abs(dot(normal,gaze)),3.3);
    #if NUM_DIR_LIGHTS>0
      vec3 towardSun=directionalLights[0].direction;
      float softCurve=max(0.,-dot(normal,towardSun));
      float forwardScatter=pow(max(0.,-dot(towardSun,gaze)),3.);
      vec3 transmissionTint=vec3(1.,.801,.577);
      outgoingLight+=diffuseColor.rgb*directionalLights[0].color*transmissionTint*${amount.toFixed(4)}
         *(.078*softCurve+forwardScatter*(.23+.77*rimScatter));
    #endif
    outgoingLight+=diffuseColor.rgb*(reflectedLight.indirectDiffuse+.018)*rimScatter*${sheen.toFixed(4)};
    #include <opaque_fragment>`,
    )
  }
  return m
}
function surface(name, texture, repeat, scale, roughness, amount, options) {
  const material = new T.MeshStandardMaterial({
    name,
    vertexColors: true,
    color: 0xffffff,
    map: imageMap('plumage/' + texture + '-tone.webp', repeat),
    normalMap: imageMap('plumage/' + texture + '-n.webp', repeat),
    normalScale: new T.Vector2(scale, scale),
    roughness,
    ...options,
  })
  return transmit(material, amount)
}
export function biological() {
  const wing = (name, texture, cut, amount) => {
    const map = texture
      ? imageMap('plumage/' + texture + '.webp', [1, 1], { clampU: true, clampV: true })
      : null
    const m = new T.MeshStandardMaterial({
      name,
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.84,
      map,
      alphaTest: cut,
      alphaToCoverage: !!texture,
      forceSinglePass: true,
    })
    transmit(m, amount, texture === 'plume' ? 0.146 : 0.201)
    if (texture) {
      const patch = m.onBeforeCompile
      const id = m.customProgramCacheKey() + '-' + texture
      m.customProgramCacheKey = () => id
      m.onBeforeCompile = (shader, r) => {
        patch(shader, r)
        // Blending RGB from the transparent texels into a mip would leave
        // a dark fringe on ivory vanes. Only sample their coverage there.
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
         #ifdef USE_MAP
         vec4 plume=texture2D(map,vMapUv);
         diffuseColor.a*=plume.a;
         diffuseColor.rgb*=mix(vec3(.966),plume.rgb,${texture === 'plume' ? '.18' : 'smoothstep(.48,.94,plume.a)'});
         #endif`,
        )
      }
    }
    return m
  }
  const tissue = {
    breast: surface('Upland white body plumage', 'silk', [1.3, 4], 0.36, 0.87, 0.064),
    neck: surface('Neck down', 'silk', [1.1, 1.6], 0.38, 0.87, 0.073),
    crown: surface('Lores and crown', 'gular', [3.24, 4.19], 0.186, 0.696, 0.094),
    beak: surface('Horn and culmen', 'bill', [1, 2], 0.46, 0.405, 0.067),
    throat: surface('Corrugated gular skin', 'gular', [2.91, 2.81], 0.613, 0.63, 0.145),
    legs: surface('Tarsus', 'scales', [1.42, 1.2], 0.47, 0.526, 0.087),
    orbit: surface('Periorbital skin', 'silk', [1.64, 1.36], 0.196, 0.54, 0.052),
    webs: surface('Interdigital membrane', 'gular', [0.61, 0.58], 0.49, 0.585, 0.092, {
      side: T.DoubleSide,
    }),
    quills: wing('Calami and filaments', null, 0, 0.116),
    tufts: wing('Wisps', 'plume', 0.206, 0.124),
    covert: wing('Loose trailing barbs', 'covert', 0.18, 0.089),
    vane: wing('Steering feathers', 'vane', 0.34, 0.078),
    primary: wing('Flight feathers', 'primary', 0.34, 0.062),
  }
  mottled(
    tissue.crown,
    'lores',
    `
    float pigment=cloud.r*.51+cell.g*.32+pore.r*.17;
    float fleck=smoothstep(.641,.891,pigment);
    diffuseColor.rgb*=mix(vec3(.87,.81,.75),vec3(1.112,1.16,1.19),pigment) * (.94+.117*pore.r);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.275,.113,.062),.33*fleck);
  `,
  )
  mottled(
    tissue.beak,
    'culmen',
    `
    vec2 stratum=vec2(vAnatomical.x*.183,vAnatomical.y*2.32+vAnatomical.z*1.47);
    float fibre=texture2D(tissueNoise,stratum+.009*cloud.xz).g;
    float streak=texture2D(tissueNoise,stratum*4.2+cell.xy*.008).r;
    float m=cloud.r*.45+cell.g*.29+pore.w*.26;
    float weathered=smoothstep(.515,.846,.66*m+.34*fibre);
    float mark=smoothstep(.572,.882,.39*cell.x+.37*fibre+.24*pore.x);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.565,.299),.434*weathered);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.263,.067,.029),mark*.591);
    vec2 distress=vec2(vAnatomical.x*.124,vAnatomical.y*.751+vAnatomical.z*1.83);
    float scuff=texture2D(tissueNoise,distress+.005*cell.ba).b;
    float patina=smoothstep(.648,.804,.54*scuff+.337*streak+.123*cell.r);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.914,.782,.364),patina*.491);
    diffuseColor.rgb*=.668+.216*pore.r+.242*streak+.171*cell.b;
  `,
    `roughnessFactor*=.722+.461*cell.x+.127*streak;`,
  )
  mottled(
    tissue.throat,
    'sac',
    `
    float albedo=.916+.171*(cloud.r*.62+cell.g*.38);
    float freckle=smoothstep(.70,.893,cell.z*.48+pore.z*.52);
    diffuseColor.rgb*=albedo*(1.-.139*freckle);
    diffuseColor.rgb*=mix(vec3(.993,.858,.617),vec3(1.01,1.037,1.31),cloud.g);
  `,
  )
  mottled(
    tissue.legs,
    'tibiotarsus',
    `
    float freckle=smoothstep(.602,.873,cell.r*.59+pore.b*.41);
    float tone=.631*cloud.w+.264*cell.z+.105*pore.y;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.198,.078,.036),freckle*.42);
    diffuseColor.rgb*=mix(vec3(.822,.731,.604),vec3(1.191,1.258,1.315),tone)*(.928+.136*pore.g);
  `,
  )
  return tissue
}

// A vane is a flexed, cambered ribbon with a distinct rachis. Patch
// builders share their GPU buffers, even for disjoint pieces of plumage.
export class Vanes {
  constructor() {
    this.pos = []
    this.dir = []
    this.uv = []
    this.col = []
    this.index = []
  }
  patch(n, m, fn) {
    const start = this.pos.length / 3
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const t = i / n,
          v = j / m
        const { p, normal, color } = fn(t, 2 * v - 1, i, j)
        this.pos.push(p.x, p.y, p.z)
        this.dir.push(normal.x, normal.y, normal.z)
        this.uv.push(v, t)
        this.col.push(color.r, color.g, color.b)
        if (i === n || j === m) continue
        const a = start + i * (m + 1) + j,
          b = a + m + 1
        this.index.push(a, b, a + 1, b, b + 1, a + 1)
      }
  }
  feather({
    root,
    tip,
    normal,
    width,
    color,
    base = 0.72,
    arch = 0,
    turn = 0,
    camber = 0.085,
    rake = 0.065,
    n = 9,
    m = 4,
    edge = 0.04,
  }) {
    const forward = V().subVectors(tip, root)
    const len = forward.length()
    const tangent = forward.clone().normalize()
    const side = V().crossVectors(normal, tangent).normalize()
    const normalAxis = V().crossVectors(tangent, side).normalize()
    this.patch(n, m, (u, v) => {
      const curve = 4 * u * (1 - u)
      const y = curve * arch - camber * v * v * width * 0.5
      const z = width * (0.5 * v + turn * curve)
      const x = u * len + Math.abs(v) * rake * width
      const p = root
        .clone()
        .addScaledVector(tangent, x)
        .addScaledVector(side, z)
        .addScaledVector(normalAxis, y)
      const N = normalAxis
        .clone()
        .addScaledVector(side, 2 * camber * v)
        .addScaledVector(tangent, ((8 * u - 4) * arch) / len)
        .normalize()
      const c = typeof color === 'function' ? color(u, v) : color.clone()
      c.multiplyScalar(lerp(base, 1, Math.sqrt(u)) * (1 - edge * v * v))
      return { p, normal: N, color: c }
    })
  }
  finish(parent, name, material, casts = true) {
    if (!this.index.length) return null
    const g = geometry(this.pos, this.index, this.uv, this.col, this.dir)
    const m = part(parent, name, g, material, 0, 0, 0, casts)
    m.receiveShadow = true
    return m
  }
}

// Irregular short plumes plus individual guard hairs. Root normals follow
// the anatomical surface. The tangent field can be steered around the eye.
export function nap(
  parent,
  surface,
  shader,
  {
    name = 'Down',
    count = 2200,
    seed: source = 39,
    reverse = false,
    interval = [0.04, 0.965],
    length = 0.02,
    width = 0.008,
    lift = 0.0035,
    depth = 0.0012,
    guard = 3,
    direction = (p, n, t, v, du) => du.negate(),
    accept = () => 1,
    color = () => C(0xf5efde),
    range = [0, 1],
  } = {},
) {
  const rng = seed(source)
  const wisps = new Vanes(),
    strands = new Vanes()
  const basis = V()
  for (let i = 0; i < count; i++) {
    const t = lerp(interval[0], interval[1], rng()),
      v = lerp(range[0], range[1], rng())
    const { p, n, ax, az } = tangentFrame(surface, t, v, reverse)
    const density = clamp(accept(p, t, v, n))
    if (!density || rng() > density || n.lengthSq() < 0.8) continue
    const d = direction(p, n, t, v, ax, az)
    d.addScaledVector(n, -d.dot(n)).normalize()
    basis.crossVectors(n, d).normalize()
    if (basis.lengthSq() < 0.9) continue
    const scale = 0.64 + 0.69 * rng()
    const l = (typeof length === 'function' ? length(p, t, v) : length) * scale
    const rise = (typeof lift === 'function' ? lift(p, t, v) : lift) * scale
    d.addScaledVector(basis, 0.24 * signed(rng)).normalize()
    const c = color(p, t, v, n).multiplyScalar(0.942 + 0.166 * rng())
    const a = p.clone().addScaledVector(n, -depth)
    const b = a.clone().addScaledVector(d, l).addScaledVector(n, rise)
    const w = width * (0.66 + 0.65 * rng())
    // Match the underlying contour and avoid a visible tile boundary.
    wisps.patch(2, 1, (u, x) => ({
      p: a
        .clone()
        .lerp(b, u)
        .addScaledVector(basis, x * w * 0.514 * (0.092 + 0.908 * sin(0.87 + 2.26 * u)))
        .addScaledVector(n, 0.18 * rise * sin(u * Math.PI)),
      normal: n
        .clone()
        .addScaledVector(basis, x * 0.046)
        .normalize(),
      color: c.clone().multiplyScalar(0.888 + 0.153 * u),
    }))
    for (let k = 0; k < guard; k++) {
      const spread = signed(rng) * w * 0.39
      const start = a.clone().addScaledVector(basis, spread)
      const end = start
        .clone()
        .addScaledVector(d, l * (0.46 + 0.82 * rng()))
        .addScaledVector(n, rise * (0.76 + 0.53 * rng()))
        .addScaledVector(basis, spread * 0.4)
      const radius = (0.5 + 0.61 * rng()) * width * 0.039
      const side = basis.clone().multiplyScalar(radius)
      const tone = c.clone().multiplyScalar(0.913 + rng() * 0.224)
      const N = n
        .clone()
        .addScaledVector(basis, signed(rng) * 0.26)
        .normalize()
      const j = strands.pos.length / 3
      for (const [pt, x, y] of [
        [start, -1, 0],
        [start, 1, 0],
        [end, 0, 1],
      ]) {
        strands.pos.push(pt.x + side.x * x, pt.y + side.y * x, pt.z + side.z * x)
        strands.dir.push(N.x, N.y, N.z)
        strands.uv.push((1 + x) / 2, y)
        const t0 = y ? 1.023 : 0.804
        strands.col.push(tone.r * t0, tone.g * t0, tone.b * t0)
      }
      strands.index.push(j, j + 2, j + 1)
    }
  }
  return [
    wisps.finish(parent, name, shader.tufts, false),
    strands.finish(parent, name + ' · filaments', shader.quills, false),
  ]
}
