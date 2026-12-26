import { T, V, PI, TAU, sin, cos, group, part, grid, torus } from '../lib/space.js'
import { batch } from '../lib/batch.js'
import { aligned, box, tube, spindleCap, machineScrew, lathe, ferrule } from './machine.js'
import { frontCrown } from './frame.js'

function flutedLens(t, v) {
  const a = TAU * v
  const r = t * 0.0426
  const x = r * cos(a),
    y = r * sin(a)
  const convex = 0.0128 * (1 - t * t)
  const flute = 0.000263 * cos(x * 2546 + 0.63 * sin(y * 281))
  const ring = 0.00016 * cos(t * 123)
  return V(x, y, 0.03546 + convex + flute + ring)
}
export function lamp(parent, m) {
  const holder = group(parent, 'Dynamo headlight')
  const aim = V(1, -0.146, 0).normalize()
  const at = V(0.493, 0.787)
  const shell = aligned(holder, 'Pressure lamp', at, aim)
  const warm = new T.MeshPhysicalMaterial({
    name: 'Fluted headlight glass',
    color: 0xf7dfb6,
    roughness: 0.204,
    metalness: 0.693,
    clearcoat: 1,
    clearcoatRoughness: 0.137,
    emissive: 0xffbf63,
    emissiveIntensity: 0.33,
    side: T.DoubleSide,
    vertexColors: true,
  })
  const lens = grid(flutedLens, 64, 160, {
    wrapV: true,
    shade: (u, v, p) => {
      const az = TAU * v
      const spot = 0.358 + 0.261 * cos(p.x * 1637 + cos(p.y * 128))
      const reflector = 0.413 + 0.266 * sin(17 * az) * sin(13 * az) + spot + 0.089 * cos(46 * u)
      return new T.Color(0xf3ead6).multiplyScalar(reflector * (1 - 0.187 * u))
    },
  })
  part(shell, 'Pressed glass', lens, warm)
  lathe(
    shell,
    'Headlamp nacelle',
    m.enamel,
    [
      [-0.073, 0.0001],
      [-0.072, 0.009],
      [-0.069, 0.0157],
      [-0.059, 0.0275],
      [-0.045, 0.0368],
      [-0.031, 0.04334],
      [-0.016, 0.0478],
      [-0.003, 0.0491],
      [0.016, 0.0499],
      [0.023, 0.04931],
      [0.024, 0.0346],
    ],
    84,
  )
  lathe(
    shell,
    'Locking bezel',
    m.nickel,
    [
      [0.0142, 0.0489],
      [0.0144, 0.05091],
      [0.0194, 0.05188],
      [0.02741, 0.05134],
      [0.03311, 0.04891],
      [0.03631, 0.0464],
      [0.03687, 0.04411],
      [0.0349, 0.04247],
      [0.03231, 0.04237],
    ],
    88,
  )
  torus(shell, 'Brass accent', m.brass, 0, 0, 0.0137, 0.05, 0.00147, 74, 8)
  torus(shell, 'Lamp glass seal', m.black, 0, 0, 0.0354, 0.04286, 0.00148, 74, 8)
  for (const side of [-1, 1]) {
    const start = frontCrown.clone().add(V(0.002, 0, side * 0.025))
    const arm = V(0.473, 0.779, 0.05 * side)
    tube(holder, 'Lamp stay', m.nickel, start, arm, 0.00378, 0.00473)
    tube(holder, 'Mount', m.aged, V(0.473, 0.779, side * 0.038), arm, 0.00733)
    machineScrew(holder, m, arm, [0, 0, side], 0.00661, 'slot')
  }
  ferrule(shell, 'Switch plate', m.aged, -0.077, 0.0088, 0.0113, 0.0099)
  ferrule(shell, 'Switch', m.black, -0.082, 0.0069, 0.0074, 0.00657)
  const sceneLight = new T.SpotLight(0xffcc86, 0, 19, 0.366, 0.543, 1.96)
  sceneLight.position.copy(at).addScaledVector(aim, 0.066)
  sceneLight.target.position.copy(at).addScaledVector(aim, 9)
  holder.add(sceneLight, sceneLight.target)
  batch(holder)
  return (level) => {
    warm.emissiveIntensity = 0.108 + 5.77 * level
    sceneLight.intensity = level * 68.5
  }
}
export function rearLamp(parent, m) {
  const unit = group(parent, 'Tail lamp', -0.913, 0.509)
  const shell = aligned(unit, 'Rear reflector', [0, 0, 0], [-1, 0.083, 0])
  const lens = m.reflector.clone()
  const saddle = V(0.018, -0.0174, 0)
  tube(unit, 'Standoff', m.aged, saddle, [0.047, 0, 0], 0.00621)
  box(shell, 'Tail housing', m.black, 0, 0, 0, 0.066, 0.042, 0.023, 0.008, 2)
  box(shell, 'Tail chrome', m.nickel, 0, 0, 0.011, 0.064, 0.0413, 0.00991, 0.00483, 2)
  box(shell, 'Oxblood lens', lens, 0, 0, 0.017, 0.057, 0.032, 0.00914, 0.0042, 2)
  for (let j = -8; j <= 8; j++) {
    spindleCap(shell, 'Prism', lens, j * 0.00291, 0, 0.0216, 0.00146, 0.0272, 6, 0.00019).rotation.x = PI / 2
  }
  for (const sign of [-1, 1]) machineScrew(shell, m, [sign * 0.0261, 0, 0.018], [0, 0, 1], 0.00234, 'slot')
  batch(unit)
  return (level, braking) => {
    lens.emissiveIntensity = 0.211 + level * 1.72 + braking * 4.6
  }
}
