import { T, V, TAU, sin, cos, lerp, group, part, grid, torus, wire, axisZ } from '../lib/space.js'
import { batch } from '../lib/batch.js'
import { badge, illustrated, type } from '../lib/lettering.js'
import { axle, radius, center, bottom } from './fit.js'
import { aligned, tube, collar, box, plate, hole, machineScrew, rivet, lathe, spindleCap } from './machine.js'
import { lockNut } from './wheels.js'

export const bb = V(center, bottom)
export const seatLug = V(-0.201, 0.645)
export const headLow = V(0.395, 0.722)
export const headTop = V(0.354, 0.861)
export const steerAxis = headTop.clone().sub(headLow).normalize()
export const seatAxis = seatLug.clone().sub(bb).normalize()
export const frontCrown = headLow.clone().addScaledVector(steerAxis, -0.033)

function rifling(parent, m, p, q, r) {
  const axis = q.clone().sub(p)
  const length = axis.length()
  const direction = axis.clone().normalize()
  for (const side of [1, -1]) {
    const origin = side === 1 ? p : q
    const d = direction.clone().multiplyScalar(side)
    const grip = aligned(parent, 'Socket and shore line', origin, d)
    const overlap = Math.min(0.047, length * 0.153)
    const profile = (u, v, trim) => {
      const t = TAU * v
      const petal = 0.0074 * (0.5 + 0.5 * cos(t * 3 + 0.12)) ** 3 + 0.0021 * sin(6 * t)
      const z = trim ? overlap + petal - 0.00108 + u * 0.00174 : u * (overlap + petal)
      const R = r + 0.00177 + (trim ? 0.0003 : 0)
      return V(R * cos(t), R * sin(t), z)
    }
    const plated = grid((u, v) => profile(u, v, false), 4, 48, { flip: true, wrapV: true })
    part(grip, 'Cut lug', plated, m.enamel)
    const trim = grid((u, v) => profile(u, v, true), 1, 48, { flip: true, wrapV: true })
    part(grip, 'Lug outline', trim, m.pinstripe)
    const seam = Array.from({ length: 48 }, (_, i) => profile(1, i / 48, false))
    wire(grip, 'Brazed shoulder', m.brass, seam, 0.00065, 7, 72, true)
    for (const [distance, gauge] of [
      [0.021, 0.00058],
      [0.025, 0.00033],
    ]) {
      torus(grip, 'Gold lining', m.pinstripe, 0, 0, overlap + distance, r + 0.00017, gauge, 36, 6)
    }
  }
}
export function stay(parent, name, m, knots, interval = [0, 1], along = 43, ring = 22) {
  const path = new T.CatmullRomCurve3(
    knots.map((a) => V(a[0], a[1], a[2])),
    false,
    'centripetal',
  )
  const surface = (u, v) => {
    const f = lerp(...interval, u)
    const axis = path.getTangent(f)
    const a = V().crossVectors(axis, axisZ).normalize()
    const b = V().crossVectors(a, axis)
    const d = f * (knots.length - 1)
    const j = Math.min(knots.length - 2, Math.floor(d))
    const start = knots[j],
      end = knots[j + 1]
    const rx = lerp(start[3], end[3], d - j),
      rz = lerp(start[4] ?? start[3], end[4] ?? end[3], d - j)
    return path
      .getPoint(f)
      .addScaledVector(a, rx * cos(TAU * v))
      .addScaledVector(b, rz * sin(TAU * v))
  }
  return part(parent, name, grid(surface, along, ring, { wrapV: true }), m)
}

function label(parent, name, draw, p, q, r, hue = 0xffffff) {
  const map = illustrated(name, 2048, 256, draw)
  const m = new T.MeshStandardMaterial({
    name,
    map,
    alphaTest: 0.32,
    alphaToCoverage: true,
    color: hue,
    roughness: 0.288,
    metalness: 0.47,
  })
  const axis = q.clone().sub(p).normalize()
  const lateral = V().crossVectors(axisZ, axis)
  for (const s of [1, -1]) {
    const g = grid(
      (u, v) => {
        const az = (v - 0.5) * 1.771
        return p
          .clone()
          .lerp(q, u)
          .addScaledVector(axisZ, s * r * cos(az))
          .addScaledVector(lateral, r * sin(az))
      },
      3,
      32,
      { flip: s < 0 },
    )
    if (s < 0) {
      const uv = g.attributes.uv
      for (let j = 0; j < uv.count; j++) uv.setX(j, 1 - uv.getX(j))
    }
    part(parent, name, g, m, 0, 0, 0, false)
  }
}
function typeWork(parent, low, high, top) {
  const a = low.clone().lerp(high, 0.231),
    b = low.clone().lerp(high, 0.786)
  label(
    parent,
    'Astra foil',
    (ctx, w, h) => {
      type(ctx, 'ASTRA', w * 0.503, h * 0.528, 186, '#fbdd99', 'serif', 700, 118, w * 0.504)
      for (const k of [-1, 1]) {
        ctx.save()
        ctx.translate(w * 0.5, h * 0.5)
        ctx.scale(k, 1)
        ctx.fillStyle = '#dfb373'
        for (let j = 0; j < 3; j++) {
          ctx.beginPath()
          ctx.moveTo(583, 31 * (j - 1) - 7)
          ctx.lineTo(986 - j * 49, 31 * (j - 1))
          ctx.lineTo(583, 31 * (j - 1) + 8)
          ctx.closePath()
          ctx.fill()
        }
        ctx.restore()
      }
    },
    a,
    b,
    0.018341,
  )
  label(
    parent,
    'Workshop inscription',
    (ctx, w, h) => {
      badge(ctx, w * 0.071, h * 0.493, 103, '#e4c993')
      type(ctx, 'COASTAL POST   /   Nº 072', w * 0.557, h * 0.52, 82, '#e7d0a1', 'serif', 700, 15, w * 0.82)
    },
    seatLug.clone().lerp(top, 0.174),
    seatLug.clone().lerp(top, 0.536),
    0.01442,
  )
}
function socket(root, m) {
  const shell = group(root, 'Bottom bracket', ...bb)
  spindleCap(shell, 'Shell', m.enamel, 0, 0, 0, 0.02256, 0.081, 49)
  for (const s of [-1, 1]) {
    spindleCap(shell, 'Fixed cup', m.nickel, 0, 0, s * 0.041, 0.0232, 0.0051, 39)
    spindleCap(shell, 'Chamfered ring', m.black, 0, 0, s * 0.044, 0.01861, 0.00256, 31)
    spindleCap(shell, 'Race adjuster', m.alloy, 0, 0, s * 0.0478, 0.0168, 0.0069, 8)
    spindleCap(shell, 'Cup collar', m.brass, 0, 0, s * 0.0515, 0.01419, 0.00137, 29)
    spindleCap(shell, 'External sleeve', m.aged, 0, 0, s * 0.067, 0.0111, 0.03139, 27)
    torus(shell, 'Seal', m.black, 0, 0, s * 0.077, 0.01167, 0.00134, 31, 7)
  }
}
function steererShell(root, m) {
  const housing = aligned(root, 'Badge and head tube', headLow, steerAxis)
  const run = headLow.distanceTo(headTop)
  lathe(
    housing,
    'Head tube',
    m.enamel,
    [
      [0, 0.017],
      [0, 0.0231],
      [0.004, 0.02328],
      [0.014, 0.0213],
      [0.023, 0.02018],
      [run - 0.023, 0.02018],
      [run - 0.013, 0.02124],
      [run - 0.006, 0.02239],
      [run, 0.0224],
      [run, 0.017],
    ],
    48,
  )
  for (const s of [1, -1]) {
    const q = s > 0 ? run : 0
    lathe(
      housing,
      'Headset cup',
      m.nickel,
      [
        [-0.004, 0.015],
        [-0.004, 0.0212],
        [-0.0023, 0.02391],
        [0.0049, 0.02395],
        [0.0078, 0.02062],
        [0.0081, 0.0154],
      ],
      44,
    ).position.z = q
    torus(housing, 'Head cup lip', m.brass, 0, 0, q - s * 0.01021, 0.02241, 0.000923, 39, 8)
    torus(housing, 'Bearing seal', m.black, 0, 0, q + s * 0.00791, 0.02039, 0.00177, 41, 7)
  }
  const emblem = group(root, 'Winged envelope head badge', ...headLow.clone().lerp(headTop, 0.52))
  // A slightly convex enamelled brass plaque follows the front of the tube.
  const art = illustrated('Astra head badge', 512, 792, (ctx, w, h) => {
    ctx.fillStyle = '#342419'
    ctx.fillRect(0, 0, w, h)
    const line = (k, color) => {
      ctx.beginPath()
      ctx.moveTo(w * 0.5, h * k)
      ctx.quadraticCurveTo(w * k, h * k, w * k, h * 0.25)
      ctx.lineTo(w * k, h * 0.645)
      ctx.quadraticCurveTo(w * k, h * 0.802, w * 0.5, h * (1 - k))
      ctx.quadraticCurveTo(w * (1 - k), h * 0.802, w * (1 - k), h * 0.645)
      ctx.lineTo(w * (1 - k), h * 0.25)
      ctx.quadraticCurveTo(w * (1 - k), h * k, w * 0.5, h * k)
      ctx.fillStyle = color
      ctx.fill()
    }
    line(0.021, '#f1cd7a')
    line(0.061, '#16362d')
    line(0.082, '#c89954')
    line(0.102, '#7b3120')
    badge(ctx, w * 0.5, h * 0.488, w * 0.319, '#ebca81')
    type(ctx, 'ASTRA', w * 0.5, h * 0.189, 53, '#ffe3a5', 'serif', 700, 11)
    type(ctx, '072', w * 0.5, h * 0.777, 41, '#ffd98c', 'serif', 700, 10)
  })
  const placard = new T.MeshStandardMaterial({
    map: art,
    color: 0xffe6cc,
    metalness: 0.556,
    roughness: 0.268,
  })
  const fore = V().crossVectors(steerAxis, axisZ)
  const grid0 = grid(
    (u, v) => {
      const k = (u - 0.5) * 1.702
      return V()
        .addScaledVector(axisZ, -0.02124 * sin(k))
        .addScaledVector(steerAxis, (v - 0.5) * 0.0507)
        .addScaledVector(fore, 0.02124 * cos(k))
    },
    21,
    3,
  )
  part(emblem, 'Enameled shield', grid0, placard)
  for (const s of [-1, 1]) {
    const p = fore
      .clone()
      .multiplyScalar(0.021)
      .addScaledVector(steerAxis, s * 0.02316)
    rivet(emblem, m.brass, p, fore, 0.00133)
  }
}
function tab(root, m, rear, s) {
  const x = rear ? -axle : axle
  const z = lockNut(rear)
  const side = group(root, 'Dropout', x, radius, s * (z + 0.00243))
  const shape = new T.Shape()
  shape.moveTo(-0.0121, 0.00963)
  shape.quadraticCurveTo(-0.01732, -0.0113, -0.0021, -0.0147)
  shape.bezierCurveTo(0.011, -0.018, 0.031, -0.014, 0.038, -0.009)
  shape.lineTo(0.037, 0.0053)
  shape.lineTo(0.00889, 0.0264)
  shape.lineTo(-0.00623, 0.025)
  shape.closePath()
  hole(shape, 0, 0, 0.00582)
  hole(shape, 0.0267, -0.0031, 0.00291)
  plate(side, 'Forged dropout', m.nickel, shape, 0.005, 0, 0.00041, 2, 12)
  if (!rear) side.rotation.z = 0.609
}
function stays(root, m) {
  for (const s of [1, -1]) {
    tab(root, m, true, s)
    const lower = [
      [center, 0.342, s * 0.028, 0.0129, 0.0086],
      [-0.164, 0.335, s * 0.046, 0.0123, 0.00941],
      [-0.253, 0.334, s * 0.057, 0.0118, 0.0097],
      [-0.387, 0.335, s * 0.077, 0.01019, 0.0092],
      [-0.491, 0.341, s * 0.095, 0.00836, 0.00718],
      [-0.541, 0.344, s * 0.097, 0.00791, 0.0063],
    ]
    stay(root, 'Chainstay', m.enamel, lower, [0, 0.877])
    stay(root, 'Chainstay tip', m.nickel, lower, [0.874, 1])
    const upper = [
      [-0.198, 0.644, s * 0.012, 0.00926],
      [-0.255, 0.593, s * 0.039, 0.00913],
      [-0.306, 0.552, s * 0.055, 0.00894],
      [-0.432, 0.461, s * 0.087, 0.00811],
      [-0.515, 0.395, s * 0.103, 0.00737],
      [-0.558, 0.355, s * 0.097, 0.00637],
    ]
    stay(root, 'Seat stay', m.enamel, upper, [0, 0.867])
    stay(root, 'Stay end', m.nickel, upper, [0.863, 1])
    tube(root, 'Rear rack eye', m.aged, [-0.263, 0.584, s * 0.044], [-0.263, 0.584, s * 0.051], 0.00697)
    machineScrew(root, m, [-0.263, 0.584, s * 0.051], [0, 0, s], 0.0051)
  }
  tube(root, 'Rear bridge', m.enamel, [-0.263, 0.584, -0.047], [-0.263, 0.584, 0.047], 0.00784)
}
export function frontFork(root, m) {
  const steel = group(root, 'Raked steel fork')
  const p = frontCrown
  const boss = aligned(steel, 'Crown race', p, steerAxis)
  lathe(
    boss,
    'Crown race',
    m.nickel,
    [
      [-0.007, 0.016],
      [-0.002, 0.0214],
      [0.003, 0.023],
      [0.009, 0.0211],
      [0.0115, 0.0173],
      [0.0166, 0.0186],
      [0.0191, 0.0238],
      [0.026, 0.0224],
    ],
    41,
  )
  box(steel, 'Fork crown', m.nickel, p.x, p.y - 0.002, 0, 0.037, 0.022, 0.085, 0.008, 3).rotation.z = 0.263
  for (const s of [-1, 1]) {
    tab(steel, m, false, s)
    const blade = [
      [axle - 0.005, radius + 0.012, s * 0.0577, 0.0085, 0.00644],
      [0.533, 0.382, s * 0.0528, 0.00943, 0.00782],
      [0.486, 0.463, s * 0.0461, 0.01154, 0.00804],
      [0.443, 0.579, s * 0.0417, 0.01316, 0.00886],
      [0.416, 0.662, s * 0.0364, 0.0162, 0.00914],
      [p.x, p.y, s * 0.0332, 0.01552, 0.01017],
    ]
    stay(steel, 'Fork end', m.nickel, blade, [0, 0.198], 16)
    stay(steel, 'Lower fork lining', m.brass, blade, [0.196, 0.208], 4)
    stay(steel, 'Oval fork blade', m.enamel, blade, [0.207, 0.961], 47)
    stay(steel, 'Fork shoulders', m.nickel, blade, [0.948, 1], 9)
    stay(steel, 'Fork lining', m.brass, blade, [0.936, 0.948], 3)
    rivet(steel, m.brass, [p.x, p.y, s * 0.042], [0, 0, s], 0.00586)
  }
  batch(steel)
  return steel
}
export function steering(parent) {
  const pivot = group(parent, 'Head bearing pivot', ...headLow)
  const assembly = group(pivot, 'Steering assembly', ...headLow.clone().negate())
  return {
    assembly,
    pivot,
    turn(theta) {
      pivot.quaternion.setFromAxisAngle(steerAxis, theta)
    },
  }
}
export function frame(parent, m) {
  const root = group(parent, 'Touring frame')
  const neck = headTop.clone().addScaledVector(steerAxis, -0.0213)
  const base = headLow.clone().addScaledVector(steerAxis, 0.0242)
  const seat = seatLug.clone().addScaledVector(seatAxis, 0.012)
  tube(root, 'Down tube', m.enamel, bb, base, 0.0182, 0.0182, 0, 46)
  tube(root, 'Seat tube', m.enamel, bb, seat, 0.01562, 0.01562, 0, 42)
  tube(root, 'Top tube', m.enamel, seatLug, neck, 0.01428, 0.01428, 0, 39)
  rifling(root, m, bb, base, 0.0182)
  rifling(root, m, seatLug, neck, 0.01428)
  rifling(root, m, bb, seat, 0.01562)
  typeWork(root, bb, base, neck)
  socket(root, m)
  steererShell(root, m)
  stays(root, m)
  collar(root, 'Seat collar', m.nickel, seat.clone().addScaledVector(seatAxis, -0.016), seat, 0.01933)
  machineScrew(root, m, [-0.216, 0.646, 0.019], [0, 0, 1], 0.00512)
  batch(root)
  return root
}
