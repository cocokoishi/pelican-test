// A raised watercourse accelerates over a notch before spreading into
// ribbons and impact mist. The displacement coordinate is time since the
// lip, so vertical texture flow accelerates along the water's true path.
import { T, V, C, TAU, sin, cos, lerp, seed, signed, grid, smooth } from '../lib/space.js'
import { grain } from '../lib/grain.js'
import { pbr, shadeHook } from '../lib/pbr.js'
import { grove } from '../coast/instances.js'
import { kit, surface } from './kit.js'
import { outposts } from './highcountry.js'
import { cell } from './survey.js'

export const falls = [
  {
    rise: 21.73,
    streams: [
      [-4.329, 2.74, 3.25],
      [1.871, 6.287, 4.86],
    ],
  },
  {
    rise: 37.84,
    streams: [
      [-1.114, 9.612, 4.38],
      [5.43, 0.768, 2.673],
    ],
  },
  {
    rise: 59.56,
    streams: [
      [-3.41, 1.144, 2.632],
      [-0.296, 3.216, 5.25],
      [3.778, 1.523, 3.91],
    ],
  },
]
const span = 18.45
function crest(id, x) {
  const extra = smooth(5.71, 13.167, Math.abs(x))
  return (
    falls[id].rise -
    0.188 +
    extra * (4.211 + 2.131 * cos(0.573 * x) + 2.66 * sin(x * 0.364) + 1.416 * cos(x * 1.44 + 0.652 * id))
  )
}
function escarpment(id, theta, v) {
  const phi = theta * TAU
  const side = span * sin(phi)
  const surf = cos(phi)
  const y = lerp(-9, crest(id, side), v)
  const crown = smooth(0.784, 0.999, v)
  const apron = 1 - smooth(-2, 18, y)
  const shelves =
    0.782 * sin(y * 0.371 + 0.173 * side) + 0.341 * sin(y * 1.382 + 0.21 * side) + 0.117 * sin(y * 3.487)
  const column =
    sin(side * 1.174 + 0.056 * y) + 0.736 * cos(0.684 * side - 0.087 * y) + 0.33 * sin(3.711 * side)
  const cliff = 2.51 * sin(0.268 * side - 0.03 * y) + 2.224 * cos(0.124 * side + 0.11 * y)
  const delta = (0.783 * column + 0.617 * shelves + 0.462 * cliff) * (1 - 0.43 * crown)
  const q = 8.086 * surf - 8.086
  const bank = smooth(5.593, 10.316, Math.abs(side))
  const notch = 1 - smooth(5.619, 8.013, Math.abs(side))
  const safe = surf > 0 ? 1 - notch : 1
  const x = side + (0.257 * shelves + 0.343 * column + apron * 4.187 * sin(phi)) * (1 - 0.977 * crown)
  const z =
    q +
    surf *
      (bank * (3.634 + 2.081 * apron) +
        delta * (1 - 0.946 * notch * crown) +
        1.057 * apron -
        0.341 * (1 - crown))
  return V(x, y + 0.198 * shelves * safe, Math.min(7.331, z))
}
function weathered() {
  const stone = new T.IcosahedronGeometry(1, 1)
  const p = stone.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const f = 0.921 + 0.172 * cos(4.272 * x + 2.66 * z) + 0.088 * sin(5.332 * y + 3.771 * z)
    p.setXYZ(i, x * f, Math.min(0.714, y * f) + 0.113 * x, z * f)
  }
  stone.computeVertexNormals()
  const uv = stone.attributes.uv
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, p.getX(i) * 0.216 + 0.31 * p.getZ(i), p.getY(i) * 0.21 - 0.143 * p.getZ(i))
  return { stone }
}
export function cliffBody(id) {
  const country = kit('Wet columnar granite')
  const H = falls[id].rise
  const wall = grid((u, v) => escarpment(id, u, v), 179, Math.ceil((H + 9) * 2.91), { wrapU: true })
  const top = grid(
    (u, v) => {
      const p = escarpment(id, u, 1)
      const h = p.y
      p.lerp(V(0.81, H + 1.26, -7.76), v)
      p.y = lerp(h, H + 0.45, v) + 0.49 * sin(p.x * 1.61) * v * (1 - v)
      return p
    },
    179,
    17,
    { wrapU: true },
  )
  function stoneUV(g, lid) {
    const { uv, position: p } = g.attributes
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i)
      uv.setXY(i, lid ? p.getX(i) * 0.173 : u * 21, lid ? p.getZ(i) * 0.173 : p.getY(i) * 0.226)
    }
    return g
  }
  country.shape(stoneUV(wall, false), 0xabaea6)
  country.shape(stoneUV(top, true), 0x9b9879)
  const r = seed(802133 + 31127 * id)
  const { stone } = weathered()
  // Buttresses and angled blocks in the fissures of the main wall.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 48; j++) {
      const x = side * (8.007 + r() * 11.16)
      const y = H * r() - 0.781
      const width = 1.213 + 2.526 * r()
      const high = 1.844 + 6.268 * r()
      const z = 1.957 - 6.481 * smooth(8.6, 18.136, Math.abs(x)) + signed(r) * 1.447
      const tint = C(0x8d9d87)
        .lerp(C(0xc2baa5), r())
        .multiplyScalar(0.792 + 0.411 * r())
      country.shape(
        stone,
        tint,
        [x, y, z],
        [width, high, 1.213 + r() * 2.287],
        [0.083 * signed(r), 0.26 * signed(r), 0.093 * signed(r), 'YXZ'],
      )
    }
  }
  // The basin is supported on a low wall down to the talus. It extends
  // below the deepest ledge rather than ending at a horizontal water sheet.
  const shoe = grid(
    (u, v) => {
      const a = u * TAU
      return V(10.1 * cos(a), 0.061 - 12.8 * v, 3.414 + 4.798 * sin(a))
    },
    98,
    4,
    { wrapU: true },
  )
  country.shape(stoneUV(shoe, false), 0x70756e)
  for (let j = 0; j < 47; j++) {
    const t = ((j + 0.109 * signed(r)) * TAU) / 47
    const size = 0.733 + r() * 0.587
    const bank = V(10.23 * cos(t), -0.253 + 0.297 * r(), 3.516 + 4.508 * sin(t))
    const color = C(0x778269).lerp(C(0x49534f), 0.747 * r())
    country.shape(
      stone,
      color,
      bank,
      [size * (1.336 + r() * 0.237), size * 0.884, size * 0.933],
      [0.197 * signed(r), 0.31 - t, signed(r) * 0.234],
    )
  }
  return country.build()
}
function mossyRock() {
  const m = pbr('land/rock_01', {
    vertexColors: true,
    scale: 0.939,
    gloss: 0.531,
    roughness: 0.923,
    side: T.DoubleSide,
  })
  return shadeHook(m, 'lichen', (shader) => {
    shader.uniforms.mossNoise = { value: grain() }
    const varying = 'varying vec3 vWaterStone;varying float vStoneUp;\n'
    shader.vertexShader =
      varying +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
     #include <project_vertex>
     vWaterStone=position;
     vStoneUp=abs(normal.y);
   `,
      )
    shader.fragmentShader =
      varying +
      'uniform sampler2D mossNoise;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
       #include <color_fragment>
       vec2 crag=vec2(vWaterStone.x+.56*vWaterStone.z,vWaterStone.y);
       vec4 colony=texture2D(mossNoise,crag*.002317);
       vec4 flecks=texture2D(mossNoise,crag*.0234+.002*colony.xy);
       vec4 runnel=texture2D(mossNoise,crag*vec2(.01269,.000716)+.003*colony.yw);
       float film=1.-smoothstep(2.34,8.793,abs(vWaterStone.x)+runnel.g*1.604);
       float stain=smoothstep(.36,.716,.411*colony.a+.18*flecks.g+.316*runnel.a+.291*vStoneUp);
       diffuseColor.rgb*=vec3(.841,.932,.879)*(.921-.457*film-.171*runnel.y);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.026,.049,.017)*(.581+1.52*flecks.w),stain*.784);
    `,
        )
        .replace(
          /float roughnessFactor=clamp\([^;]+;/,
          `$&
       roughnessFactor=clamp(roughnessFactor-.241*film-.217*runnel.a,.133,.957);
    `,
        )
  })
}

// t is the fraction of the falling time, u the fractional width. Negative
// times run upstream over the shelf before the free fall begins.
export function dropPoint(id, j, u, t) {
  const { rise: H, streams } = falls[id]
  const [offset, width, reach] = streams[j]
  const a = (u - 0.5) * width
  const flow = Math.max(0, t)
  const trail = sin(offset + 0.671 * j + 8.53 * u)
  const spread = 1 + 0.293 * flow * flow + 0.033 * sin(8 * flow + u * 15.211) * flow
  const x = offset + a * spread + 0.076 * trail + 0.693 * flow * flow * cos(2.34 * j + 0.57 * id)
  const ripple = 0.166 * sin(7.31 * a) + 0.083 * sin(12.364 * a)
  const y =
    H +
    0.103 -
    (H + 0.28) * (0.948 * flow * flow + 0.052 * flow) +
    0.123 * trail * flow +
    0.17 * Math.max(0, -t)
  const z = 0.294 + reach * flow + Math.min(0, t) * 34 + ripple + 0.137 * flow * sin(6.129 * flow + 0.393 * x)
  return V(x, y, z)
}
export function waterVeil(id) {
  const { rise, streams } = falls[id]
  const r = kit('Time-of-flight ribbons')
  for (let j = 0; j < streams.length; j++) {
    const span = streams[j][1]
    const g = grid(
      (u, v) => dropPoint(id, j, u, 1.094 * v - 0.094),
      Math.max(13, Math.ceil(8 * span)),
      Math.ceil(2.93 * rise),
      { flip: true },
    )
    // The UV domain is in units of width and free-fall seconds.
    const duration = Math.sqrt((2 * (rise + 0.28)) / 9.81)
    const uv = g.attributes.uv
    const tint = []
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i)
      const t = 1.094 * uv.getY(i) - 0.094
      uv.setXY(i, (u - 0.5) * span + j * 13.41, t * duration)
      tint.push(u, t, span)
    }
    g.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
    r.shape(g)
  }
  return r.build()
}

const scatter = `
 uniform sampler2D spray;
 uniform float fallingTime;
 uniform vec3 haze;
 uniform float density;
 varying float depthToEye;
 vec3 aerial(vec3 rgb) {
   float scatter=1.-exp(-density*density*depthToEye*depthToEye);
   return mix(rgb,haze,clamp(scatter,0.,1.));
 }
`
const flowVertex = `
   uniform float fallingTime;
   varying float depthToEye;
   varying vec3 path;
   varying vec2 stream;
   varying float drift;
   void main(){
     path=color;
     float size=length(instanceMatrix[1].xyz);
     stream=uv;
     drift=uv.y*sqrt(size)-fallingTime*.971;
     vec3 p=position;
     float w=max(.0,path.y);
     p.z+=w*(.094*sin(drift*6.61+uv.x*3.16)+.047*sin(14.382*drift+uv.x*2.377));
     p.x+=.098*w*sin(4.36*drift+.84*uv.x);
     vec4 at=modelViewMatrix*instanceMatrix*vec4(p,1.);
     depthToEye=length(at.xyz);
     gl_Position=projectionMatrix*at;
   }
`
const flowLight =
  scatter +
  `
  varying vec3 path;
  varying vec2 stream;
  varying float drift;
  void main(){
    float down=clamp(path.y,0.,1.);
    float edge=min(path.x,1.-path.x)*path.z;
    vec2 uv=vec2(stream.x,drift);
    vec4 surge=texture2D(spray,uv*vec2(.016,.019));
    vec4 ripple=texture2D(spray,uv*vec2(.046,.039)+surge.yz*.0039);
    vec4 strands=texture2D(spray,uv*vec2(.132,.017)+.006*ripple.xw);
    vec4 lace=texture2D(spray,uv*vec2(.247,.217)+.0031*strands.yx);
    float swift=mix(strands.a,strands.r,.34);
    float foam=smoothstep(.224,.798,.36*surge.r+.248*ripple.g+.293*swift+.159*lace.y+.248*down);
    float extent=down*.169+.146*ripple.a;
    float alpha=smoothstep(.0,.124+extent,edge+.146*(strands.a-.271));
    alpha*=.694+.306*foam;
    float vein=smoothstep(.241,.728,.28*ripple.g+.473*strands.g+.192*surge.y+.133*lace.a);
    float sheen=.637+.349*vein+.136*swift+.231*surge.b;
    vec3 cold=mix(vec3(.087,.187,.206),vec3(.42,.574,.614),sheen*.681);
    vec3 white=vec3(.78,.864,.919)*sheen;
    vec3 outflow=mix(cold,white,foam);
    float holes=smoothstep(.076,.312,.381*surge.w+.216*ripple.a+.317*strands.b+.11*lace.g-.138*down);
    alpha*=mix(.324,1.,holes);
    alpha*=smoothstep(-.094,-.066,path.y);
    if(alpha<.023)discard;
    gl_FragColor=vec4(aerial(outflow),alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
function splashPool() {
  const body = grid(
    (u, v) => {
      const t = TAU * u
      return V(10.39 * cos(t) * v, 0.103, 3.316 + 4.883 * sin(t) * v)
    },
    88,
    13,
    { wrapU: true },
  )
  return body
}
const poolVertex = `
 varying vec3 spot;
 varying float depthToEye;
 void main(){
   spot=position;
   vec4 at=modelViewMatrix*instanceMatrix*vec4(position,1.);
   depthToEye=length(at.xyz);
   gl_Position=projectionMatrix*at;
 }`
const surgeLight =
  scatter +
  `
 varying vec3 spot;
 void main(){
   vec2 local=spot.xz-vec2(0.,3.754);
   vec2 flow=vec2(dot(local,vec2(.668,.742)),length(local));
   vec4 crest=texture2D(spray,(flow-vec2(.093,.743)*fallingTime)*.0063);
   vec4 detail=texture2D(spray,(flow-vec2(.017,.816)*fallingTime)*.073+crest.rg*.006);
   float radius=length(local*vec2(.63,1.));
   float wake=1.-smoothstep(1.84,4.189,radius-crest.x*1.48);
   float gloss=sin(radius*12.7-7.463*fallingTime+2.39*crest.b);
   float breaks=smoothstep(.17,.684,crest.y*.461+.347*detail.r+.64*wake-.181+.121*gloss);
   vec3 color=mix(vec3(.029,.116,.121),vec3(.513,.67,.682),breaks)*(.573+.516*detail.b);
   color+=.191*vec3(.81,.92,1.)*smoothstep(.833,.973,gloss*detail.x);
   gl_FragColor=vec4(aerial(color),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }
`
function spindrift(id) {
  const r = seed(838719 + id * 734)
  const { rise, streams } = falls[id]
  const p = [],
    uv = [],
    colors = [],
    idx = []
  for (let k = 0; k < 1071; k++) {
    const mode = k < 114 ? 0 : k < 471 ? 1 : 2
    const j = Math.floor(r() * streams.length)
    const [x, w, z] = streams[j]
    const u = x + w * 1.136 * signed(r) * 0.5
    const c = r(),
      t = r()
    const reach = z + signed(r) * 0.497
    const n = p.length / 3
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      p.push(u, rise, reach)
      uv.push(a, b)
      colors.push(c, t, mode)
    }
    idx.push(n, n + 1, n + 2, n + 2, n + 3, n)
  }
  const g = new T.BufferGeometry()
  g.setIndex(idx)
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.boundingBox = new T.Box3(V(-13.1, -0.3, -0.6), V(13.1, rise + 2, 16.317))
  g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere())
  return g
}
const plumeVertex = `
 uniform float fallingTime;
 varying vec2 disc;
 varying float depthToEye;
 varying vec3 state;
 void main(){
   float steam=1.-step(.5,color.z);
   float drops=step(1.5,color.z);
   float impact=1.-steam-drops;
   float scale=length(instanceMatrix[1].xyz);
   float duration=steam*3.74+drops*sqrt(.204*position.y)+impact*.872;
   float age=fract(fallingTime/(duration*sqrt(scale))+color.x);
   float noise=color.y*36.313;
   float gravity=age*age;
   float gust=sin(fallingTime*.917+noise);
   float h=steam*age*(3.284+3.361*color.y)+impact*age*(1.-age)*(1.213+7.447*color.y)
         +drops*(position.y*(1.-gravity));
   float x=position.x+(steam*3.489*age+1.914*impact*age+.893*gravity*drops)*cos(noise);
   float z=position.z*(1.-drops+drops*age)+steam*(4.371*age+gust)+impact*age*(1.+1.818*color.y)+drops*.826*age*gust;
   vec4 at=modelViewMatrix*instanceMatrix*vec4(x,h+.249,z,1.);
   float radius=.838+1.56*color.y;
   vec2 span=steam*vec2(2.11,1.417)*(1.016+.86*age)
     +impact*vec2(.073,.147)+drops*vec2(.047,.542)*(.367+age);
   at.xy+=span*radius*uv*scale;
   float light=smoothstep(.0,.196,age)*(1.-smoothstep(.49,.947,age));
   state=vec3(steam,color.x,light*(.174*steam+.363*impact+.38*drops));
   disc=uv;
   depthToEye=length(at.xyz);
   gl_Position=projectionMatrix*at;
 }`
const plumeLight =
  scatter +
  `
 varying vec2 disc;
 varying vec3 state;
 void main(){
    vec2 curl=disc*.018+state.y*vec2(.317,.716)+fallingTime*.00239;
    float fog=texture2D(spray,curl).r;
    float sky=texture2D(spray,curl*4.8+fog*.031).a;
    float r=length(disc)+(fog-.5)*.351+(sky-.5)*.241;
    float alpha=(1.-smoothstep(.076,1.,r))*state.z;
    alpha*=smoothstep(.736,4.216,depthToEye);
    if(alpha<.005)discard;
    gl_FragColor=vec4(aerial(vec3(.759,.881,.953)*(.814+.49*sky)),alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
 }
`

export function waterfallFamily(uniforms) {
  const skin = (vertexShader, fragmentShader, vertexColors, transparent) =>
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      transparent,
      depthWrite: !transparent,
      vertexColors,
      side: T.DoubleSide,
      forceSinglePass: true,
    })
  const far = { variants: true, far: 619 }
  const river = skin(flowVertex, flowLight, true, true)
  const droplets = skin(plumeVertex, plumeLight, true, true)
  const foam = skin(poolVertex, surgeLight, false, false)
  return {
    escarpment: surface([0, 1, 2].map(cliffBody), mossyRock(), { ...far, receive: true }),
    curtain: surface([0, 1, 2].map(waterVeil), river, { ...far, pad: 1, penumbra: false }),
    spindrift: surface([0, 1, 2].map(spindrift), droplets, {
      ...far,
      far: 251,
      pad: 3,
      mirror: false,
      penumbra: false,
    }),
    basin: surface(splashPool(), foam, { far: 188, penumbra: false }),
  }
}
export function waterfallSound(s, sites) {
  let gain = 0,
    pan = 0
  for (const site of sites) {
    const range = Math.abs(s.d - site.at)
    const intensity = (1 - smooth(3.11, 164, range)) ** 2
    if (intensity > gain) {
      gain = intensity
      pan = site.side * (0.153 + 0.717 / (1 + 0.067 * range))
    }
  }
  return { gain, pan }
}
export function cascades(parent) {
  const uniforms = {
    spray: { value: grain() },
    fallingTime: { value: 0 },
    haze: { value: C(0xd5dddd) },
    density: { value: 0.007 },
  }
  let bank = null,
    key = -9,
    sites = []
  function update(s, pose, camera, h, spec) {
    const k = cell(s.d)
    if (key !== k) {
      key = k
      sites = outposts(s.d, 2).filter((site) => site.kind === 'falls')
      if (!sites.length) {
        if (bank) bank.root.visible = false
        return
      }
      if (!bank) bank = grove(parent, 'Granite flumes and spray', waterfallFamily(uniforms))
      bank.reset()
      bank.root.visible = true
      for (const site of sites) {
        const tint = C(0xc1d2c0).lerp(C(0xffe4c9), site.variant * 0.319)
        for (const part of ['escarpment', 'basin', 'curtain', 'spindrift']) {
          bank.add(
            part,
            site.base,
            site.turn,
            site.scale,
            part === 'escarpment' ? tint : 0xffffff,
            site.variant,
          )
        }
      }
    }
    if (!bank?.root.visible) return
    uniforms.fallingTime.value = s.clock
    if (spec) {
      uniforms.haze.value.set(spec.fog)
      uniforms.density.value = spec.density
    }
    bank.show(camera, h, pose.origin)
    return waterfallSound(s, sites)
  }
  return {
    update,
    get bank() {
      return bank
    },
  }
}
