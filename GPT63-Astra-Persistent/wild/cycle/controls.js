import { V, PI, TAU, sin, cos, group, torus, wire } from '../lib/space.js'
import { batch } from '../lib/batch.js'
import { aligned, box, tube, collar, ferrule, lathe, machineScrew, rivet, spindleCap } from './machine.js'
import { headTop, steerAxis, seatLug } from './frame.js'

export const barCentre = V(0.416, 0.966)
function stem(parent, m) {
  const tip = headTop.clone().addScaledVector(steerAxis, 0.094)
  tube(parent, 'Quill', m.nickel, headTop, tip, 0.01364, 0.01492, 0, 47)
  const pillar = aligned(parent, 'Quill clamp', headTop, steerAxis)
  ferrule(pillar, 'Head bearing washer', m.aged, 0.009, 0.008, 0.0239, 0.02276, 0.00131)
  ferrule(pillar, 'Top nut', m.alloy, 0.0164, 0.011, 0.02373, 0.02274, 0.00098, 8)
  ferrule(pillar, 'Cable hanger', m.brass, 0.0274, 0.0036, 0.0194, 0.0194)
  ferrule(pillar, 'Locknut', m.nickel, 0.0311, 0.00923, 0.0171, 0.0163)
  machineScrew(parent, m, tip, steerAxis, 0.00881)
  const base = tip.clone().addScaledVector(steerAxis, -0.0144)
  tube(parent, 'Stem extension', m.nickel, base, barCentre, 0.01481, 0.01289, 0, 36)
  spindleCap(parent, 'Bar clamp', m.alloy, ...barCentre, 0.01926, 0.052, 35)
  box(
    parent,
    'Clamp ears',
    m.nickel,
    barCentre.x + 0.013,
    barCentre.y - 0.00967,
    0,
    0.02147,
    0.0178,
    0.02781,
    0.0027,
    1,
  )
  machineScrew(parent, m, [barCentre.x + 0.021, barCentre.y - 0.00877, 0], [1, -0.277, 0], 0.00662)
  for (const s of [-1, 1]) {
    torus(parent, 'Clamp edge', m.nickel, barCentre.x, barCentre.y, s * 0.0248, 0.01862, 0.00144, 46, 8)
    spindleCap(parent, 'Clamp trim', m.brass, barCentre.x, barCentre.y, s * 0.02918, 0.01307, 0.00293, 28)
  }
}
function lever(root, m, s) {
  const x = 0.235,
    y = 1.001,
    z = s * 0.205
  const pivot = V(x - 0.0017, y - 0.013, z + s * 0.0141)
  const bow = group(root, 'Brake lever', ...pivot)
  wire(
    bow,
    'Lever blade',
    m.nickel,
    [
      [0, 0, 0],
      [-0.005, -0.011, s * 0.017],
      [-0.021, -0.016, s * 0.028],
      [-0.056, -0.013, s * 0.028],
      [-0.099, -0.005, s * 0.019],
      [-0.127, -0.001, s * 0.009],
    ],
    0.00411,
    11,
    29,
  )
  rivet(bow, m.nickel, [-0.127, -0.001, s * 0.009], [-1, 0.1, -s * 0.33], 0.00581)
  const collarBody = V(x, y, z)
  collar(
    root,
    'Split clamp',
    m.aged,
    collarBody.clone().add(V(-0.009, 0.001, 0)),
    collarBody.clone().add(V(0.012, -0.001, 0)),
    0.0159,
  )
  box(
    root,
    'Lever hood',
    m.black,
    x + 0.0047,
    y - 0.00764,
    z + s * 0.0101,
    0.0351,
    0.03261,
    0.0263,
    0.0084,
    2,
  )
  machineScrew(root, m, [x + 0.002, y - 0.004, z + s * 0.024], [0, 0, s], 0.00612, 'slot')
  tube(
    root,
    'Lever ferrule',
    m.nickel,
    [x + 0.0191, y - 0.012, z + s * 0.008],
    [x + 0.03911, y - 0.012, z + s * 0.008],
    0.00418,
  )
  torus(
    root,
    'Ferrule lip',
    m.brass,
    x + 0.034,
    y - 0.012,
    z + s * 0.008,
    0.00427,
    0.00091,
    21,
    6,
  ).rotation.y = PI / 2
  batch(bow)
  bow.userData.keep = true
  return { bow, hose: V(x + 0.038, y - 0.012, z + s * 0.008) }
}
function wrap(root, m, s) {
  const start = V(0.222, 1.0028, s * 0.204)
  const axis = V(-0.155, 0.0054, -s * 0.017).normalize()
  const leather = aligned(root, 'Hand-stitched grips', start, axis)
  const L = 0.155
  lathe(
    leather,
    'Oiled leather wrap',
    m.barTape,
    [
      [0, 0.0126],
      [0.0016, 0.01621],
      [0.0113, 0.01756],
      [0.022, 0.01743],
      [0.058, 0.0169],
      [0.098, 0.01742],
      [0.139, 0.01849],
      [L - 0.005, 0.0187],
      [L, 0.01733],
    ],
    41,
  )
  const seam = []
  for (let j = 0; j < 238; j++) {
    const t = j / 237
    const a = (t * 9.51 + 0.09) * TAU
    const r = 0.01757 + 0.00065 * t - 0.00076 * sin(t * PI * 1.27)
    seam.push([r * cos(a), r * sin(a), 0.0061 + t * 0.1448])
  }
  wire(leather, 'Overlapping wrap seam', m.harness, seam, 0.00075, 6, 232)
  for (let j = 0; j < 22; j++) {
    const u = 0.0058 + j * 0.00651
    const top = -0.01768 - (0.00073 * u) / L
    wire(
      leather,
      'Waxed grip stitch',
      m.thread,
      [
        [0.00416, top + 0.00014, u],
        [-0.0047, top + 0.00017, u + 0.00319],
      ],
      0.000431,
      4,
      1,
    )
  }
  for (const a of [-0.00235, L - 0.00351]) {
    ferrule(
      leather,
      'Grip lockring',
      m.nickel,
      a,
      0.00627,
      a > 0 ? 0.01941 : 0.01755,
      a > 0 ? 0.0189 : 0.01712,
      0.00077,
      29,
    )
    torus(leather, 'Gilt grip line', m.brass, 0, 0, a + 0.00444, a > 0 ? 0.01914 : 0.01739, 0.000553, 35, 6)
  }
  ferrule(leather, 'Bar end', m.harness, L + 0.0016, 0.00394, 0.01738, 0.01669, 0.00068, 31)
  machineScrew(leather, m, [0, 0, L + 0.00571], [0, 0, 1], 0.00546, 'allen')
}
function brassBell(root, m) {
  const pos = V(0.39, 1.0067, 0.118)
  const axis = V(0.11, 1, 0.168).normalize()
  const bell = aligned(root, 'Thumb bell', pos, axis)
  tube(root, 'Bell shoe', m.black, [0.394, 0.978, 0.115], pos, 0.00668)
  lathe(
    bell,
    'Spun brass dome',
    m.brass,
    [
      [-0.009, 0.0289],
      [-0.007, 0.0291],
      [-0.0051, 0.029],
      [-0.0018, 0.02794],
      [0.0052, 0.0252],
      [0.011, 0.02091],
      [0.015, 0.0146],
      [0.01845, 0.00768],
      [0.01893, 0.0001],
    ],
    56,
  )
  torus(bell, 'Bell lip', m.brass, 0, 0, -0.00936, 0.0291, 0.00124, 55, 8)
  ferrule(bell, 'Bell post', m.aged, -0.0224, 0.0417, 0.00423, 0.00381)
  machineScrew(bell, m, [0, 0, 0.018], [0, 0, 1], 0.00426, 'slot', m.nickel)
  const click = group(bell, 'Bell striker', 0, 0, -0.0133)
  wire(
    click,
    'Spring',
    m.black,
    [
      [0, 0, 0],
      [0.0271, 0, 0],
      [0.032, 0, 0.00311],
      [0.0319, 0, 0.01172],
    ],
    0.00184,
    8,
    13,
  )
  spindleCap(click, 'Clapper', m.aged, 0.033, 0, 0.01372, 0.00561, 0.00819, 21)
  box(click, 'Thumb pad', m.rubber, 0.0421, -0.00494, 0, 0.0231, 0.01692, 0.0061, 0.0023, 1)
  batch(click)
  click.userData.keep = true
  return click
}
function housing(root, m, start, end, rear) {
  const cable = group(root, rear ? 'Rear brake housing' : 'Front brake housing')
  const mid = rear
    ? [
        [0.326, 0.949, 0.231],
        [0.411, 0.91, 0.171],
        [0.462, 0.87, 0.082],
        [0.451, 0.839, -0.007],
        [0.377, 0.813, -0.061],
        [0.299, 0.797, -0.042],
        [0.22, 0.774, -0.0215],
        [-0.113, 0.658, -0.021],
        [-0.219, 0.635, -0.029],
        [-0.263, 0.618, -0.0213],
      ]
    : [
        [0.369, 0.934, -0.226],
        [0.482, 0.903, -0.161],
        [0.531, 0.839, -0.094],
        [0.505, 0.792, -0.041],
        [0.456, 0.748, -0.016],
      ]
  const pt = wire(cable, 'Bowden cable', m.seal, [start, ...mid, end], 0.00252, 8, mid.length * 9)
  const last = V(...mid[mid.length - 1])
  tube(cable, 'Housing end', m.nickel, end, end.clone().lerp(last, 0.173), 0.00347)
  if (rear) {
    for (const t of [0.18, 0.709]) {
      const a = seatLug.clone().lerp(headTop.clone().addScaledVector(steerAxis, -0.0213), t)
      a.z = -0.0174
      box(
        cable,
        'Cable guide',
        m.enamel,
        a.x,
        a.y - 0.0177,
        a.z,
        0.0141,
        0.0261,
        0.00659,
        0.0021,
        1,
      ).rotation.z = 0.326
      machineScrew(cable, m, [a.x, a.y - 0.02, a.z - 0.00341], [0, 0, -1], 0.00231, 'slot')
    }
  }
  return pt
}

export function handlebar(root, m, front, rear) {
  const bar = group(root, 'Swept handlebar')
  stem(bar, m)
  const levers = []
  for (const s of [-1, 1]) {
    wire(
      bar,
      'Bent chrome tube',
      m.nickel,
      [
        barCentre,
        [0.416, 0.966, s * 0.036],
        [0.413, 0.968, s * 0.077],
        [0.384, 0.978, s * 0.146],
        [0.341, 0.99, s * 0.189],
        [0.281, 0.996, s * 0.204],
        [0.224, 1.0025, s * 0.204],
        [0.168, 1.004, s * 0.199],
        [0.085, 1.008, s * 0.189],
      ],
      0.01191,
      22,
      61,
    )
    wrap(bar, m, s)
    const { bow, hose } = lever(bar, m, s)
    levers.push({ s, bow })
    housing(bar, m, hose, s < 0 ? front.cable : rear.cable, s > 0)
  }
  const striker = brassBell(bar, m)
  batch(bar)
  function actuate(braking, bellTime) {
    for (const { s, bow } of levers) {
      const v = s > 0 ? braking : 0.813 * braking
      bow.rotation.y = -s * 0.179 * v
      bow.rotation.z = -0.138 * v
    }
    front.squeeze(braking * 0.813)
    rear.squeeze(braking)
    striker.rotation.z =
      bellTime >= 0 && bellTime < 0.7 ? 0.359 * sin(bellTime * 94) * Math.exp(-6 * bellTime) : 0
  }
  return { bar, actuate }
}
