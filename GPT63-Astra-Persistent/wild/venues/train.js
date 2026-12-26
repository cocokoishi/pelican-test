import { T, V, PI, TAU, sin, cos, grid, seed, part, group, clamp } from '../lib/space.js'
import { kit } from './kit.js'
import { trackLevel, gauge } from './viaduct.js'
import { reflected } from '../coast/reflection.js'
import { plume } from '../effects/steam.js'

// Six-coupled steam locomotive and tender with teak-panelled corridor stock.
// Wheel centres and crank throw are specified relative to the rail head.
const iron = 0x1e2324,
  carbon = 0x131518,
  steel = 0x676969,
  nickel = 0xb8b4a6,
  boiler = 0x214035
const copper = 0x975323,
  brass = 0xe1b655,
  red = 0x8e2017,
  cream = 0xebd7aa,
  maroon = 0x65271f
const inset = 0.882,
  throwRadius = 0.326,
  wheelRadius = 0.928
const coachLength = 18.723
function cover(x, y, length, rise, breadth) {
  return grid((u, v) => V(x + length * (u - 0.5), y + rise * cos((v - 0.5) * PI), breadth * (0.5 - v)), 1, 16)
}
function coupledWheel() {
  const k = kit('Cast driving wheel')
  k.shape(new T.TorusGeometry(wheelRadius - 0.061, 0.058, 8, 38), steel)
  k.shape(new T.TorusGeometry(wheelRadius - 0.126, 0.054, 6, 38), red)
  for (let i = 0; i < 18; i++) {
    const a = (TAU * i) / 18
    k.box(red, 0.439 * cos(a), 0.439 * sin(a), 0, 0.781, 0.054, 0.076, [0, 0, a])
  }
  k.post(steel, [0, 0, -0.141], [0, 0, 0.14], 0.17, 0.17, 16)
  for (const sign of [-1, 1]) k.post(red, [throwRadius, 0, 0], [throwRadius, 0, sign * 0.206], 0.115)
  return k.build()
}
function bogie(k, x, z, girth) {
  k.post(iron, [x, girth, z - 0.071], [x, girth, z + 0.072], girth, girth, 20)
  k.post(steel, [x, girth, z - 0.089], [x, girth, z + 0.091], girth * 0.731, girth * 0.731, 16)
  k.post(iron, [x, girth, z - 0.113], [x, girth, z + 0.112], 0.148)
}
function buffer(k, x, dir) {
  k.box(red, x, 0.966, 0, 0.273, 0.469, 2.66)
  for (const s of [-1, 1]) {
    k.post(iron, [x, 0.98, s * 0.919], [x + dir * 0.481, 0.98, s * 0.919], 0.117, 0.127)
    k.post(steel, [x + dir * 0.449, 0.98, s * 0.919], [x + dir * 0.539, 0.98, s * 0.919], 0.212, 0.221, 12)
  }
  k.post(iron, [x, 0.913, 0], [x + dir * 0.611, 0.913, 0], 0.081)
}
function pacific() {
  const k = kit('Steam and brass')
  const cabin = kit('Cab lamps')
  k.box(iron, -5.721, 1.097, 0, 11.92, 0.653, 1.272)
  k.box(0x292b2b, -5.696, 1.433, 0, 12.168, 0.194, 2.798)
  k.post(boiler, [-8.93, 2.589, 0], [-1.934, 2.589, 0], 1.172, 1.019, 38)
  k.post(iron, [-2.004, 2.589, 0], [0.187, 2.589, 0], 1.042, 1.04, 38)
  k.post(carbon, [0.18, 2.589, 0], [0.286, 2.589, 0], 0.867, 0.84, 32)
  k.post(brass, [0.223, 2.589, 0], [0.366, 2.589, 0], 0.162, 0.177, 14)
  for (let i = 0; i < 11; i++) {
    const x = -8.711 + i * 0.668,
      r = 1.171 - 0.0213 * (x + 8.93)
    k.post(i % 3 === 0 ? brass : 0x132a22, [x, 2.589, 0], [x + 0.053, 2.589, 0], r + 0.029, r + 0.029, 32)
  }
  for (let i = 0; i < 18; i++) {
    const a = (i * TAU) / 18
    k.post(
      steel,
      [0.26, 2.589 + 0.773 * cos(a), 0.773 * sin(a)],
      [0.31, 2.589 + 0.773 * cos(a), 0.773 * sin(a)],
      0.041,
    )
  }
  k.post(carbon, [-0.919, 3.45, 0], [-0.919, 4.396, 0], 0.393, 0.317, 18)
  k.post(brass, [-0.919, 4.33, 0], [-0.919, 4.472, 0], 0.392, 0.415, 18)
  k.post(carbon, [-0.919, 4.452, 0], [-0.919, 4.514, 0], 0.439, 0.439, 18)
  for (const x of [-3.71, -6.849]) {
    k.post(boiler, [x, 3.472, 0], [x, 3.9, 0], 0.441, 0.359, 18)
    k.ball(boiler, x, 3.897, 0, 0.36, 0.194, 0.36)
    k.post(brass, [x, 3.764, 0], [x, 3.821, 0], 0.413, 0.396, 18)
  }
  for (const z of [-0.24, 0.24]) {
    k.post(copper, [-7.937, 3.461, z], [-7.937, 3.969, z], 0.064)
    k.post(brass, [-7.937, 3.885, z], [-7.937, 4.213, z], 0.091, 0.152)
  }
  k.box(boiler, -10.026, 2.141, 0, 2.993, 1.48, 2.621)
  k.box(boiler, -8.756, 3.138, 0, 0.139, 1.731, 2.591)
  k.shape(cover(-10.127, 3.843, 3.514, 0.439, 3.16), iron)
  for (const side of [-1, 1]) {
    const z = 1.327 * side
    k.box(boiler, -10.024, 2.61, z, 2.929, 2.518, 0.094)
    cabin.box(cream, -10.02, 3.267, side * 1.387, 2.291, 0.914, 0.048)
    k.box(brass, -10.121, 3.26, side * 1.425, 0.067, 1.002, 0.036)
    for (const x of [-11.177, -9.421, -8.906]) k.box(iron, x, 3.19, side * 1.436, 0.094, 1.364, 0.041)
    k.box(brass, -10.134, 2.336, side * 1.401, 1.138, 0.332, 0.043)
    k.box(0x442623, -10.139, 2.338, side * 1.433, 0.989, 0.246, 0.046)
    k.post(brass, [-8.438, 2.928, 1.152 * side], [-0.073, 2.928, 1.149 * side], 0.035)
    k.post(iron, [-8.547, 2.051, 1.173 * side], [-2.397, 2.051, 1.173 * side], 0.094)
    k.post(iron, [-2.81, 1.152, side * 1.034], [-1.276, 1.152, side * 1.034], 0.367, 0.361, 16)
    k.post(steel, [-1.278, 1.152, side * 1.034], [-1.181, 1.152, side * 1.034], 0.374, 0.353, 16)
    for (let i = 0; i < 4; i++) k.box(steel, -11.119, 0.293 + 0.304 * i, side * 1.337, 0.677, 0.06, 0.347)
    for (const x of [-0.423, -1.61, -9.583, -10.974]) bogie(k, x, side * gauge, 0.472)
    for (const x of [-3.488, -5.472, -7.456]) {
      k.box(boiler, x, 1.792, side * inset, 1.688, 0.469, 0.362)
      k.post(iron, [x, wheelRadius, -gauge], [x, wheelRadius, gauge], 0.149)
    }
    k.box(0x23221b, 0.183, 1.633, side * 1.042, 0.386, 0.349, 0.336)
    cabin.post(0xfef7bf, [0.377, 1.636, side * 1.042], [0.428, 1.636, side * 1.042], 0.131, 0.133, 14)
  }
  buffer(k, 0.356, 1)
  return { body: k.build(), glass: cabin.build() }
}
function tender() {
  const k = kit('Coal tender')
  const r = seed(80386)
  k.box(carbon, 0, 0.937, 0, 7.381, 0.574, 2.011)
  k.box(boiler, 0, 2.073, 0, 7.019, 2.047, 2.62)
  for (const side of [-1, 1]) {
    for (const x of [-2.763, -1.402, 1.402, 2.763]) bogie(k, x, side * gauge, 0.554)
    k.box(brass, 0, 2.767, side * 1.329, 6.847, 0.055, 0.045)
    k.box(brass, 0, 1.487, side * 1.329, 6.847, 0.053, 0.045)
    k.box(iron, 0, 3.058, side * 1.329, 7.093, 0.149, 0.129)
    for (let j = 0; j < 8; j++) k.box(0x17271d, -3.352 + j * 0.962, 2.218, side * 1.366, 0.072, 1.614, 0.065)
  }
  const lump = new T.DodecahedronGeometry(0.288)
  for (let i = 0; i < 104; i++) {
    const x = (r() - 0.5) * 5.88,
      z = (r() - 0.5) * 1.88
    k.shape(
      lump,
      r() < 0.41 ? 0x191813 : 0x292a25,
      [x, 3.041 + 0.393 * r() - 0.122 * z * z, z],
      [1.354, 0.919, 1.191],
      [r() * 3, TAU * r(), 0],
    )
  }
  buffer(k, -3.619, -1)
  return k.build()
}
function coach() {
  const base = kit('Raised panel coach')
  const pane = kit('Lit compartments')
  base.box(iron, 0, 0.928, 0, 17.982, 0.447, 2.331)
  base.box(maroon, 0, 1.684, 0, 18.239, 1.173, 2.821)
  base.box(cream, 0, 2.949, 0, 18.244, 1.429, 2.849)
  base.shape(cover(0, 3.611, 18.481, 0.471, 3.011), 0x393f40)
  for (let j = 0; j < 8; j++) base.box(0x282d2f, 7.49 - j * 2.17, 4.086, 0, 0.519, 0.135, 0.451)
  for (const side of [-1, 1]) {
    const z = 1.457 * side
    base.box(brass, 0, 2.144, z, 18.082, 0.058, 0.039)
    base.box(maroon, 0, 3.52, z, 18.26, 0.114, 0.067)
    for (let j = 0; j < 11; j++) {
      const x = -7.319 + j * 1.469
      base.box(0x392920, x, 2.898, z, 1.261, 1.041, 0.066)
      pane.box(j % 4 === 1 ? 0xd79d57 : 0xffdfab, x, 2.904, z + 0.057 * side, 1.135, 0.936, 0.051)
      base.box(0x654332, x, 3.199, z + 0.098 * side, 1.164, 0.063, 0.023)
      base.box(cream, x, 3.309, z + 0.094 * side, 0.073, 0.242, 0.033)
      base.box(0x431b1a, x, 1.647, z, 1.14, 0.699, 0.039)
      base.box(0x733126, x, 1.646, z + 0.031 * side, 1.055, 0.61, 0.032)
    }
    for (const sign of [-1, 1]) {
      base.box(0x80402d, sign * 8.525, 2.397, z, 0.921, 2.357, 0.071)
      pane.box(0xf0a86c, sign * 8.525, 2.87, z + 0.057 * side, 0.583, 0.791, 0.044)
      base.box(iron, sign * 6.671, 0.68, side * 0.882, 3.04, 0.359, 0.177)
      base.box(0x202120, sign * 9.105, 2.409, 0, 0.547, 2.674, 2.117)
      for (const x of [sign * 5.713, sign * 7.631]) bogie(base, x, side * gauge, 0.526)
    }
  }
  return { body: base.build(), glass: pane.build() }
}
function expansion() {
  const g = kit('Coupling and piston rods')
  g.box(nickel, -5.447, 0, 0, 4.192, 0.132, 0.072)
  for (const x of [-3.488, -5.472, -7.456]) {
    g.post(steel, [x, 0, -0.106], [x, 0, 0.109], 0.129)
    g.post(iron, [x, 0, -0.139], [x, 0, 0.141], 0.072)
  }
  return g.build()
}

function express(root) {
  const green = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.421,
    metalness: 0.336,
    side: T.DoubleSide,
  })
  const pane = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.182,
    metalness: 0.475,
    color: 0x364655,
    emissive: 0xffab4b,
    emissiveIntensity: 0.211,
  })
  const stock = coach()
  const lead = pacific()
  const tyre = coupledWheel(),
    rod = expansion()
  const node = part(root, 'Three-cylinder express', lead.body, green, 0, 0, 0, false)
  part(root, 'Cab glazing', lead.glass, pane, 0, 0, 0, false)
  part(root, 'Tender', tender(), green, -15.781, 0, 0, false)
  const coaches = []
  for (let i = 0; i < 5; i++) {
    const x = -29.029 - i * coachLength
    const box = group(root, 'Coach ' + (i + 1), x, 0, 0)
    part(box, 'Mahogany and ivory panels', stock.body, green, 0, 0, 0, false)
    part(box, 'Compartment lights', stock.glass, pane, 0, 0, 0, false)
    coaches.push(box)
  }
  const crank = [-1, 1].map((side) => {
    const wheels = []
    for (const x of [-3.488, -5.472, -7.456]) {
      wheels.push(part(root, 'Driving wheel', tyre, green, x, wheelRadius, side * inset, false))
    }
    const bar = part(root, 'Coupling rod', rod, green, 0, wheelRadius, side * (inset + 0.204), false)
    const main = part(
      root,
      'Connecting rod',
      new T.BoxGeometry(1, 0.109, 0.078),
      green,
      0,
      wheelRadius,
      side * (inset + 0.298),
      false,
    )
    const trunk = part(
      root,
      'Piston rod',
      new T.BoxGeometry(1, 0.078, 0.078),
      green,
      0,
      1.086,
      side * (inset + 0.298),
      false,
    )
    main.material = new T.MeshStandardMaterial({ color: 0xb9b9b6, roughness: 0.388, metalness: 0.746 })
    trunk.material = main.material
    return { wheels, bar, main, trunk, side }
  })
  reflected(root)
  const exhaust = plume(root)
  const extend = (node, a, b) => {
    const dist = b.clone().sub(a)
    node.position.copy(a).lerp(b, 0.5)
    node.rotation.z = Math.atan2(dist.y, dist.x)
    node.scale.x = dist.length()
  }
  function animate(x, speed, t, dark) {
    pane.emissiveIntensity = 0.161 + dark * 1.761
    node.rotation.x = 0.008 * sin(x * 1.74)
    for (const { wheels, bar, main, trunk, side } of crank) {
      const angle = -x / wheelRadius + side * PI * 0.25
      for (const wheel of wheels) wheel.rotation.z = angle
      const dx = throwRadius * cos(angle)
      const dy = throwRadius * sin(angle)
      bar.position.set(dx, wheelRadius + dy, bar.position.z)
      const toe = V(dx - 5.472, wheelRadius + dy, main.position.z)
      const slide = V(toe.x + Math.sqrt(2.463 ** 2 - (1.086 - toe.y) ** 2), 1.086, main.position.z)
      extend(main, toe, slide)
      extend(trunk, slide, V(-1.738, 1.086, trunk.position.z))
    }
    for (let j = 0; j < coaches.length; j++) coaches[j].rotation.x = 0.013 * sin(x * 0.557 - j)
    exhaust(t, speed, dark)
  }
  return { animate, crank, coaches }
}

// Lock the velocity once the engine enters the foreground. A late brake
// from the cyclist can never freeze a locomotive on the viaduct.
export function trainMotion(site, s, plan = null) {
  const start = site.at - s.d
  const reset =
    !plan ||
    plan.id !== site.index ||
    s.clock < plan.time ||
    s.clock - plan.time > 1.58 ||
    Math.abs(s.d - plan.d) > 56
  const first = start < 347
  const speed = clamp(11.771 + 0.462 * s.v, 20.71, 30.16)
  let velocity = reset ? speed : plan.velocity
  let x = (111 - start) * 0.829
  if (!reset && plan.lock) x = plan.x + velocity * (s.clock - plan.time)
  else velocity = speed
  return { id: site.index, d: s.d, time: s.clock, x, velocity, lock: first || (!reset && plan.lock) }
}
export function expressLine(parent) {
  const frame = group(parent, 'Railway cutting')
  const root = group(frame, 'Packet express')
  let engine, plan
  function update(s, pose, bridge, dark) {
    const { site } = bridge
    frame.visible = !!site?.rail
    if (!frame.visible) {
      plan = null
      return null
    }
    plan = trainMotion(site, s, plan)
    const { x, velocity } = plan
    const show = x > -514 && x < 342
    frame.visible = show
    if (!show) return null
    if (!engine) engine = express(root)
    frame.position.copy(site.origin).sub(pose.origin)
    frame.position.y += trackLevel
    frame.rotation.y = site.yaw
    root.position.x = x
    engine.animate(x, velocity, s.clock, dark)
    return { index: site.index, age: (x - 66.61) / velocity }
  }
  return {
    frame,
    root,
    update,
    get engine() {
      return engine
    },
  }
}
