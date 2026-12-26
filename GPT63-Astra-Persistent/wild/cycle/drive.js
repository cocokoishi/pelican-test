import { T, PI, TAU, cos, sin, abs, group, shell, torus, lengthwise, wire } from '../lib/space.js'
import { batch } from '../lib/batch.js'
import {
  axle,
  radius,
  center,
  bottom,
  big,
  small,
  ringTeeth,
  rearTeeth,
  driveZ,
  crank,
  spindle,
  pedalPitch,
  crankAngle,
} from './fit.js'
import { sprocketClock, drivetrainChain } from './chain.js'
import { box, hole, plate, slot, machineScrew, rivet, spindleCap, lathe, ferrule } from './machine.js'

export function toothedOutline(n, R, angle) {
  const outline = new T.Shape()
  const profile = [
    [-0.5, -0.004282],
    [-0.41, -0.004041],
    [-0.329, -0.003449],
    [-0.257, -0.002581],
    [-0.195, -0.001021],
    [-0.161, 0.001337],
    [-0.083, 0.00347],
    [-0.043, 0.003841],
    [0.043, 0.003841],
    [0.083, 0.00347],
    [0.161, 0.001337],
    [0.195, -0.001021],
    [0.257, -0.002581],
    [0.329, -0.003449],
    [0.41, -0.004041],
  ]
  for (let i = 0; i < n; i++) {
    for (const [offset, q] of profile) {
      const a = angle + ((i + offset) * TAU) / n
      const x = (R + q) * cos(a),
        y = (R + q) * sin(a)
      if (i === 0 && offset === -0.5) outline.moveTo(x, y)
      else outline.lineTo(x, y)
    }
  }
  outline.closePath()
  return outline
}
function chainring(root, m) {
  const outline = toothedOutline(ringTeeth, big, sprocketClock.ring)
  hole(outline, 0, 0, 0.0139)
  for (let i = 0; i < 5; i++) {
    const a = (TAU * i) / 5
    const inner = 0.0312,
      outer = 0.0863,
      span = TAU / 5
    const gap = new T.Path()
    const at = (p, r) => [r * cos(a + p), r * sin(a + p)]
    // A curved kidney between each pair of arms. The cutout leaves the
    // bolt bosses on the spider rather than painting them over the plate.
    gap.moveTo(...at(0.287, inner))
    gap.bezierCurveTo(...at(0.291, 0.06), ...at(0.102, 0.058), ...at(0.14, 0.077))
    gap.bezierCurveTo(...at(0.15, 0.0861), ...at(0.232, outer), ...at(0.29, outer))
    gap.absarc(0, 0, outer, a + 0.29, a + span - 0.31, false)
    gap.bezierCurveTo(...at(span - 0.11, outer), ...at(span - 0.112, 0.083), ...at(span - 0.194, 0.068))
    gap.bezierCurveTo(...at(span - 0.296, 0.051), ...at(span - 0.449, 0.037), ...at(span - 0.541, 0.031))
    gap.bezierCurveTo(...at(span - 0.629, 0.0275), ...at(0.284, 0.0248), ...at(0.287, inner))
    gap.closePath()
    outline.holes.push(gap)
    hole(outline, ...at(0, 0.0797), 0.00482)
    for (const sign of [-1, 1]) {
      const [x, y] = at(0, 0.0797)
      spindleCap(root, 'Chainring boss', m.aged, x, y, driveZ + sign * 0.00166, 0.00711, 0.0023, 28)
      machineScrew(root, m, [x, y, driveZ + sign * 0.002347], [0, 0, sign], 0.00523, 'allen', m.nickel)
    }
  }
  plate(root, '50-tooth chainring', m.alloy, outline, 0.00339, driveZ, 0.000244, 1, 11)
  for (const side of [-1, 1]) {
    torus(
      root,
      'Rolled strengthening bead',
      m.nickel,
      0,
      0,
      driveZ + side * 0.001551,
      0.0915,
      0.00081,
      174,
      7,
    )
    torus(root, 'Chainring bearing ring', m.aged, 0, 0, driveZ + side * 0.00157, 0.0198, 0.00068, 64, 8)
  }
}
function sprocket(root, m) {
  const disc = toothedOutline(rearTeeth, small, sprocketClock.rear)
  hole(disc, 0, 0, 0.014)
  for (let i = 0; i < 7; i++) {
    const phi = ((i + 0.3) * TAU) / 7
    hole(disc, cos(phi) * 0.0293, sin(phi) * 0.0293, 0.00654)
    const beta = phi + 0.357
    rivet(root, m.aged, [0.0174 * cos(beta), 0.0174 * sin(beta), 0.0018], [0, 0, 1], 0.00198)
  }
  plate(root, '22-tooth rear sprocket', m.aged, disc, 0.00337, 0, 0.000243, 1, 9)
  ferrule(root, 'Splined boss', m.black, -0.0127, 0.015, 0.0187, 0.0194, 0.00047, 39)
  spindleCap(root, 'Lockring', m.nickel, 0, 0, 0.003, 0.0128, 0.0031, 16)
  torus(root, 'Freewheel dust seal', m.black, 0, 0, 0.00427, 0.00951, 0.00094, 32, 8)
}
function cranks(root, m) {
  spindleCap(root, 'Bottom bracket spindle', m.aged, 0, 0, 0, 0.00841, 0.184, 31)
  for (const s of [-1, 1]) {
    const arm = group(root, 'Forged crank arm')
    if (s < 0) arm.rotation.z = PI
    const cross = [
      [-0.0174, 0.001, 0.001, 0.003, 0.0906, 1],
      [-0.014, 0, 0.0104, 0.0078, 0.0908, 0.71],
      [0, 0, 0.0164, 0.0089, 0.0915, 0.627],
      [0.012, 0, 0.0131, 0.0083, 0.0916, 0.58],
      [0.023, -0.00071, 0.0108, 0.0073, 0.0917, 0.71],
      [0.056, -0.0027, 0.0098, 0.0069, 0.09286, 0.65],
      [0.086, -0.0035, 0.0093, 0.0068, 0.0944, 0.72],
      [0.113, -0.0021, 0.0096, 0.00665, 0.0961, 0.72],
      [0.128, -0.00049, 0.0117, 0.0071, 0.0972, 0.72],
      [crank, 0, 0.0128, 0.00756, 0.0976, 0.701],
      [crank + 0.0097, 0, 0.00752, 0.0064, 0.0977, 0.82],
      [crank + 0.0124, 0, 0.0012, 0.002, 0.0978, 0.96],
    ].map(([x, y, a, b, z, e]) => [x, y, a, b, s * z, e])
    const cast = lengthwise(cross, (p, u, v) => {
      const side = s * sin(v * TAU)
      const channel = Math.max(0, 1 - abs(cos(v * TAU)) ** 2.59)
      const on = Math.max(0, Math.min(1, Math.min((p.x - 0.011) * 46, (0.125 - p.x) * 57)))
      p.z -= s * channel * on * Math.max(0, side) ** 6 * 0.0016
      return p
    })
    shell(arm, 'Fluted arm', cast, m.nickel, null, 69, 40)
    spindleCap(arm, 'Square taper', m.black, 0, 0, s * 0.1001, 0.0104, 0.00238, 39)
    machineScrew(arm, m, [0, 0, s * 0.10116], [0, 0, s], 0.00787, 'allen')
    torus(arm, 'Anodised ring', m.brass, 0, 0, s * 0.102, 0.00953, 0.000457, 38, 7)
    spindleCap(arm, 'Pedal washer', m.aged, crank, 0, s * 0.1047, 0.00914, 0.00217, 29)
    spindleCap(arm, 'Dust seal', m.seal, crank, 0, s * 0.1062, 0.00763, 0.0017, 25)
    spindleCap(arm, 'Steel thread', m.black, crank, 0, s * 0.0899, 0.00516, 0.00122, 6)
  }
}
function pedal(parent, m, s) {
  const groupP = group(parent, s === 1 ? 'Right pedal' : 'Left pedal')
  const frame = group(groupP, 'Quill platform')
  if (s < 0) frame.rotation.y = PI
  // Inner shoulder and outer cap leave just enough room for the wide
  // palm of the foot, with the longer toes hanging past the forward rail.
  lathe(
    frame,
    'Cup and cone spindle',
    m.alloy,
    [
      [-0.056, 0.00431],
      [-0.054, 0.00664],
      [-0.052, 0.0072],
      [-0.049, 0.00829],
      [-0.041, 0.00829],
      [-0.028, 0.00687],
      [0.029, 0.00687],
      [0.044, 0.00702],
      [0.049, 0.00971],
      [0.057, 0.00971],
      [0.0572, 0.0061],
    ],
    24,
  )
  ferrule(frame, 'Outer grease cap', m.nickel, 0.0564, 0.00474, 0.0085, 0.00821, 0.00091, 19)
  slot(frame, 'Grease cap slot', m.aged, [0, 0, 0.06116], 0.011, 0.00128, 0.00036, s * 0.53)
  for (const dir of [-1, 1]) {
    const side = dir * 0.0491
    box(frame, 'End plate', m.alloy, 0, 0, side, 0.1092, 0.0158, 0.0054, 0.0017, 1)
    for (const q of [-1, 1]) {
      box(frame, 'Plate recess', m.aged, q * 0.026, 0, dir * 0.05177, 0.0239, 0.00681, 0.00051, 0.0002, 1)
      machineScrew(frame, m, [q * 0.043, 0, dir * 0.05189], [0, 0, dir], 0.00343, 'slot')
    }
    const x = 0.0478 * dir
    box(frame, 'Gaiter', m.black, x, 0, 0, 0.0172, 0.01701, 0.0979, 0.00217, 1)
    for (const top of [-1, 1]) {
      for (let i = -6; i <= 6; i++) {
        box(
          frame,
          'Grip blocks',
          m.rubber,
          x,
          0.00991 * top,
          0.00727 * i,
          0.01587,
          0.00337,
          0.00461,
          0.00091,
          1,
        )
      }
    }
    box(frame, 'Reflector bezel', m.aged, dir * 0.0565, 0, 0, 0.00294, 0.01621, 0.08614, 0.00116, 1)
    box(frame, 'Amber insert', m.amber, dir * 0.0583, 0, 0, 0.0027, 0.01271, 0.0818, 0.00101, 1)
    for (let i = 0; i < 15; i++) {
      const z = (i - 7) * 0.00513
      wire(
        frame,
        'Prismatic relief',
        m.amber,
        [
          [dir * 0.05957, -0.0055, z - 0.00166],
          [dir * 0.05979, 0, z + 0.00025],
          [dir * 0.05957, 0.0055, z - 0.00166],
        ],
        0.000389,
        4,
        2,
      )
    }
  }
  batch(groupP)
  return groupP
}
export function drive(parent, m) {
  const root = group(parent, 'Fixed drive')
  const crankset = group(root, 'Crankset', center, bottom)
  chainring(crankset, m)
  cranks(crankset, m)
  batch(crankset)
  const cog = group(root, 'Rear cog', -axle, radius, driveZ)
  sprocket(cog, m)
  batch(cog)
  const chain = drivetrainChain(root, m)
  const pedals = [-1, 1].map((s) => ({ s, mesh: pedal(root, m, s) }))
  function move(distance, phase = crankAngle(distance)) {
    crankset.rotation.z = phase
    cog.rotation.z = -distance / radius
    chain.move(phase)
    for (const { s, mesh } of pedals) {
      mesh.position.copy(spindle(phase, s))
      mesh.rotation.z = pedalPitch(phase, s)
    }
  }
  move(0)
  return { root, pedals, cog, crankset, chain, move }
}
