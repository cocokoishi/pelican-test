import { T } from './shape.js'
const views = [
  ['追风侧拍', 0.375, 0.08, 1, 2.11],
  ['迎面跟拍', 1.05, 0.058, 1.02, 2.16],
  ['后方追车', -1.19, 0.226, 1.15, 2.14],
  ['高空航拍', 0.615, 0.69, 1.36, 1.76],
  ['骑手特写', 0.43, 0.047, 0.665, 3.08],
  ['电影运镜', 0.375, 0.08, 1, 2.11],
]
export function rig(camera, canvas) {
  let index = 0,
    yaw,
    pitch,
    zoom,
    aim,
    y,
    p,
    z,
    h,
    cinema = false,
    manual = false
  const pointers = new Map()
  function view(i) {
    index = i
    manual = false
    ;[, yaw, pitch, zoom, aim] = views[index]
    cinema = index === views.length - 1
    return views[index][0]
  }
  view(0)
  y = yaw
  p = pitch
  z = zoom
  h = aim
  canvas.onpointerdown = (e) => {
    pointers.set(e.pointerId, [e.clientX, e.clientY])
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onlostpointercapture =
    canvas.onpointercancel =
    canvas.onpointerup =
      (e) => pointers.delete(e.pointerId)
  const clamp = T.MathUtils.clamp
  const span = () => {
    const [a, b] = pointers.values()
    return Math.hypot(a[0] - b[0], a[1] - b[1])
  }
  canvas.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) return
    cinema = false
    manual = true
    if (pointers.size === 2) {
      const old = span()
      pointers.set(e.pointerId, [e.clientX, e.clientY])
      zoom = clamp((zoom * old) / Math.max(1, span()), 0.5, 1.75)
    } else {
      const [a, b] = pointers.get(e.pointerId)
      yaw -= (e.clientX - a) * 0.007
      pitch = clamp(pitch + (e.clientY - b) * 0.005, -0.045, 1.24)
      pointers.set(e.pointerId, [e.clientX, e.clientY])
    }
  }
  canvas.onwheel = (e) => {
    cinema = false
    manual = true
    e.preventDefault()
    zoom = clamp(zoom * Math.exp(e.deltaY * 0.001), 0.5, 1.75)
  }
  canvas.ondblclick = () => view(0)
  function update(dt, t, mail = 0, encounter = null) {
    if (cinema) {
      yaw = 0.14 + 0.98 * Math.sin(0.155 * t)
      pitch = 0.15 + 0.114 * Math.cos(0.226 * t)
      zoom = 1.04 + 0.12 * Math.sin(0.212 * t)
      aim = 2.17 + 0.12 * Math.cos(0.15 * t)
    }
    const f = 1 - Math.exp(-dt * 6)
    y += Math.atan2(Math.sin(yaw - y), Math.cos(yaw - y)) * f
    p += (pitch - p) * f
    z += (zoom - z) * f
    h += (aim - h) * f
    const k = !manual && (cinema || index === 0) && encounter ? encounter.focus : 0
    const shot = encounter?.t || 0
    const wide = camera.aspect > 1.06
    const shotYaw = 0.252 + 0.078 * Math.sin(shot * 0.329)
    const angle = y + k * Math.atan2(Math.sin(shotYaw - y), Math.cos(shotYaw - y))
    const slope = p + k * (0.187 + 0.047 * Math.cos(shot * 0.415) - p)
    const dist =
      11.93 *
      (z + k * ((wide ? 1.306 : 1.752) + 0.071 * Math.cos(shot * 0.33) - z)) *
      Math.max(1, 0.917 / camera.aspect) *
      (1 + mail * (0.153 + 0.331 * Math.max(0, 1.39 - camera.aspect)))
    const target =
      h + (0.37 + 0.12 * Math.sin(0.23 * shot)) * k + 0.47 * mail + (innerHeight < 515 ? 0.135 : 0)
    camera.position.set(
      Math.sin(angle) * Math.cos(slope) * dist,
      Math.max(0.4, target + Math.sin(slope) * dist),
      Math.cos(angle) * Math.cos(slope) * dist,
    )
    const shift = mail * Math.max(0, 0.98 - camera.aspect) * 1.491
    camera.lookAt(shift - k * (wide ? 1.731 : 1.941), target, 0)
  }
  return { update, reset: () => view(0), next: () => view((index + 1) % views.length) }
}
