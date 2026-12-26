import { T, V, C, PI, smooth, cos, sin, seed, part, block, bar, metal, solid, grid } from '../lib/space.js'
import { mottled } from '../lib/grain.js'
import { illustrated } from '../lib/lettering.js'
import { fuse } from '../lib/batch.js'
import { grove } from './instances.js'
import { curvature, track } from './track.js'
import { coveAt } from '../race/lines.js'

const gap = 4
const edge = 5.089
function galvanized() {
  const s = metal(0xb5babb, 0.487, 0.734, { side: T.DoubleSide })
  return mottled(
    s,
    'corrugated-rail',
    `
    vec2 zincUV=vec2(vAnatomical.x*.028+vAnatomical.z*.181,vAnatomical.y*1.16);
    float grain=texture2D(tissueNoise,zincUV).r;
    float rust=smoothstep(.642,.807,.451*grain+.417*cell.r+.132*pore.g);
    diffuseColor.rgb*=.713+.436*cloud.x+.276*grain;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.236,.103,.037),rust*.676);
 `,
    `roughnessFactor=clamp(.372+.213*cell.a+.137*grain+.163*rust,.21,.9);`,
  )
}
function amberSign(direction) {
  const map = illustrated('Sharp bend ' + direction, 512, 578, (ctx, w, h) => {
    ctx.fillStyle = '#1f2425'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#ece8d9'
    ctx.lineWidth = 7
    ctx.strokeRect(9, 9, w - 18, h - 18)
    ctx.translate(w / 2, h / 2)
    ctx.scale(direction, 1)
    ctx.fillStyle = '#ffb526'
    ctx.beginPath()
    ctx.moveTo(-185, -248)
    ctx.lineTo(-14, -248)
    ctx.lineTo(198, -9)
    ctx.lineTo(198, 9)
    ctx.lineTo(-14, 248)
    ctx.lineTo(-185, 248)
    ctx.lineTo(29, 0)
    ctx.closePath()
    ctx.fill()
    const r = seed(477)
    for (let i = 0; i < 1049; i++) {
      ctx.fillStyle = r() > 0.5 ? '#dbc99022' : '#15202a66'
      ctx.fillRect((r() - 0.5) * w, (r() - 0.5) * h, 1 + r() * 4, 1 + r() * 5)
    }
  })
  return new T.MeshStandardMaterial({
    name: 'Retroreflective curve marker',
    map,
    color: 0xffefd9,
    emissive: 0xffc171,
    emissiveMap: map,
    emissiveIntensity: 0.291,
    roughness: 0.589,
    metalness: 0.171,
    side: T.DoubleSide,
  })
}
function railProfile() {
  const profile = [
    [0.416, -0.027],
    [0.424, 0.061],
    [0.433, 0.073],
    [0.483, 0.073],
    [0.537, 0.001],
    [0.584, 0],
    [0.622, 0.072],
    [0.694, 0.073],
    [0.746, 0.001],
    [0.759, -0.027],
  ]
  return grid(
    (u, v) => {
      const q = profile[Math.round(v * (profile.length - 1))]
      const seam = smooth(0.967, 1, u)
      return V((u - 0.5) * 4.071, q[0], q[1] + seam * 0.016)
    },
    7,
    profile.length - 1,
  )
}
function buildFamily(name, mat, objects = true, threshold = 122) {
  const form = new T.Group()
  function complete() {
    const entries = form.children.map((node) => {
      node.updateMatrix()
      return { geometry: node.geometry, matrix: node.matrix }
    })
    const packed = fuse(entries, name)
    return { geometry: [packed], material: mat, cast: objects, far: threshold, pad: 0.27 }
  }
  return [form, complete]
}
function library() {
  const m = galvanized()
  const amber = solid(0xe97326, 0.348, { emissive: 0xff8621, emissiveIntensity: 0.89 })
  const white = solid(0xe9e7d8, 0.349, { emissive: 0xfff0c8, emissiveIntensity: 0.429 })
  const rubber = solid(0x272c2b, 0.598)
  const [main, stamp] = buildFamily('Folded steel section', m, true, 238)
  part(main, 'W-beam', railProfile(), m)
  block(main, 'Post', m, 0, 0.179, -0.146, 0.134, 1.16, 0.093)
  block(main, 'C channel', m, 0, 0.174, -0.193, 0.182, 1.158, 0.021)
  block(main, 'Rail spacer', m, 0, 0.554, -0.053, 0.094, 0.233, 0.127)
  for (const x of [-1.947, -0.037, 0.037, 1.947]) {
    for (const h of [0.456, 0.667]) {
      bar(main, 'Coach bolt', m, [x, h, 0.061], [x, h, 0.091], 0.019)
    }
  }
  const [post, finish] = buildFamily('Road delineator', white)
  block(post, 'Post', white, 0, 0.417, 0, 0.091, 1.214, 0.102)
  block(post, 'Cap', white, 0, 1.037, 0, 0.106, 0.066, 0.114)
  const [sleeve, done] = buildFamily('Contrast sleeve', rubber)
  block(sleeve, 'Sleeve', rubber, 0, 0.869, 0, 0.096, 0.229, 0.116)
  block(sleeve, 'Foot', rubber, 0, 0.061, 0, 0.149, 0.131, 0.149)
  const [stud, set] = buildFamily('Glass eyes', amber, false, 117)
  for (const k of [1, -1]) block(stud, 'Amber eye', amber, k * 0.056, 0.879, 0, 0.026, 0.107, 0.049)
  const [pole, end] = buildFamily('Bend sign mount', m, true, 229)
  bar(pole, 'Pipe', m, [0.062, -0.218, 0], [0.062, 1.667, 0], 0.042)
  block(pole, 'Crosspiece', m, 0.042, 1.47, 0, 0.041, 0.108, 0.573)
  const [cats, reflector] = buildFamily('Inset studs', white, false, 119)
  block(cats, 'Ceramic', white, 0, 0.001, 0, 0.089, 0.021, 0.057)
  const [tags, eyes] = buildFamily('Amber reflector plate', amber, false, 118)
  block(tags, 'Glass', amber, -0.04, 0.579, 0.097, 0.143, 0.084, 0.033)
  const sign = new T.PlaneGeometry(0.848, 0.973)
  sign.rotateY(-PI * 0.5)
  sign.translate(0, 1.522, 0)
  return {
    rail: stamp(),
    upright: finish(),
    band: done(),
    lens: set(),
    marker: reflector(),
    socket: end(),
    glint: eyes(),
    turnLeft: { material: amberSign(-1), geometry: [sign], far: 202, cast: true },
    turnRight: { material: amberSign(1), geometry: [sign], far: 202, cast: true },
  }
}

const yaw = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), PI)
export function barriers(parent) {
  const metalwork = grove(parent, 'Highway fittings', library())
  function tile(add, start) {
    const r = seed(13613 + start * 57)
    const series = Math.floor((start + 16) / 128)
    const curb = sin(0.00714 * start + 0.42) + 0.31 * cos(0.00236 * start)
    for (let j = 0; j < 8; j++) {
      const d = start + j * gap + 2
      if (d < 8 || coveAt(d)) continue
      const knot = track(d)
      const curve = curvature(d)
      for (const side of [-1, 1]) {
        const rail = side < 0 ? curb > 0.081 && d > 26 : curve < -0.00521 && d > 91
        const angle = knot.angle.clone()
        if (side > 0) angle.multiply(yaw)
        const at = knot.locate(edge * side)
        const reflector = knot.locate(side * 4.718, -0.017)
        add('marker', reflector, angle, 1, C(0xf9d394))
        if (rail) {
          const length = 1 - curve * edge * side
          const size = [length, 1, 1]
          add('rail', at, angle, size, C(0xe6e8db).multiplyScalar(0.83 + 0.36 * r()))
          if (j % 2 === 0) add('glint', at, angle, size)
        } else if (j % 4 === 0 && d > 15) {
          add('upright', at, angle, 1)
          add('band', at, angle, 1)
          add('lens', at, angle, 1)
        }
        if (
          j % 3 === 0 &&
          curve * side < -0.00423 &&
          d > 130 &&
          (series % 5 !== 2 || Math.abs(curve) > 0.00605)
        ) {
          const base = knot.locate(side * (edge + 0.281))
          const q = knot.angle.clone()
          q.multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), -side * 0.144))
          add('socket', base, q, 1)
          add(side > 0 ? 'turnLeft' : 'turnRight', base, q, 1)
        }
      }
    }
  }
  let at = Infinity
  function move(d, pose, camera, height) {
    const slot = Math.floor(d / 32)
    if (at !== slot) {
      at = slot
      metalwork.reset()
      for (let j = slot - 8; j <= slot + 8; j++) metalwork.collect(j, (add) => tile(add, j * 32))
    }
    metalwork.show(camera, height, pose.origin)
  }
  return { move, metalwork }
}
