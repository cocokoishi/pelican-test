import {
  T,
  V,
  smooth,
  PI,
  grid,
  attr,
  solid,
  metal,
  part,
  block,
  bar,
  group,
  wire,
  seed,
} from '../lib/space.js'
import { flags } from './slalom.js'
import { obstruction } from './hurdles.js'
import { batch } from '../lib/batch.js'
import { illustrated, type } from '../lib/lettering.js'
import { track } from '../coast/track.js'
import { reflected } from '../coast/reflection.js'
import { abutments, marineConcrete } from './bridge.js'
import { total } from './course.js'
import { along, rampHeight } from './lines.js'

function stencil(name, draw, w = 512, h = 512) {
  const image = illustrated('Circuit · ' + name, w, h, (ctx, a, b) => {
    draw(ctx, a, b)
    const rng = seed(9457)
    // Worn silk-screen ink and streaks running in the grain.
    for (let i = 0; i < 3955; i++) {
      ctx.globalAlpha = 0.02 + 0.19 * rng()
      ctx.fillStyle = i % 2 ? '#101715' : '#fff9d9'
      ctx.fillRect(a * rng(), b * rng(), 0.4 + 3 * rng(), 0.6 + 7 * rng())
    }
    ctx.globalAlpha = 1
  })
  return image
}
function chevron(ctx, x, y, w, h, color) {
  ctx.beginPath()
  ctx.moveTo(x - w / 2, y + h * 0.55)
  ctx.lineTo(x, y - h * 0.27)
  ctx.lineTo(x + w / 2, y + h * 0.55)
  ctx.lineTo(x + w / 2, y)
  ctx.lineTo(x, y - h * 0.806)
  ctx.lineTo(x - w / 2, y)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
}
function check(ctx, x, y, w, h, nx, ny) {
  const a = w / nx,
    b = h / ny
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      ctx.fillStyle = (i + j) % 2 ? '#1e2524' : '#fff8ed'
      ctx.fillRect(x + i * a, y + j * b, a + 0.36, b + 0.36)
    }
}
function badge(ctx, x, y, r, c) {
  ctx.save()
  ctx.translate(x, y)
  ctx.strokeStyle = c
  ctx.lineWidth = 0.082 * r
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-r, -0.22 * r)
  ctx.quadraticCurveTo(-0.07 * r, 0.06 * r, 0.06 * r, -0.19 * r)
  ctx.quadraticCurveTo(0.447 * r, -0.87 * r, r, -0.14 * r)
  ctx.lineTo(0.47 * r, -0.14 * r)
  ctx.quadraticCurveTo(0.16 * r, 0.67 * r, -0.936 * r, 0.31 * r)
  ctx.moveTo(-0.84 * r, 0.56 * r)
  ctx.quadraticCurveTo(-0.19 * r, 0.94 * r, 0.32 * r, 0.427 * r)
  ctx.stroke()
  ctx.restore()
}
function deckPaint(jump) {
  return stencil(
    jump ? 'launch' : 'boost',
    (ctx, w, h) => {
      ctx.fillStyle = jump ? '#80664d' : '#252b2c'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 54; i++) {
        ctx.fillStyle = i % 3 ? '#5b4730' : '#3e321e'
        ctx.fillRect(0, (h * i) / 54, w, 1.2)
        ctx.fillStyle = '#baa782'
        ctx.fillRect(0, (h * i) / 54 + 1.2, w, 0.85)
      }
      if (jump) {
        ctx.fillStyle = '#262923'
        for (let i = 0; i <= 8; i++) ctx.fillRect((w * i) / 8, 0, 1.7, h)
        ctx.fillStyle = '#f1c66b'
        for (let i = 0; i < 8; i++)
          for (let j = 0; j < 25; j++) {
            ctx.fillRect(w * (0.016 + i / 8), (j * h) / 25, 3, 3)
            ctx.fillRect(w * (0.109 + i / 8), (j * h) / 25, 3, 3)
          }
      }
      ctx.fillStyle = jump ? '#1b2725' : '#c88221'
      ctx.fillRect(0, 0, w * 0.042, h)
      ctx.fillRect(w * 0.958, 0, w * 0.042, h)
      ctx.fillStyle = '#eee7c9'
      ctx.fillRect(w * 0.045, 0, w * 0.008, h)
      ctx.fillRect(w * 0.947, 0, w * 0.008, h)
      for (let i = 0; i < (jump ? 4 : 3); i++) {
        const y = h * ((jump ? 0.242 : 0.218) + i * (jump ? 0.217 : 0.29))
        chevron(ctx, w * 0.5, y, w * 0.677, h * 0.161, '#26241f')
        chevron(ctx, w * 0.5, y, w * 0.604, h * 0.132, jump ? '#ffeac1' : '#ffbd29')
      }
      if (jump) check(ctx, 0, 0, w, h * 0.087, 19, 3)
      else {
        ctx.fillStyle = '#fff2c6'
        for (let j = 0; j < 21; j++)
          for (const k of [0.067, 0.917]) ctx.fillRect(w * k, (h * j) / 21, w * 0.016, h * 0.022)
      }
    },
    768,
    1024,
  )
}
function flagPaint(air) {
  return stencil(
    air ? 'streamer' : 'sail',
    (ctx, w, h) => {
      ctx.fillStyle = air ? '#ed641a' : '#dba31c'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#172c30'
      ctx.fillRect(0, h * 0.49, w, h * 0.32)
      check(ctx, 0, h * 0.89, w, h * 0.11, 5, 5)
      badge(ctx, w * 0.51, h * 0.149, w * 0.377, '#10222b')
      for (let i = 0; i < 3; i++)
        chevron(ctx, w * 0.5, h * (0.294 + 0.061 * i), w * 0.737, h * 0.041, '#fff9e6')
      ctx.save()
      ctx.translate(w * 0.497, h * 0.649)
      ctx.rotate(-PI / 2)
      type(ctx, air ? 'FLIGHT' : 'APEX', 0, 0, w * 0.523, '#f2edd8', 'sans-serif', 900, w * 0.041, h * 0.274)
      ctx.restore()
      ctx.fillStyle = '#fff6d0'
      ctx.fillRect(w * 0.038, 0, w * 0.013, h)
      ctx.fillRect(w * 0.942, 0, w * 0.013, h)
    },
    224,
    1024,
  )
}
function gantryPaint(final = false) {
  return stencil(
    final ? 'finish' : 'split',
    (ctx, w, h) => {
      ctx.fillStyle = '#193031'
      ctx.fillRect(0, 0, w, h)
      type(
        ctx,
        final ? 'FINISH   /   460.8  KM' : 'COASTAL   GRAND   PRIX',
        w * 0.5,
        h * 0.501,
        h * 0.496,
        '#fff2d7',
        'sans-serif',
        900,
        8,
        w * 0.643,
      )
      for (const x of [0.018, 0.866]) check(ctx, w * x, h * 0.121, w * 0.116, h * 0.758, 6, 4)
      ctx.fillStyle = '#ffbc3f'
      ctx.fillRect(0, h * 0.923, w, h * 0.077)
    },
    2048,
    220,
  )
}
function crashPaint() {
  return stencil(
    'caution',
    (ctx, w, h) => {
      ctx.fillStyle = '#db3b1b'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#fff3ce'
      for (let i = -1; i < 5; i++) {
        const x = i * w * 0.256
        ctx.beginPath()
        ctx.moveTo(x, h)
        ctx.lineTo(x + h * 0.58, 0)
        ctx.lineTo(x + h * 0.58 + w * 0.127, 0)
        ctx.lineTo(x + w * 0.127, h)
        ctx.fill()
      }
      ctx.strokeStyle = '#2d312e'
      ctx.lineWidth = 12
      ctx.strokeRect(0, 0, w, h)
    },
    1024,
    254,
  )
}
function enamel(name, map, power = 0.03) {
  return new T.MeshStandardMaterial({
    name,
    map,
    roughness: 0.618,
    metalness: 0.116,
    emissive: 0xffdfae,
    emissiveIntensity: power,
    emissiveMap: map,
    side: T.DoubleSide,
  })
}
function stock() {
  const mat = {
    concrete: marineConcrete(),
    pole: metal(0x9d9f95, 0.373, 0.748),
    black: metal(0x252d2e, 0.421, 0.658),
    white: solid(0xe6dfcd, 0.721),
    red: solid(0xc13619, 0.621),
    yellow: solid(0xfeb02f, 0.581),
    amber: solid(0xffb726, 0.363, { emissive: 0xffa10c, emissiveIntensity: 2.516 }),
    ruby: solid(0xff3716, 0.294, { emissive: 0xff2711, emissiveIntensity: 2.41 }),
    pearl: solid(0xffede2, 0.376, { emissive: 0xffdf94, emissiveIntensity: 3.63 }),
    plywood: solid(0x825331, 0.826),
    nose: enamel('Caution', crashPaint(), 0.176),
    ramp: enamel('Birch deck', deckPaint(true), 0.153),
    pad: enamel('Amber sprint plates', deckPaint(false), 0.749),
    marker: enamel('Flag', flagPaint(false), 0.148),
    wind: enamel('Updraft', flagPaint(true), 0.269),
    split: enamel('Time gate', gantryPaint(), 0.263),
    finish: enamel('Finish line', gantryPaint(true), 0.381),
    check: enamel(
      'Chequered',
      stencil(
        'ink',
        (ctx, w, h) => {
          ctx.fillStyle = '#efaa3a'
          ctx.fillRect(0, 0, w, h)
          check(ctx, 0, h * 0.101, w, 0.798 * h, 26, 3)
        },
        1536,
        240,
      ),
      0.094,
    ),
  }
  const clock = { value: 0 }
  for (const cloth of [mat.marker, mat.wind]) {
    cloth.customProgramCacheKey = () => 'race-flag'
    cloth.onBeforeCompile = (shader) => {
      shader.uniforms.flagTime = clock
      shader.vertexShader =
        'uniform float flagTime;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
       #include <begin_vertex>
       float waveTime=flagTime*4.931+modelMatrix[3].y;
       float flicker=sin(waveTime-uv.y*6.82+uv.x*2.419);
       transformed.x+=(.016+.054*uv.x)*flicker;
       transformed.z+=.057*uv.x*sin(waveTime*1.134-uv.y*6.519);
       transformed.y+=.016*uv.x*flicker;
       `,
        )
    }
  }
  mat.posts = flags(mat)
  return { mat, clock }
}
function stretch(root, name, m, piece, width, start, end, level, offset = 0, n = 17, datum = root.position) {
  const paths = Array.from({ length: n + 1 }, (_, j) => track(start + (j / n) * (end - start)))
  const origin = datum
  const tex = []
  const g = grid(
    (u, v) => {
      const point = paths[Math.round(n * u)]
      const side = piece.z + offset + (v - 0.5) * width
      tex.push(v, u)
      return point.locate(side, -0.00128 * side * side + level(u, v)).sub(origin)
    },
    n,
    8,
    { flip: true },
  )
  g.setAttribute('uv', attr(tex, 2))
  return part(root, name, g, m, 0, 0, 0, false)
}
function panel(root, piece, m, isRamp) {
  const w = piece.width,
    L = isRamp ? piece.length : 7.91
  const start = piece.at - L
  const height = (t) => (isRamp ? rampHeight(t, piece.rise) + 0.029 : 0.026)
  stretch(root, 'Runway', isRamp ? m.ramp : m.pad, piece, w, start, piece.at, height)
  for (const side of [-1, 1]) {
    stretch(
      root,
      'LED',
      isRamp ? m.pearl : m.amber,
      piece,
      isRamp ? 0.071 : 0.094,
      start,
      piece.at,
      (t) => height(t) + 0.011,
      side * (w * 0.5 - 0.0567),
    )
    if (isRamp) {
      const inner = piece.z + side * (w * 0.5 - 0.082)
      const edge = []
      for (let j = 0; j < 15; j++) {
        const u = j / 14,
          d = start + u * L
        const st = track(d)
        const tip = st.locate(inner, height(u) - 0.06).sub(root.position)
        const shoe = st.locate(inner, 0.021).sub(root.position)
        edge.push(tip)
        if (j > 3 && j % 2 === 0) {
          bar(root, 'Tube', m.black, tip, shoe, 0.047)
          bar(root, 'Truss', m.pole, shoe, edge[j - 2], 0.032)
        }
      }
      wire(root, 'Edge', m.plywood, edge, 0.096, 9, 28)
    }
  }
  if (isRamp) {
    const at = track(piece.at)
    const bay = group(root, 'Ramp supports')
    bay.quaternion.copy(at.angle)
    block(bay, 'Apron', m.black, 0, piece.rise * 0.53, 0, 0.062, piece.rise * 0.973, w)
    for (let j = 0; j < 8; j++)
      block(bay, 'Rib', m.pole, 0.026, piece.rise * 0.47, w * (j / 8 - 0.44), 0.071, piece.rise, 0.041)
  }
  batch(root)
}
// High jumps need an open sky at the line. Put the transponders on
// independent side pylons there, clear even at full wingspan. The final
// straight has a measured apron for a two-sided finish bridge.
export function openSkyLine(item) {
  return along(item.at - 243, item.at).some((mark) => mark.type === 'ramp')
}
function panelFaces(root, m, x, y, z, w, h, angle = 0) {
  for (const side of [-1, 1]) {
    const display = part(root, 'Timing board', new T.PlaneGeometry(w, h), m, x * side, y, z)
    display.rotation.set(0, side * PI * 0.5, angle, 'YXZ')
  }
}
function gantry(root, m, piece) {
  const air = openSkyLine(piece)
  const final = piece.at === total
  root.userData.openAir = air
  const fabric = final ? m.finish : m.split
  for (const hand of [-1, 1]) {
    const side = hand * (air ? 6.532 : 5.637)
    block(root, 'Shoe', m.black, 0, -0.17, side, 1.18, 1.07, 0.544)
    for (const x of [-0.29, 0.29]) {
      bar(root, 'Column', m.pole, [x, -1.78, side], [x, 8.271, side], 0.067)
      bar(root, 'Lights', m.amber, [x, 0.189, side - hand * 0.157], [x, 8.092, side - hand * 0.157], 0.034)
    }
    for (let j = 0; j < 13; j++) {
      const x = 0.29 * (j % 2 ? 1 : -1)
      bar(root, 'Support', m.pole, [x, j * 0.621, side], [-x, (j + 1) * 0.621, side], 0.0411)
    }
    // Optical gate, two cameras and a radio aerial.
    for (const y of [0.396, 0.738, 4.77]) {
      block(root, 'Lens housing', m.black, -0.155, y, side - hand * 0.084, 0.392, 0.182, 0.347)
      bar(root, 'Sensor', m.ruby, [-0.202, y, side - hand * 0.248], [-0.202, y, side - hand * 0.296], 0.041)
    }
    bar(root, 'Receiver', m.black, [0, 7.924, side], [0, 8.832, side], 0.026)
    block(root, 'Indicator', m.ruby, 0, 8.842, side, 0.081, 0.091, 0.081)
    bar(root, 'Head', m.pole, [-0.293, 8.203, side], [0.293, 8.203, side], 0.056)
    if (air) {
      const z = side + 0.152 * hand
      block(root, 'Timing tower', m.black, 0, 4.355, z, 0.631, 7.214, 0.927)
      panelFaces(root, fabric, 0.328, 4.355, z, 7.128, 0.871, hand * PI * 0.5)
      bar(root, 'Strip', m.pearl, [0, 0.601, side - hand * 0.331], [0, 8.061, side - hand * 0.331], 0.039)
    }
  }
  if (!air) {
    block(root, 'Transponder', m.black, 0, 7.439, 0, 0.608, 1.182, 11.498)
    panelFaces(root, fabric, 0.323, 7.44, 0, 11.418, 1.096)
    for (const x of [-0.277, 0.277]) {
      block(root, 'Timing strip', m.pearl, x, 6.85, 0, 0.129, 0.047, 11.331)
      bar(root, 'Web', m.pole, [x, 8.179, -5.641], [x, 8.179, 5.641], 0.041)
    }
    if (final)
      for (let i = 0; i < 18; i++) {
        const z = (i - 8.5) * 0.601
        block(root, 'Flood', m.black, -0.343, 8.212, z, 0.271, 0.182, 0.354)
        block(root, 'Lens', m.pearl, -0.484, 8.198, z, 0.022, 0.117, 0.284)
      }
  }
  batch(root)
  const paint = group(root, 'Paint base')
  paint.quaternion.copy(root.quaternion).invert()
  // The ribbon follows the real road triangle normals on a curve.
  const imprint = stretch(
    paint,
    'Finish paint',
    m.check,
    piece,
    9.713,
    piece.at - 1.142,
    piece.at + 0.326,
    () => 0.022,
    0,
    5,
    root.position,
  )
  imprint.geometry.computeBoundingSphere()
}
function make(parent, item, m) {
  const anchor = track(item.at)
  const root = group(parent, item.type)
  root.position.copy(anchor.locate(item.z))
  let movable = null,
    masts = null
  if (['ramp', 'pad'].includes(item.type)) {
    if (item.alternate) panel(root, item.alternate, m, false)
    panel(root, item, m, item.type === 'ramp')
  } else {
    root.quaternion.copy(anchor.angle)
    if (item.type === 'line') gantry(root, m, item)
    else if (item.type === 'hurdle') movable = obstruction(root, item, m)
    else masts = m.posts.mount(root, item)
  }
  if (item.cut) abutments(root, item, m)
  reflected(root)
  const strips = []
  if (item.type === 'ramp' || item.type === 'pad') {
    const ramp = item.type === 'ramp'
    const base = track(item.at - (ramp ? item.length * 0.16 : 1.23))
    const y = ramp ? rampHeight(0.84, item.rise) + 0.096 : 0.084
    for (const side of [-1, 1]) strips.push(base.locate(item.z + side * (0.5 * item.width - 0.0567), y))
  } else if (item.type === 'line') {
    const open = root.userData.openAir
    for (const side of [-1, 1]) strips.push(anchor.locate(side * (open ? 6.201 : 3.28), open ? 4.24 : 6.82))
  }
  return { root, item, movable, masts, strips }
}
function dispose(root) {
  root.removeFromParent()
  root.traverse((obj) => {
    if (
      obj.isMesh &&
      !obj.geometry.userData.shared &&
      !obj.geometry.isBoxGeometry &&
      !obj.geometry.isCylinderGeometry &&
      !['BoxGeometry', 'CylinderGeometry', 'SphereGeometry'].includes(obj.geometry.type)
    )
      obj.geometry.dispose()
  })
}
export function markers(parent) {
  const host = group(parent, 'Regatta and timing marks')
  const { mat, clock } = stock()
  const active = new Map()
  let tile = -1
  const glow = V()
  function update(s, origin, lights = null, dark = 0) {
    const stage = Math.floor(s.d / 32)
    if (tile !== stage) {
      tile = stage
      for (const [key, obj] of active) {
        if (obj.item.at < s.d - 68 || obj.item.at > s.d + 391) {
          dispose(obj.root)
          active.delete(key)
        }
      }
      for (const entry of along(s.d - 36, s.d + 338)) {
        if (active.has(entry.id)) continue
        active.set(entry.id, make(host, entry, mat))
      }
    }
    clock.value = s.clock
    mat.posts.follow(s, active)
    host.position.copy(origin).negate()
    const power = lights ? smooth(0.22, 0.935, dark) : 0
    for (const { item, movable, masts, strips, root } of active.values()) {
      if (movable) movable.pose(s.wrecks?.get(item.id), s.clock)
      if (!power || Math.abs(item.at - s.d) > 52) continue
      if (masts) {
        // Aim from the actual flexible LED strip. Keep the moving origin
        // out of this transform, the shared lamp set removes it once.
        const high = item.type === 'air'
        for (const { base } of masts) {
          glow
            .set(-0.02, high ? 3.47 : 2.264, 0)
            .applyQuaternion(base.quaternion)
            .add(base.position)
            .applyQuaternion(root.quaternion)
            .add(root.position)
          lights.emit(glow, high ? 0xff7751 : 0xffc178, (high ? 5.43 : 3.61) * power, 11.17)
        }
      } else if (strips.length) {
        const line = item.type === 'line',
          ramp = item.type === 'ramp'
        for (const point of strips)
          lights.emit(
            point,
            ramp || line ? 0xffe5b2 : 0xffb849,
            power * (line ? 24.36 : ramp ? 4.17 : 1.87),
            line ? 17.61 : 9.46,
          )
      }
    }
  }
  return { host, update, active }
}
