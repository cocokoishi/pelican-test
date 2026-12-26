import { V, TAU, sin, cos, group, torus } from '../lib/space.js'
import { batch } from '../lib/batch.js'
import { axle, radius } from './fit.js'
import { aligned, lathe, plate, hole, polygon, ferrule, machineScrew, spindleCap } from './machine.js'
import { tyre } from './tyre.js'
import { wheelLacing, count, hubPlate, step } from './spokes.js'

export const lockNut = (rear) => (rear ? 0.0945 : 0.055)
const flange = (rear) => (rear ? 0.0436 : 0.0331)
const rimSection = [
  [0, 0.2893],
  [-0.0054, 0.28988],
  [-0.0095, 0.2919],
  [-0.01189, 0.29448],
  [-0.01277, 0.29606],
  [-0.0131, 0.29712],
  [-0.0131, 0.30884],
  [-0.0128, 0.30967],
  [-0.01197, 0.31003],
  [0.01197, 0.31003],
  [0.0128, 0.30967],
  [0.0131, 0.30884],
  [0.0131, 0.29712],
  [0.01277, 0.29606],
  [0.01189, 0.29448],
  [0.0095, 0.2919],
  [0.0054, 0.28988],
  [0, 0.2893],
]
function makeRim(root, m) {
  lathe(root, 'Box-section aluminium rim', m.alloy, rimSection, 256, { closed: true })
  for (const s of [-1, 1]) {
    torus(root, 'Brake track bevel', m.nickel, 0, 0, s * 0.01275, 0.29624, 0.00046, 224, 6)
    torus(root, 'Bead clincher', m.nickel, 0, 0, s * 0.01293, 0.30897, 0.00039, 224, 6)
    torus(root, 'Wear indicator', m.aged, 0, 0, s * 0.01307, 0.30227, 0.000134, 232, 5)
    torus(root, 'Inboard ferrule', m.aged, 0, 0, s * 0.00877, 0.29143, 0.00041, 224, 6)
  }
}
function valve(root, m, angle) {
  const axis = V(-cos(angle), -sin(angle), 0)
  const body = aligned(root, 'Threaded presta stem', axis.clone().multiplyScalar(-0.29042), axis)
  ferrule(body, 'Valve stem', m.brass, -0.00053, 0.0314, 0.00286, 0.00293, 0.00027, 16)
  ferrule(body, 'Jam nut', m.aged, 0, 0.0042, 0.00543, 0.00521, 0.00046, 8)
  for (let i = 0; i < 8; i++)
    torus(body, 'Screw thread', m.alloy, 0, 0, 0.0058 + 0.00182 * i, 0.00296, 0.000177, 13, 5)
  ferrule(body, 'Dust cover', m.black, 0.0217, 0.0178, 0.00391, 0.00329, 0.00069, 18)
  ferrule(body, 'Cap lip', m.nickel, 0.0216, 0.00174, 0.00431, 0.00431, 0.00033, 20)
}
function centre(root, m, rear, offset) {
  const w = flange(rear),
    end = lockNut(rear)
  const barrel = [
    [-w - 0.008, 0.009],
    [-w - 0.008, 0.0135],
    [-w - 0.006, 0.017],
    [-w - 0.003, 0.0185],
    [-w + 0.003, 0.021],
    [-w + 0.006, 0.017],
    [-w + 0.012, 0.014],
    [-w + 0.021, 0.012],
    [w - 0.021, 0.012],
    [w - 0.012, 0.014],
    [w - 0.006, 0.017],
    [w - 0.003, 0.021],
    [w + 0.003, 0.0185],
    [w + 0.006, 0.017],
    [w + 0.008, 0.0135],
    [w + 0.008, 0.009],
  ]
  lathe(root, 'Polished hub shell', m.nickel, barrel, 59)
  for (const s of [-1, 1]) {
    const hub = polygon(
      Array.from({ length: 90 }, (_, j) => [0.0333 * cos((TAU * j) / 90), 0.0333 * sin((TAU * j) / 90)]),
    )
    for (let j = 0; j < count / 2; j++) {
      const phi = (j * 2 + (s > 0 ? 1.5 : 0.5)) * step + offset
      hole(hub, hubPlate * cos(phi), hubPlate * sin(phi), 0.00149)
      if (j % 2 === 1) hole(hub, 0.0231 * cos(phi), 0.0231 * sin(phi), 0.00274)
    }
    plate(root, 'Drilled spoke flange', m.alloy, hub, 0.00354, w * s, 0.00031, 1, 5)
    torus(root, 'Shoulder fillet', m.nickel, 0, 0, s * (w + 0.0021), 0.0181, 0.00198, 40, 8)
    torus(root, 'Hub dust seal', m.black, 0, 0, s * (w + 0.007), 0.0132, 0.00158, 40, 6)
    lathe(
      root,
      'Bearing cover',
      m.aged,
      [
        [-0.0058, 0.0059],
        [-0.0058, 0.0096],
        [-0.0048, 0.0116],
        [0.003, 0.0121],
        [0.0057, 0.0107],
        [0.0057, 0.0057],
      ],
      36,
    ).position.z = s * (w + 0.0126)
    const a = w + 0.017
    if (end > a + 0.002)
      spindleCap(root, 'Hub spacer', m.black, 0, 0, s * (a + end) * 0.5, 0.0097, end - a, 23)
  }
  for (const s of [-1, 1]) torus(root, 'Turned pin line', m.brass, 0, 0, 0.0051 * s, 0.01203, 0.000514, 40, 8)
}
export function axleHardware(root, m, rear) {
  const end = lockNut(rear)
  const p = group(root, 'Fixed axle', rear ? -axle : axle, radius)
  spindleCap(p, 'Spindle', m.aged, 0, 0, 0, 0.0053, 2 * (end + 0.0128), 20)
  for (const s of [-1, 1]) {
    spindleCap(p, 'Spring washer', m.nickel, 0, 0, s * (end + 0.0059), 0.0108, 0.00148, 28)
    machineScrew(p, m, [0, 0, s * (end + 0.00652)], [0, 0, s], 0.00871, 'nut', m.nickel)
  }
  batch(p)
  return p
}
export function wheel(parent, m, rear) {
  const root = group(parent, rear ? 'Driving wheel' : 'Front wheel', rear ? -axle : axle, radius)
  const offset = rear ? 0.092 : 1.26
  const tire = tyre(root, m)
  makeRim(root, m)
  valve(root, m, offset)
  centre(root, m, rear, offset)
  const motion = wheelLacing(root, m, flange(rear), offset)
  batch(root, { accept: (node) => !node.customDepthMaterial })
  function roll(distance, speed = 0) {
    const phi = -(distance % (TAU * radius)) / radius
    root.rotation.z = phi
    tire.roll(phi, speed)
    motion(speed)
  }
  roll(0)
  return { root, roll }
}
