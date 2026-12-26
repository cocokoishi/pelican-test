import { T, V, mesh, group, rod, tube } from './shape.js'
import { batch, round, cone } from './scenery.js'
export const pilots = [
  ['海鹦', '泡泡', '每天把一条小鱼藏在左翼下面，当作紧急午餐。'],
  ['橘猫', '蜜柑', '在蓝屋顶上学会起飞，依然不会降落。'],
  ['蜜蜂', '嗡嗡', '认识原野上的每朵花，连它们几点起床也知道。'],
  ['耳廓狐', '沙沙', '耳朵太大，一不小心就会听见明天的风。'],
  ['松鼠', '栗子', '画了一张藏宝图，标出了整个山谷的松果。'],
  ['熊猫', '团子', '轻轻推开一朵云，就能找到它的午睡吊床。'],
  ['海豹', '雪球', '在冰面上滑得比飞得快，每次起飞都舍不得刹车。'],
  ['月兔', '糯米', '爱把星屑撒在船灯上，给晚归的人指路。'],
]
// Courier flights come between bell challenges and never overlap them.
const flybys = [398, 1118, 1834, 2537]
export function flightAt(s) {
  const k = flybys.findIndex((x) => Math.abs(x - s.local) < 86)
  return k < 0 ? null : { k, offset: (s.local - flybys[k]) / 86 }
}
const ink = 0x16263d,
  white = 0xfffcf0,
  pink = 0xff8c85
const colors = [0x1f3954, 0xff9323, 0xffce1e, 0xf1a34a, 0xb45523, white, 0xbad8e4, white]
function plane(p, c) {
  const geometry = new T.BufferGeometry()
  const points = []
  for (let d of [-1, 1]) {
    const tip = [1.22, 0, 0],
      edge = [-0.95, 0.297, d * 0.993],
      inside = [-0.57, 0.08, 0.11 * d],
      keel = [-0.68, -0.392, 0]
    points.push(...tip, ...edge, ...inside, ...inside, ...keel, ...tip)
    rod(p, c, edge, tip, 0.015)
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.computeVertexNormals()
  mesh(p, geometry, white)
}
export function model(parent, type, glider = true) {
  const g = group(parent),
    pilot = group(g),
    h = group(pilot, -0.101, 0.704, 0)
  const fur = colors[type]
  const trim = [0xff4e29, 0x127c93, 0x221e33, 0x009886, 0xffcc40, 0xf43d4f, 0x1c70ba, 0xef5077][type]
  if (glider) plane(pilot, trim)
  round(pilot, fur, -0.13, 0.306, 0, 0.318, 0.345, 0.29)
  round(pilot, white, 0.089, 0.278, 0, 0.146, 0.251, 0.228)
  round(h, fur, 0, 0, 0, 0.424, 0.41, 0.45)
  for (let s of [-1, 1]) {
    if (type === 0) {
      round(h, white, 0.272, 0, 0.178 * s, 0.161, 0.285, 0.24)
      round(h, 0xff7621, 0.459, -0.033, 0, 0.187, 0.112, 0.169)
    } else if (type === 2) {
      rod(h, ink, [0, 0.298, 0.13 * s], [-0.084, 0.581, 0.265 * s], 0.019)
      round(h, ink, -0.084, 0.581, 0.265 * s, 0.063, 0.069, 0.065)
      round(h, 0xfcfaff, -0.379, -0.212, 0.26 * s, 0.25, 0.094, 0.152, -0.563)
    } else if (type === 5) {
      round(h, ink, -0.102, 0.311, 0.337 * s, 0.142, 0.155, 0.156)
      round(h, ink, 0.368, 0.036, 0.216 * s, 0.078, 0.142, 0.126)
    } else if (type === 7) {
      round(h, white, -0.104, 0.501, 0.198 * s, 0.143, 0.378, 0.13, 0.197)
      round(h, pink, 0.018, 0.551, 0.198 * s, 0.061, 0.248, 0.072, 0.198)
    } else if (type !== 6) {
      const a = type === 3 ? 0.53 : 0.334
      cone(h, fur, -0.056, 0.252 + a * 0.33, 0.283 * s, 0.018, 0.186, a, 10).rotation.x = 0.347 * s
      round(h, pink, 0.032, 0.325 + a * 0.298, 0.291 * s, 0.055, a * 0.286, 0.077)
      round(h, white, 0.313, -0.138, 0.096 * s, 0.149, 0.116, 0.144)
    }
    const px = type === 0 || type === 5 ? 0.432 : 0.368
    round(h, ink, px, 0.041, 0.2 * s, 0.046, 0.062, 0.049)
    round(h, white, px + 0.029, 0.064, 0.228 * s, 0.015, 0.021, 0.016)
    round(h, pink, 0.316, -0.049, 0.29 * s, 0.031, 0.035, 0.061)
    round(pilot, fur, 0.158, 0.274, 0.245 * s, 0.137, 0.113, 0.093)
    if (type === 1 || type === 6)
      for (let j = -1; j <= 1; j++)
        rod(h, ink, [0.382, -0.132, 0.205 * s], [0.38, -0.14 + 0.061 * j, 0.47 * s], 0.006)
  }
  if (type !== 0 && type !== 2) round(h, type === 1 ? pink : ink, 0.451, -0.081, 0, 0.056, 0.043, 0.059)
  if (type === 4)
    tube(
      pilot,
      fur,
      [
        [-0.295, 0.23, 0],
        [-0.68, 0.419, 0],
        [-0.73, 0.844, 0],
        [-0.576, 0.768, 0],
      ],
      0.119,
    )
  if (type === 2)
    for (let j = 0; j < 2; j++) round(pilot, ink, -0.13, 0.181 + j * 0.112, 0, 0.327, 0.045, 0.301)
  round(pilot, trim, -0.094, 0.388, 0, 0.375, 0.073, 0.349)
  round(pilot, trim, -0.48, 0.353, 0.056, 0.284, 0.057, 0.094, 0.147)
  batch(pilot)
  return g
}
export function visitors(scene) {
  const cache = new Map(),
    head = V(0, 0, 0),
    body = V(0, 0, 0)
  return (s, t, camera) => {
    for (const m of cache.values()) m.visible = false
    const f = s.flight || s.ridge ? null : flightAt(s)
    if (!f) return false
    const i = s.route.region
    if (!cache.has(i)) cache.set(i, model(scene, i))
    const m = cache.get(i)
    m.visible = true
    const mobile = camera.aspect < 0.82
    const z = mobile ? -1.31 : -2.42
    const x = mobile ? -1.39 : -4.516
    const arc = 0.171 * Math.sin(t * 1.616)
    const edge = 9 * Math.pow(f.offset, 5)
    m.position.set(
      x + edge,
      mobile
        ? Math.min(5.88, 2.18 + 1.91 / camera.aspect) + arc
        : 3.079 + arc + 0.382 * Math.sin(t * 0.709 + f.k),
      z,
    )
    m.rotation.y = -0.76 + 0.169 * Math.sin(t * 0.983)
    m.rotation.z = 0.109 * Math.cos(t * 1.616)
    m.rotation.x = 0.164 * Math.sin(t * 0.685)
    m.scale.setScalar(mobile ? 0.83 : 1.058)
    camera.updateMatrixWorld()
    m.updateMatrixWorld()
    head.set(-0.101, 0.704, 0).applyMatrix4(m.matrixWorld).project(camera)
    body.set(0, 2.4, 0).project(camera)
    return (
      head.z < 1 &&
      head.z > -1 &&
      Math.abs(head.x) < 0.91 &&
      Math.abs(head.y) < 0.88 &&
      (Math.abs(head.x - body.x) * camera.aspect > 0.43 ||
        Math.abs(head.y - body.y) > (mobile ? 0.28 : 0.54))
    )
  }
}
