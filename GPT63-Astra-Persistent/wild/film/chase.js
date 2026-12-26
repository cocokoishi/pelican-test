import { T, V, PI, TAU, axisY, clamp, cos, sin, smooth, lerp, wrap, rad } from '../lib/space.js'
import { curvature, bearing } from '../coast/track.js'
import { finishDuration } from '../race/runout.js'

const presets = ['追逐', '贴地', '并行', '迎面', '高空']
function frame(azimuth, rise, range, fov, target, rest = {}) {
  return {
    azimuth,
    rise,
    range,
    fov,
    target,
    cx: 0.5,
    cy: 0.522,
    roll: 0,
    aperture: 0.0022,
    bias: 0,
    ...rest,
  }
}
function live(p, index, aspect, reverse) {
  const t = p.clock
  const portrait = aspect < 0.89
  const speed = smooth(14, 42.1, p.v)
  const shot = p.boost * 0.41 + p.flash * 0.27 + 0.36 * smooth(0.07, 0.78, p.burst)
  const idle = sin(t * 0.576)
  const arch = smooth(0.11, 0.789, p.airTime) * smooth(0.066, 3.743, p.lift)
  const airborne = smooth(0.037, 0.781, p.lift)
  const bend = clamp(curvature(p.d + 10) * 26, -0.24, 0.24)
  const wave = Math.min(1, p.damage * 1.62)
  const rocking = wave * 0.046 * sin(t * 57) + 0.017 * p.flash * sin(t * 48)
  const dive = clamp(p.vy * 0.026, -0.32, 0.26) * arch
  const terrain = p.lift
  const level = 0.889 + terrain
  const pulse = clamp(p.thrust, 0, 1) * sin(0.194 + p.thrust * 2.93)
  const roll = 0.104 * p.lean + 0.17 * bend + rocking + p.heading * 0.081
  const rscale = Math.max(1, 0.889 / aspect)
  const high = portrait ? 0.502 : 0.514
  if (index === 1 && !reverse) {
    return frame(
      -1.258 + 0.032 * idle,
      0.312 + 1.36 * arch - dive,
      3.383 * clamp(1.012 / aspect, 1, 1.711),
      47.57 + speed * 7.886 + shot * 3.861,
      V(0.229, level, 0),
      { cy: high, cx: 0.448, roll: roll * 0.69, bias: -0.267 },
    )
  }
  if (index === 2 && !reverse) {
    return frame(
      -0.255 + 0.228 * sin(t * 0.38),
      0.254 + 0.229 * idle + 0.564 * arch,
      4.33 * rscale,
      33.45 + speed * 3.26 + shot * 4.75,
      V(0.16, level, 0),
      { cx: 0.442, roll: roll * 0.41, cy: 0.506, aperture: 0.00283 },
    )
  }
  if (index === 3 || reverse) {
    return frame(
      1.233 + 0.145 * idle,
      -0.081 + arch * 0.57,
      3.917 * rscale,
      36.4 + speed * 4.34 + shot * 2.75,
      V(0.181, level, 0),
      { roll: -roll * 0.774, cy: 0.529, aperture: 0.00213 },
    )
  }
  if (index === 4) {
    return frame(
      -1.289 + 0.22 * sin(t * 0.3),
      5.84 + 0.57 * idle,
      6.45,
      42.52 + shot * 5,
      V(0.934, level, 0),
      { cy: high, bias: -0.331, aperture: 0.00102 },
    )
  }
  const start = smooth(0.452, 1.943, p.since)
  // Bias the chase head toward the overtaken wheel for one beat,
  // while keeping the road and the rider's contact patches in view.
  const overTime = clamp((p.clock - (p.passedAt ?? -10)) / 0.759)
  const atWheel = sin(PI * overTime) ** 2
  const glance = atWheel * (p.passSide || 0) * (portrait ? 0.017 : 0.067)
  const speedZoom = shot * 0.263 + pulse * 0.162 + 0.157 * atWheel
  const drift = sin(0.33 * t + 0.53) * (portrait ? 0.023 : 0.071)
  const distance = (3.986 + 0.374 * speed + speedZoom + 0.478 * arch) * clamp(0.741 / aspect, 1, 1.39)
  const clearance = (p.tailPressure ?? 0) * (1 - 0.78 * arch)
  const height =
    0.991 * clearance +
    1.213 +
    0.261 * speed -
    0.149 * shot -
    dive -
    0.549 * arch -
    0.154 * p.pump +
    0.041 * sin(t * 0.296)
  const motion = clamp(p.v * 0.27, 0, 1)
  const yaw = (portrait ? -1.506 : -1.397) + drift + p.heading * 0.284 - 0.27 * bend
  const reveal = arch * (portrait ? 0.287 : 0.803) * p.launchCam
  const look = frame(
    yaw + reveal + glance + 0.061 * clearance,
    height,
    distance - 0.119 * clearance,
    46.42 + speed * 4.77 + shot * 6.837 + airborne * 2.15 + 1.412 * atWheel,
    V(0.193 + 0.177 * speed, level + 0.044, clamp(0.264 * p.heading, -0.14, 0.14)),
    {
      roll: roll * (1 - 0.23 * arch) + 0.042 * reveal,
      cy: high - 0.017 * arch,
      cx: 0.471 - reveal * 0.057,
      bias: -0.387 + arch * 0.308,
      aperture: 0.00141 + 0.00052 * arch,
    },
  )
  // The race advances from the first displayed frame. One continuous dolly
  // shows the animal in profile before dropping in behind its rear wheel.
  if (start < 1) {
    const az = 0.109 - 0.386 * smooth(0, 1, p.since)
    const radius = portrait ? 3.997 / aspect : Math.max(4.281, 5.147 / aspect)
    look.azimuth = lerp(az, look.azimuth, start)
    look.range = lerp(radius, look.range, start)
    look.rise = lerp(0.213, look.rise, start)
    look.roll = lerp(0.017, look.roll, start) + 0.035 * sin(PI * start)
    look.fov = lerp(31.77, look.fov, start)
    look.cx = lerp(portrait ? 0.493 : 0.503, look.cx, start)
    look.cy = lerp(0.469, look.cy, start)
    look.target.x *= start
    look.bias *= start
    look.aperture = lerp(0.00237, look.aperture, start)
  }
  look.rise += motion * (0.0063 * sin(t * 2.159) + rocking * 0.583 + p.impulse * 0.036)
  look.fov += p.impulse * 0.974
  look.target.y += 0.008 * motion * sin(t * 3.384)
  return look
}

function crossLine(f, p, aspect) {
  const time = clamp(p.arrival / finishDuration)
  const u = smooth(0.0, 0.903, time)
  const reveal = sin(PI * time)
  const orbit = p.finishSide < 0 ? PI - 0.811 : 0.811
  const finishAz = f.azimuth + wrap(orbit - f.azimuth + PI, TAU) - PI
  const narrow = aspect < 1
  f.azimuth = lerp(f.azimuth, finishAz, u)
  f.range = lerp(f.range, 4.916 * Math.max(1, 0.966 / aspect) + 0.898 * reveal, u)
  f.rise = lerp(f.rise, 0.183 + 0.487 * reveal, u)
  f.fov = lerp(f.fov, 36.68 + 5.615 * reveal, u)
  f.cy = lerp(f.cy, 0.509, u)
  f.cx = lerp(f.cx, narrow ? 0.5 : 0.545, u)
  f.bias = lerp(f.bias, -0.218, u)
  f.roll = lerp(f.roll, 0.013, u) - 0.043 * reveal
  f.aperture = lerp(f.aperture, 0.00289, u)
  f.target.lerp(V(0.111, 0.974 + p.lift, 0), u)
}
export function chase() {
  const camera = new T.PerspectiveCamera(45, 1.6, 0.034, 2680)
  let index = 0,
    orbit = null,
    last = null,
    reverse = false
  function preset(i) {
    index = wrap(i, presets.length)
    orbit = null
    reverse = false
    return presets[index]
  }
  function manual() {
    if (orbit) return orbit
    const f = last || frame(-1.2, 0.414, 3.33, 43, V(0, 0.9, 0))
    orbit = {
      az: f.azimuth,
      r: Math.hypot(f.rise, f.range),
      angle: Math.atan2(f.rise, f.range),
      target: f.target.clone(),
      fov: f.fov,
    }
    return orbit
  }
  function drag(dx, dy, pan = false) {
    const f = manual()
    if (pan) {
      const width = f.r * Math.tan(f.fov * rad * 0.5) * 2
      f.target.x = clamp(f.target.x - dx * width * cos(f.az), -1.711, 2.07)
      f.target.z = clamp(f.target.z + dx * width * sin(f.az), -1.67, 1.67)
      f.target.y = clamp(f.target.y + dy * width, 0.11, 2.621)
    } else {
      f.az = wrap(f.az - dx * 4.31 + PI, TAU) - PI
      f.angle = clamp(f.angle + dy * 2.728, -0.418, 1.39)
    }
  }
  function zoom(factor) {
    const f = manual()
    f.r = clamp(f.r * clamp(factor, 0.513, 1.961), 0.463, 21.72)
  }
  function pose(p, road, w, h, options = {}) {
    const aspect = w / h
    const f = options.shot ?? live(p, index, aspect, reverse)
    if (orbit && !options.shot) {
      f.azimuth = orbit.az
      f.range = orbit.r * cos(orbit.angle)
      f.rise = orbit.r * sin(orbit.angle)
      f.fov = orbit.fov
      f.target.copy(orbit.target)
      f.target.y += p.lift
      f.cx = 0.5
      f.cy = 0.5
      f.roll = 0
      f.bias = 0
    }
    if (p.arrival > 0 && !options.shot && !orbit) crossLine(f, p, aspect)
    last = { ...f, target: f.target.clone() }
    last.target.y -= p.lift
    const { target, azimuth, range, rise, cx, cy, roll, fov, bias } = f
    const offset = V(sin(azimuth) * range, rise, cos(azimuth) * range)
    const angle = lerp(road.yaw, bearing(p.d + 11), 0.43)
    const at = target.clone().applyAxisAngle(axisY, -angle)
    camera.position.copy(offset.applyAxisAngle(axisY, -angle)).add(at)
    const z = target.z + cos(azimuth) * range + p.lane
    const minY = 0.264 + smooth(5.07, 7.3, Math.abs(z)) * 0.917 + smooth(7.4, 19.71, z) * 9.41
    camera.position.y = Math.max(minY, camera.position.y)
    camera.near = clamp(range * 0.0168, 0.007, 0.233)
    camera.up.set(0, 1, 0)
    camera.fov = fov
    camera.zoom = 1
    camera.setViewOffset(w, h, (0.5 - cx) * w, (0.5 - cy) * h, w, h)
    camera.lookAt(at)
    camera.rotateZ(roll)
    camera.updateMatrixWorld(true)
    return {
      camera,
      focus: Math.max(0.07, camera.position.distanceTo(at) + bias),
      aperture: f.aperture,
      shot: f,
    }
  }
  return {
    camera,
    pose,
    drag,
    zoom,
    preset,
    back(value) {
      reverse = value
    },
    next() {
      return preset(index + 1)
    },
    home() {
      orbit = null
      return presets[index]
    },
    reset() {
      return preset(0)
    },
    get name() {
      return orbit ? '自由镜头' : presets[index]
    },
    get orbiting() {
      return !!orbit
    },
    get current() {
      return index
    },
  }
}
