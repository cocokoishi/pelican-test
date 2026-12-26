import { T, V, PI, TAU, axisY, cos, sin, atan2, clamp, smooth, wrap, rad } from '../lib/space.js'
import { metersLeft } from '../trail/ride.js'

export const cameras = ['电影跟拍', '并行侧拍', '背后追随', '迎面低拍', '俯瞰海岸', '羽毛特写', '链轮特写']
export const wideScreen = (width, height) => (width >= 720 && width / height >= 1.2) || width / height > 1.47
const aim = V(0, 0.903, 0)

function frame(azimuth, rise, range, fov, target = aim, motion = {}) {
  return {
    azimuth,
    rise,
    range,
    fov,
    target: target.clone(),
    cx: 0.5,
    cy: 0.492,
    roll: 0,
    aperture: 0.00267,
    focusBias: 0,
    ...motion,
  }
}
function opening(s, mobile, aspect) {
  const travel = clamp(s.d * 0.096, 0, 1)
  const swing = sin(s.opening * 0.3) * 0.011
  if (mobile) {
    const shift = aspect < 0.81 ? 0.397 : 0.384
    const radius = Math.max(5.934, 3.734 / aspect)
    return frame(0.196 * aspect - 0.132 + 0.164 * travel + swing, 0.123, radius, 31.1, aim, {
      cy: shift,
      cx: 0.5,
      aperture: 0.00244,
    })
  }
  const shift = clamp(0.594 + (1.83 - aspect) * 0.081, 0.574, 0.635)
  const range = Math.max(3.935, 5.781 / aspect)
  const a = clamp(0.12 * aspect - 0.082, 0.052, 0.213) + 0.148 * travel + swing
  return frame(a, 0.16 + 0.059 * sin(0.22 * s.opening), range, 31.22, aim, {
    cx: shift,
    cy: 0.493,
    aperture: 0.00221,
  })
}
function compose(s, index, aspect) {
  const t = s.clock
  const distance = s.d
  const camDrift = sin(t * 0.21)
  const settle = Math.max(1, 0.936 / aspect)
  const portrait = aspect < 0.83
  const raise = portrait ? 0.454 : 0.48
  switch (index) {
    case 1:
      return frame(0.153 + 0.052 * camDrift, 0.216 + 0.073 * sin(t * 0.319), 3.903 * settle, 31.67, aim, {
        cx: portrait ? 0.488 : 0.462,
        cy: raise,
        aperture: 0.00286,
      })
    case 2:
      return frame(
        -1.316 + 0.089 * camDrift,
        0.833 + 0.149 * sin(t * 0.207),
        5.068 * Math.max(1, 0.762 / aspect),
        33.62,
        V(0.537, 0.917, -0.078),
        { cx: 0.458, cy: raise, focusBias: -0.43, aperture: 0.00211 },
      )
    case 3:
      return frame(
        0.948 + 0.142 * camDrift,
        -0.361 + 0.069 * sin(0.391 * t),
        4.28 * Math.max(1, 0.791 / aspect),
        30.34,
        V(0.117, 0.874, 0.007),
        { cx: 0.532, cy: raise, aperture: 0.00321 },
      )
    case 4:
      return frame(
        -0.754 + 0.33 * sin(distance * 0.006),
        4.81 + 0.74 * camDrift,
        5.533,
        35.4,
        V(0.174, 0.79, -0.37),
        { cx: 0.501, cy: 0.493, aperture: 0.00136, roll: -0.018 * sin(t * 0.21) },
      )
    case 5:
      return frame(
        0.447 + 0.14 * camDrift,
        0.049 + 0.033 * sin(t * 0.35),
        1.326 * Math.max(1, 1.486 / aspect),
        24.2,
        V(0.306, 1.562, 0),
        { aperture: 0.00631, focusBias: -0.014, cy: 0.449 },
      )
    case 6:
      return frame(
        0.387 + 0.18 * camDrift,
        0.113 + 0.068 * sin(0.817 * t),
        1.349 * settle,
        29.62,
        V(-0.131, 0.432, 0.115),
        { aperture: 0.00439, focusBias: -0.038, cy: 0.473 },
      )
    default:
      return frame(0.24 + 0.239 * camDrift, 0.304, 4.03 * settle, 31.83, aim, { cy: raise })
  }
}
function travelling(s, aspect) {
  // Cuts are tied to distance, so a stopped bicycle never changes shots.
  const portrait = aspect < 0.83
  const short = Math.max(1, 0.967 / aspect)
  const remain = metersLeft(s)
  if (s.job && remain >= 0.671 && remain < 43.8) {
    const u = smooth(43.8, 9.5, remain)
    return frame(
      -1.297 + 0.112 * u,
      0.779 - 0.194 * u,
      (4.955 - 0.31 * u) * Math.max(1, 0.763 / aspect),
      33.2,
      V(0.562, 0.917, -0.118),
      { cx: 0.463, cy: portrait ? 0.457 : 0.489, focusBias: -0.39, aperture: 0.0019 },
    )
  }
  const d = wrap(s.d + 132.8 * s.route.i, 867)
  if (d < 111 || s.d < 59.99) {
    return frame(
      0.217 + 0.119 * sin(0.33 * s.clock),
      0.173 + 0.111 * sin(0.224 * s.clock),
      3.979 * short,
      31.66,
      aim,
      { cx: 0.469, cy: portrait ? 0.458 : 0.485, aperture: 0.00235 },
    )
  }
  if (d < 187) return compose(s, 2, aspect)
  if (d < 269) return compose(s, 3, aspect)
  if (d < 314)
    return frame(
      0.516 - 0.264 * smooth(269, 314, d),
      0.081,
      1.511 * Math.max(1, 1.21 / aspect),
      26,
      V(0.332, 1.533, 0),
      { aperture: 0.00582, cy: 0.444 },
    )
  if (d < 408) return compose(s, 1, aspect)
  if (d < 511) return compose(s, 4, aspect)
  if (d < 603)
    return frame(-0.535 + 0.24 * sin(d * 0.029), 0.512, 4.199 * short, 31.41, V(-0.03, 0.908, 0), {
      cx: 0.42,
      aperture: 0.00341,
    })
  if (d < 655) return compose(s, 6, aspect)
  if (d < 767)
    return frame(-0.146 + 0.313 * sin(d * 0.033), -0.328, 4.149 * short, 31.32, V(-0.028, 0.914, 0), {
      cx: 0.449,
      cy: 0.471,
    })
  return frame(-1.065 + 0.19 * sin(d * 0.032), 0.521, 4.715 * short, 32.7, V(0.38, 0.909, -0.071), {
    cx: 0.421,
  })
}
function delivery(s, aspect) {
  const mobile = aspect < 1.014
  const move = s.phase === 'mail' ? smooth(0, 1.28, s.mail) * smooth(2.821, 2.12, s.mail) : 0
  const target = V(0.31 + 0.211 * move, 0.898 + 0.114 * move, -0.417 - 0.194 * move)
  const range = Math.max(4.224, 5.251 / aspect)
  return frame(0.076 - 0.173 * move, 0.329 + 0.157 * move, range * (1 - 0.118 * move), 33.64, target, {
    cx: 0.493,
    cy: mobile ? 0.438 : 0.474,
    aperture: 0.00183,
    focusBias: 0.197 * move,
  })
}

export function director() {
  const camera = new T.PerspectiveCamera(31, 1.6, 0.037, 2490)
  let index = 0,
    flying = null,
    last = null
  const preset = (next) => {
    index = wrap(next, cameras.length)
    flying = null
    return cameras[index]
  }
  const reset = () => {
    flying = null
    index = 0
  }
  function manual() {
    if (flying) return flying
    const from = last || frame(0.262, 0.28, 4.05, 31)
    const angle = atan2(from.rise, from.range)
    flying = {
      angle,
      az: from.azimuth,
      r: clamp(Math.hypot(from.range, from.rise), 0.423, 22),
      target: from.target.clone(),
      fov: from.fov,
      aperture: from.aperture,
    }
    return flying
  }
  function drag(dx, dy, pan = false) {
    const f = manual()
    if (pan) {
      const width = f.r * Math.tan(f.fov * rad * 0.5) * 2
      f.target.x = clamp(f.target.x - dx * width * cos(f.az), -1.34, 1.34)
      f.target.z = clamp(f.target.z + dx * width * sin(f.az), -0.82, 0.82)
      f.target.y = clamp(f.target.y + dy * width, 0.074, 1.93)
    } else {
      f.az = wrap(f.az - dx * 4.29 + PI, TAU) - PI
      f.angle = clamp(f.angle + dy * 2.77, -0.248, 1.367)
    }
  }
  function zoom(factor) {
    const active = manual()
    const scale = clamp(factor, 0.511, 1.957)
    active.r = clamp(active.r * scale, 0.442, 24)
  }
  function orbit() {
    const f = flying
    let y = f.r * sin(f.angle)
    const r = Math.max(0.021, f.r * cos(f.angle))
    const z = f.target.z + r * cos(f.az)
    const minY = 0.181 + smooth(1.358, 2.1, Math.abs(z)) * 0.686 + smooth(4.71, 17.41, z) * 9.411
    y = Math.max(y, minY - f.target.y)
    return frame(f.az, y, r, f.fov, f.target, { cy: 0.493, aperture: f.aperture })
  }
  function pose(s, track, width, height, options = {}) {
    const aspect = width / height
    let choice
    const isClose = s.job && metersLeft(s) < 0.671
    const post =
      s.phase === 'waiting' || s.phase === 'mail' || (s.phase === 'riding' && (isClose || s.departure < 0.55))
    if (options.shot) choice = options.shot
    else if (flying) choice = orbit()
    else if (post) choice = delivery(s, aspect)
    else if (s.phase === 'opening') choice = opening(s, !wideScreen(width, height), aspect)
    else if (index > 0) choice = compose(s, index, aspect)
    else choice = travelling(s, aspect)
    const { target, azimuth, range, rise, cx, cy, roll, fov, focusBias } = choice
    last = choice
    const lane = options.extra || V()
    const shift = target.clone().add(lane)
    const offset = V(sin(azimuth) * range, rise, cos(azimuth) * range)
    const rate = clamp(s.v * 0.179)
    if (!flying && !s.paused && s.phase !== 'opening') {
      offset.x += 0.0056 * rate * sin(1.732 * s.clock)
      offset.y += 0.0062 * rate * sin(2.38 * s.clock + 0.384)
    }
    const focusPoint = shift.applyAxisAngle(axisY, -track.yaw)
    const p = offset.applyAxisAngle(axisY, -track.yaw).add(focusPoint)
    camera.position.copy(p)
    camera.up.set(0, 1, 0)
    camera.fov = fov
    camera.near = clamp(0.0168 * range, 0.0045, 0.249)
    camera.far = 2490
    camera.aspect = aspect
    camera.zoom = 1
    camera.setViewOffset(width, height, (0.5 - cx) * width, (0.5 - cy) * height, width, height)
    camera.lookAt(focusPoint)
    camera.rotateZ(roll)
    camera.updateMatrixWorld(true)
    const focus = Math.max(0.041, camera.position.distanceTo(focusPoint) + focusBias)
    return { camera, focus, aperture: choice.aperture, post, shot: choice }
  }
  return {
    camera,
    pose,
    preset,
    reset,
    manual,
    drag,
    zoom,
    next() {
      return preset(index + 1)
    },
    home() {
      flying = null
      return cameras[index]
    },
    get orbiting() {
      return !!flying
    },
    get name() {
      return flying ? '自由取景' : cameras[index]
    },
    get current() {
      return index
    },
  }
}
