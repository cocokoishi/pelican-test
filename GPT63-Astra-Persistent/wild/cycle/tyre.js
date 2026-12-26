import { T, V, TAU, sin, cos, abs, smooth, lerp, wrap, seed, torus, part } from '../lib/space.js'
import { illustrated, type } from '../lib/lettering.js'
import { mottled } from '../lib/grain.js'
import { turn } from './machine.js'
import { radius } from './fit.js'

export const freeRadius = radius + 0.00245,
  casing = 0.0196
const profileRadius = freeRadius - casing
const arc = 1.19
const repeats = 138
const tyreWidth = 2 * casing

function sideStamp() {
  return illustrated(
    'Touring tyre · fibrous sidewall',
    8192,
    128,
    (ctx, w, h) => {
      const rng = seed(811001)
      const fill = ctx.createLinearGradient(0, 0, 0, h)
      for (const [p, c] of [
        [0, '#473829'],
        [0.16, '#987853'],
        [0.34, '#ad885b'],
        [0.66, '#a17d57'],
        [0.83, '#97764f'],
        [1, '#302b25'],
      ])
        fill.addColorStop(p, c)
      ctx.fillStyle = fill
      ctx.fillRect(0, 0, w, h)
      for (let x = 0; x < w + h; x += 3.5) {
        for (const sign of [-1, 1]) {
          ctx.strokeStyle = sign < 0 ? 'rgba(255,243,194,.147)' : 'rgba(35,26,19,.112)'
          ctx.lineWidth = 0.72 + rng() * 0.85
          ctx.beginPath()
          ctx.moveTo(x - h * 0.5 * (1 + sign), 0)
          ctx.lineTo(x - h * 0.5 * (1 - sign), h)
          ctx.stroke()
        }
      }
      for (let y = 0; y < h; y++) {
        ctx.fillStyle = rng() < 0.5 ? 'rgba(22,15,9,.05)' : 'rgba(255,248,218,.038)'
        ctx.fillRect(0, y, w, 1)
      }
      for (const y of [7, 11, h - 15, h - 9]) {
        ctx.fillStyle = '#433426'
        ctx.fillRect(0, y, w, 1.5)
        ctx.fillStyle = '#c6a36b'
        ctx.fillRect(0, y + 2, w, 1)
      }
      const ink = '#2a2219'
      for (const offset of [0, w / 2]) {
        const mid = offset + w * 0.195
        type(ctx, 'A S T R A', mid, h * 0.5, 56, ink, 'sans-serif', 900, -1)
        type(ctx, 'R A N D O N N E U R', mid + 332, h * 0.501, 27, ink, 'sans-serif', 700, 1.4)
        type(
          ctx,
          '38 – 622     /     700 × 38 C',
          offset + w * 0.359,
          h * 0.472,
          29,
          ink,
          'sans-serif',
          800,
          1.6,
        )
        type(
          ctx,
          'M A D E   F O R   C O A S T   R O A D S',
          offset + w * 0.359,
          h * 0.721,
          14,
          ink,
          'sans-serif',
          700,
          2,
        )
        type(
          ctx,
          'ALL WEATHER    •    FOLDING BEAD',
          offset + w * 0.069,
          h * 0.51,
          20,
          ink,
          'sans-serif',
          600,
          1.4,
        )
        for (let i = 0; i < 3; i++) {
          ctx.beginPath()
          const x = mid - 196 - i * 20
          ctx.moveTo(x, h * 0.52)
          ctx.lineTo(x - 24, h * 0.29)
          ctx.lineTo(x - 13, h * 0.29)
          ctx.lineTo(x + 10, h * 0.52)
          ctx.lineTo(x - 13, h * 0.721)
          ctx.lineTo(x - 24, h * 0.721)
          ctx.fillStyle = ink
          ctx.fill()
        }
      }
      for (let i = 0; i < 112000; i++) {
        ctx.fillStyle = rng() < 0.53 ? 'rgba(65,36,19,.17)' : 'rgba(243,215,168,.14)'
        ctx.fillRect(w * rng(), h * rng(), 0.477 + rng() * 2, 0.658 + rng() * 1.06)
      }
    },
    { repeat: true },
  )
}

let tread
function tyreNormal() {
  if (tread) return tread
  // One repeating pitch of the tread. Both the large diagonal grooves
  // and the fine wet-weather sipes have bevelled walls.
  const W = 176,
    H = 480,
    pattern = new Float32Array(W * H)
  const rng = seed(59001)
  const dst = (x) => abs(wrap(x + 0.5) - 0.5)
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const u = i / W
      const v = (j / (H - 1)) * 2 - 1,
        a = abs(v)
      const phase = u + 1.24 * a - 0.42 * a * a + (v > 0 ? 0.5 : 0)
      const groove = 1 - smooth(0.044, 0.126, dst(phase))
      const spine = 1 - smooth(0.013, 0.04, abs(a - 0.257 - 0.026 * sin(TAU * u)))
      const side = 1 - smooth(0.011, 0.043, abs(a - 0.64 - 0.051 * sin(phase * TAU)))
      const pin = 1 - smooth(0.007, 0.026, dst(phase + 0.43 - 0.62 * a))
      const wet = smooth(0.827, 0.616, a) * pin
      const chevron = groove * smooth(0.116, 0.301, a) * smooth(0.966, 0.786, a)
      const edge = 1 - smooth(0.009, 0.031, abs(a - 0.874))
      const raised = 1 - 0.64 * Math.max(chevron, spine, side, 0.37 * wet, 0.64 * edge)
      pattern[j * W + i] = raised + (rng() - 0.5) * 0.074
    }
  const texels = new Uint8Array(W * H * 4),
    k = (i, j) => pattern[((i + W) % W) + Math.min(H - 1, Math.max(j, 0)) * W]
  const normal = V()
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const dx = k(i - 1, j) - k(i + 1, j)
      const dy = k(i, j - 1) - k(i, j + 1)
      normal.set(dx * 5.4, dy * 4.9, 1).normalize()
      const offset = (j * W + i) * 4
      texels[offset] = Math.round(127.5 * (1 + normal.x))
      texels[offset + 1] = Math.round(127.5 * (1 + normal.y))
      texels[offset + 2] = Math.round(127.5 * (1 + normal.z))
      texels[offset + 3] = Math.round(239 * pattern[j * W + i])
    }
  tread = new T.DataTexture(texels, W, H, T.RGBAFormat)
  tread.wrapS = T.RepeatWrapping
  tread.wrapT = T.ClampToEdgeWrapping
  tread.repeat.x = repeats
  tread.generateMipmaps = true
  tread.magFilter = T.LinearFilter
  tread.minFilter = T.LinearMipmapLinearFilter
  tread.anisotropy = 16
  tread.name = 'Directional tread'
  tread.needsUpdate = true
  return tread
}
function flatten(material, contact) {
  const init = material.onBeforeCompile,
    id = material.customProgramCacheKey() + '-loaded'
  material.customProgramCacheKey = () => id
  material.onBeforeCompile = (shader, r) => {
    init.call(material, shader, r)
    shader.uniforms.contact = contact
    shader.vertexShader =
      'uniform vec2 contact;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     float tyreY=dot(transformed.xy,contact);
     float compress=max(0.,-(tyreY+${radius.toFixed(6)}));
     transformed.xy+=contact*compress;
     transformed.z*=1.+.051*smoothstep(.317,.345,-tyreY);
   `,
      )
  }
  return material
}
function sidewall() {
  const m = new T.MeshStandardMaterial({ color: 0xf4ecdd, roughness: 0.817, map: sideStamp() })
  m.name = 'Gum sidewall'
  return mottled(
    m,
    'sidewall',
    `
   float sand=smoothstep(.59,.896,cloud.g*.7+cell.z*.3);
   diffuseColor.rgb*=.841+.261*cell.b+.118*pore.g;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.195,.112,.064),.245*sand);
 `,
  )
}
function rubber() {
  const m = new T.MeshStandardMaterial({ color: 0x222322, roughness: 0.76, normalMap: tyreNormal() })
  m.name = 'Wet road tread'
  return mottled(
    m,
    'tread',
    `
   float sand=smoothstep(.596,.847,cloud.y*.56+cell.x*.44);
   diffuseColor.rgb*=.875+.211*pore.r+.056*cell.b;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.123,.074,.052),.262*sand);
   #ifdef USE_NORMALMAP
     float cavity=texture2D(normalMap,vNormalMapUv).a;
     diffuseColor.rgb*=.339+.753*cavity;
   #endif
 `,
    `roughnessFactor*=.76+.27*cell.x+.154*pore.b;`,
  )
}
// Carry the contact vector in wheel coordinates. The tread rotates, the
// patch of rubber compressed by the ground always remains at six o'clock.
export function tyre(parent, m) {
  const contact = { value: new T.Vector2(0, 1) }
  const material = flatten(rubber(), contact)
  const sides = flatten(sidewall(), contact)
  const extent = { value: 0 }
  const previous = sides.onBeforeCompile
  sides.onBeforeCompile = (shader, r) => {
    previous(shader, r)
    shader.uniforms.exposureArc = extent
    shader.fragmentShader =
      'uniform float exposureArc;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #ifdef USE_MAP
      vec4 imprint=texture2D(map,vMapUv);
      if(exposureArc>.00041){
        for(int step=1;step<=6;step++){
          vec2 travel=vec2(exposureArc*float(step)/6.,0.);
          imprint+=texture2D(map,vMapUv+travel)+texture2D(map,vMapUv-travel);
        }
        imprint/=13.;
      }
      diffuseColor*=imprint;
      #endif
    `,
      )
  }
  const sections = Array.from({ length: 31 }, (_, i) => {
    const a = lerp(-arc, arc, i / 30)
    return [casing * sin(a), profileRadius + casing * cos(a)]
  })
  const depth = flatten(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), contact)
  const g = turn('Round crown', sections, 288)
  part(parent, 'Round crown', g, material).customDepthMaterial = depth
  for (const s of [-1, 1]) {
    const profile = [
      [0.0178, 0.3344],
      [0.0186, 0.33235],
      [0.0192, 0.3293],
      [0.0196, 0.3256],
      [0.01937, 0.3224],
      [0.01849, 0.3192],
      [0.01666, 0.31566],
      [0.01472, 0.3126],
      [0.01336, 0.3092],
      [0.01216, 0.3069],
      [0.0109, 0.3061],
    ].map(([z, r]) => [s * z, r])
    const geo = turn('Sidewall', profile, 288, {
      flip: s < 0,
      uv: (u, i, row) => [s === 1 ? 1 - u : u, (row[1] - 0.3061) / 0.0283],
    })
    part(parent, 'Moulded tan wall', geo, sides).customDepthMaterial = depth
    for (const [z, r, width] of [
      [0.0187, 0.3323, 0.00068],
      [0.01932, 0.3304, 0.00036],
      [0.01458, 0.3115, 0.00069],
    ]) {
      torus(parent, 'Mould bead', m.rubber, 0, 0, s * z, r, width, 224, 7)
    }
  }
  return {
    width: tyreWidth,
    roll(theta, speed = 0) {
      extent.value = Math.min(0.026, Math.abs(speed) / (radius * TAU * 470))
      material.normalScale.x = 1 - 0.76 * smooth(0, 7, Math.abs(speed))
      material.normalScale.y = 1 - 0.6 * smooth(0, 7, Math.abs(speed))
      contact.value.set(sin(theta), cos(theta))
    },
  }
}
