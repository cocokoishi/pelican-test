import { radius, halfWheelbase } from '../dimensions.js'
import { routes } from '../routes.js'

export const axle = halfWheelbase
export const hz = 120
export const dt = 1 / hz
export { letterCount, maxPoints, stars } from './score.js'
// Each six-beat phrase describes the jump pad under a letter.
// T: stay on the timber, J: jump, W: unfold wings and glide.
const plans = [
  'JJTJTJ TJWTTJ JTWWTT JJWTJW',
  'JTTWJW JTWJJT WJTTJW JWTTWW',
  'JWWTJT WJWWTJ TWJTJW WJWWTJ',
  'TJWTWJ WJTJTJ WTTWJW JWWWJT',
  'JWJJTW TJWWJJ JTWTTW JWJWTJ',
  'WJTJWJ JJJTWW JTWJTT WJWJTW',
  'JTWWJJ WTJJTT WWWJTW JTWJWT',
  'WTJJTJ WWTWJJ JJWTTW WJTJJW',
  'JWTTWW JJWJWT WTWJJW WJTJWW',
  'WWJJTJ TJJWJJ TWJWJW JWTWWW',
  'JJTWJW JTWWTJ WWWTJJ WJJWJJ',
  'WTWJWJ JJTWJW WJTWJJ WJWWJJ',
  'TJWTJJ WJJWWJ JWJWTT WWWJJW',
  'JWJWJJ WTJWWJ WJWTJW WWTWJW',
  'WWTJJW JWJJTW JTWWJJ WJWWWJ',
  'JWWTWW JJWTTW JJWWJW WWJTTW',
  'WJJJWJ WWWTJJ JTWWJJ WWJTJW',
  'JWJWWJ TWWJWJ WJWJJW JWTTWW',
  'WTWJWW JJWJJW JJTJJJ WJWJWW',
  'JJWWJW WJTWWW JWJTJW WJJWTW',
  'WWJWJJ WWWJJT WJWJJW JTWJWW',
  'WJJWWJ JWTWJW JWWWJT WJJWJW',
  'JJWJWW WJTJJW WTJWJJ WJWWJW',
  'WJWJWW JWJJWW WWTJJW WJWWJJ',
].map((s) => s.replaceAll(' ', ''))
export const names = [
  '风帆初跳',
  '白浪滑道',
  '鲸背上的桥',
  '果园弹簧',
  '蓝瓦连跳',
  '拱门回旋',
  '麦尖飞掠',
  '磨坊过山车',
  '气球天梯',
  '绿洲脊线',
  '红岩长坡',
  '与火车并肩',
  '枫叶浮桥',
  '松果弯道',
  '瀑布直降',
  '樱花跳台',
  '茶园拾级',
  '星轨起飞',
  '雪松长桥',
  '冰川落差',
  '追上极光',
  '月光踏板',
  '灯火接力',
  '最后的风',
]
export function layout(i) {
  const route = routes[i]
  const level = i / (routes.length - 1)
  const speed = 7.92 + level * 2.12
  const interval = 4.49 - level * 1.15
  const beats = Array.from(plans[i], (kind, k) => {
    const swing =
      (0.14 + 0.14 * level) * Math.sin(0.83 * i + 2.27 * k) + 0.082 * Math.cos(1.18 * k + i * 0.921)
    const start = Math.round((4.2 + interval * k + swing) * hz)
    const aim = kind === 'T' ? 0.59 : kind === 'W' ? 1.092 : 0.554
    return { kind, index: k, start, aim: start + Math.round(aim * hz) }
  })
  const ticks = beats.at(-1).start + Math.round(5.682 * hz)
  const duration = ticks / hz
  return { i, name: names[i], route, speed, level, beats, duration, ticks, length: speed * duration }
}

// Long hills and shorter rollers are continuous at the edges of a mesh tile.
// Return height and slope together so contact calculations use the same surface.
export function profile(course) {
  const { level: q, i, speed } = course
  const shape = [
    [0.618 + 0.451 * q, 0.387 + 0.026 * (i % 3), 0.82 * i],
    [0.828 + 0.534 * q, 0.813 + 0.144 * Math.sin(i), 1.433 * i - 1.23],
    [0.343 + 0.267 * q, 1.461 + 0.211 * Math.cos(i * 2.1), 2.172 * i - 0.62],
    [0.124 + 0.105 * q, 2.277 + 0.207 * Math.sin(i * 0.491), 3.839 * i - 0.71],
  ]
  const waves = shape.map(([a, b, c]) => [a, b / speed, c])
  const base = 1.142 + shape.reduce((s, w) => s + w[0], 0)
  function point(x) {
    let h = base,
      m = 0
    for (let i = 0; i < waves.length; i++) {
      const w = waves[i],
        p = w[1] * x + w[2]
      h += w[0] * Math.sin(p)
      m += w[0] * w[1] * Math.cos(p)
    }
    return { h, m }
  }
  point.waves = waves
  point.base = base
  return point
}
const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
// Offset every road sample along its own normal by the tyre radius. Invert
// the resulting monotone x coordinates once, then solve the rigid wheelbase
// constraint. The two axles land on the offset curve rather than a heightmap.
export function track(course) {
  const point = profile(course)
  const samples = 12
  const begin = -12,
    length = Math.ceil((course.length - 2 * begin) * samples) + 1
  const centers = new Float64Array(length)
  let prevX = begin - 3,
    prevY = 0,
    cursor = 0
  for (let i = -24; cursor < length; i++) {
    const x = begin + i / samples
    const { h, m } = point(x),
      n = radius / Math.hypot(1, m)
    const a = x - m * n,
      b = h + n
    while (cursor < length && begin + cursor / samples <= a) {
      const u = (begin + cursor / samples - prevX) / (a - prevX)
      centers[cursor++] = prevY + (b - prevY) * u
    }
    prevX = a
    prevY = b
  }
  const between = (data, x) => {
    const k = clamp((x - begin) * samples, 0, length - 1.0000001)
    const m = Math.floor(k)
    return data[m] + (k - m) * (data[m + 1] - data[m])
  }
  const height = new Float64Array(length),
    angles = new Float64Array(length),
    frontMiles = new Float64Array(length),
    rearMiles = new Float64Array(length)
  let pitch = 0,
    prevRear,
    prevFront,
    lastOffset
  for (let i = 0; i < length; i++) {
    const x = begin + i / samples
    let front, rear
    for (let k = 0; k < 4; k++) {
      const half = axle * Math.cos(pitch)
      front = between(centers, x + half)
      rear = between(centers, x - half)
      pitch = Math.atan2(front - rear, 2 * half)
    }
    height[i] = (front + rear) * 0.5
    angles[i] = pitch
    // When the bicycle pitches, the two axles travel slightly different
    // distances on the same path. Integrate their true displacements.
    const offset = axle * Math.cos(pitch)
    if (i) {
      const delta = offset - lastOffset
      frontMiles[i] = frontMiles[i - 1] + Math.hypot(1 / samples + delta, front - prevFront)
      rearMiles[i] = rearMiles[i - 1] + Math.hypot(1 / samples - delta, rear - prevRear)
    }
    prevRear = rear
    prevFront = front
    lastOffset = offset
  }
  const zero = between(rearMiles, 0),
    zeroFront = between(frontMiles, 0)
  function at(x) {
    const cy = between(height, x)
    const vy = ((between(height, x + 0.057) - between(height, x - 0.057)) * course.speed) / 0.114
    return {
      cy,
      vy,
      pitch: between(angles, x),
      roll: between(rearMiles, x) - zero,
      frontRoll: between(frontMiles, x) - zeroFront,
    }
  }
  return { at, point }
}
