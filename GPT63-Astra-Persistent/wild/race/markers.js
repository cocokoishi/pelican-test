import {
  T,
  V,
  PI,
  sin,
  clamp,
  smooth,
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
import { batch } from '../lib/batch.js'
import { illustrated, type } from '../lib/lettering.js'
import { track } from '../coast/track.js'
import { reflected } from '../coast/reflection.js'
import { abutments, marineConcrete } from './bridge.js'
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
function gantryPaint() {
  return stencil(
    'split',
    (ctx, w, h) => {
      ctx.fillStyle = '#193031'
      ctx.fillRect(0, 0, w, h)
      type(
        ctx,
        'COASTAL   GRAND   PRIX',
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
  return { mat, clock }
}
function stretch(root, name, m, piece, width, start, end, level, offset = 0, n = 17) {
  const paths = Array.from({ length: n + 1 }, (_, j) => track(start + (j / n) * (end - start)))
  const origin = root.position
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
function sail(root, piece, m, hi) {
  const k = piece.width * 0.5
  for (const side of [-1, 1]) {
    const base = group(root, 'Timing mast', 0, 0, side * k)
    const height = hi ? 5.61 : 3.89
    const baseY = hi ? 0.91 : 0.35
    block(base, 'Foot', m.black, 0, 0.058, 0, 0.29, 0.119, 0.229)
    bar(base, 'Pole', m.pole, [0, 0, 0], [0, height, 0], hi ? 0.025 : 0.0173)
    bar(base, 'Signal', hi ? m.ruby : m.amber, [-0.02, 0.113, 0], [-0.02, hi ? 5.13 : 3.233, 0], 0.027)
    bar(base, 'Soft bollard', hi ? m.red : m.yellow, [0, 0.114, 0], [0, 0.759, 0], 0.073)
    for (let i = 0; i < 2; i++)
      bar(base, 'Reflective stripe', m.white, [0, 0.246 + 0.222 * i, 0], [0, 0.321 + 0.222 * i, 0], 0.076)
    const cloth = grid(
      (u, v) => {
        const f = smooth(0.97, 0.661, v)
        const a = smooth(0.862, 0.999, v)
        return V(
          0.126 * u * u + 0.12 * v + 0.073 * sin(v * 12.1) * u,
          baseY + (height - baseY) * v - 0.219 * u * u * a,
          side * (u * (hi ? 0.782 : 0.638) * (0.401 + 0.599 * f) + 0.154 * v * v),
        )
      },
      9,
      32,
      { flip: side > 0 },
    )
    if (side < 0) {
      const uv = cloth.attributes.uv
      for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i))
    }
    part(base, 'Silk', cloth, hi ? m.wind : m.marker, 0, 0, 0, false)
    bar(
      base,
      'Cap light',
      m.pearl,
      [0.12, height - 0.156, side * 0.15],
      [0.12, height - 0.024, side * 0.15],
      0.057,
    )
  }
  batch(root, { accept: (obj) => obj.name !== 'Silk' })
}
function obstacle(root, piece, m) {
  const w = piece.width
  const left = group(root, 'Safety foam')
  block(left, 'Base', m.red, 0, 0.095, 0, 0.41, 0.196, w)
  block(left, 'Body', m.red, 0, 0.343, 0, 0.26, 0.393, w - 0.064)
  block(left, 'Reflector', m.white, 0, 0.599, 0, 0.282, 0.143, w - 0.012)
  const sign = part(left, 'Hazard stripe', new T.PlaneGeometry(w - 0.086, 0.462), m.nose, -0.155, 0.406, 0)
  sign.rotation.y = -PI * 0.5
  for (let i = 0; i < 7; i++) {
    const z = (i / 6 - 0.5) * w * 0.912
    block(left, 'Infill', m.red, 0, 0.671, z, 0.193, 0.064, 0.196)
  }
  for (const hand of [-1, 1]) {
    bar(left, 'Beacon', m.black, [0, 0.631, hand * w * 0.416], [0, 0.754, hand * w * 0.416], 0.06)
    bar(left, 'Alert', m.ruby, [0, 0.754, hand * w * 0.416], [0, 0.869, hand * w * 0.416], 0.046)
  }
  batch(left)
  return left
}
function gantry(root, m) {
  for (const hand of [-1, 1]) {
    const side = hand * 5.071
    block(root, 'Shoe', m.black, 0, 0, side, 1.18, 0.438, 0.433)
    for (const x of [-0.29, 0.29]) {
      bar(root, 'Column', m.pole, [x, 0, side], [x, 8.17, side], 0.064)
      bar(root, 'Lights', m.amber, [x, 0.179, side - hand * 0.157], [x, 7.972, side - hand * 0.157], 0.036)
    }
    for (let j = 0; j < 13; j++) {
      const x = 0.29 * (j % 2 ? 1 : -1)
      bar(root, 'Support', m.pole, [x, j * 0.61, side], [-x, (j + 1) * 0.61, side], 0.0411)
    }
  }
  block(root, 'Transponder', m.black, 0, 7.439, 0, 0.601, 1.165, 10.33)
  part(root, 'Photo finish', new T.PlaneGeometry(10.28, 1.092), m.split, -0.319, 7.44, 0).rotation.y =
    -PI * 0.5
  block(root, 'Timing strip', m.pearl, -0.26, 6.85, 0, 0.129, 0.047, 10.316)
  for (let i = 0; i < 10; i++) block(root, 'Mark', m.white, -0.129, 0.018, i - 4.5, 0.48, 0.021, 0.493)
  batch(root)
}
function make(parent, item, m) {
  const anchor = track(item.at)
  const root = group(parent, item.type)
  root.position.copy(anchor.locate(item.z))
  let movable = null
  if (['ramp', 'pad'].includes(item.type)) panel(root, item, m, item.type === 'ramp')
  else {
    root.quaternion.copy(anchor.angle)
    if (item.type === 'line') gantry(root, m)
    else if (item.type === 'hurdle') movable = obstacle(root, item, m)
    else sail(root, item, m, item.type === 'air')
  }
  if (item.cut) abutments(root, item, m)
  reflected(root)
  return { root, item, movable }
}
function dispose(root) {
  root.removeFromParent()
  root.traverse((obj) => {
    if (
      obj.isMesh &&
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
  function update(s, origin) {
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
    host.position.copy(origin).negate()
    for (const { item, movable } of active.values()) {
      if (!movable) continue
      const h = clamp(s.clock - s.hitTime, 0, 1.47)
      const u = s.hitId === item.id ? h : 0
      movable.position.set(u * 11.1, Math.max(0, u * (4.59 - 4.905 * u)), (item.z > 0 ? -1 : 1) * u * 8.61)
      movable.rotation.set(u * 4.55, u * 2.26, u * 4.7)
    }
  }
  return { host, update, active }
}
