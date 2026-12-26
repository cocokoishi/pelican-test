import { blend, ease, dock } from './course.js'

export const perspectives = ['跟随', '侧翼', '高空', '巡航']
export function trackingCamera(camera, f, view = 0) {
  const t = f.t,
    c = f.path
  const ramp = ease(0, 3.22, t) * (1 - ease(c.land - 1.83, c.land + 2.91, t))
  const glide = ease(3.3, 6.18, t) * (1 - ease(c.land - 0.94, c.land + 1, t))
  let yaw = -Math.PI / 2,
    pitch = 0.377,
    radius = 13.08,
    fov = 50,
    focus = 0.865
  if (view === 1) {
    yaw = 0.382 + 0.165 * Math.cos(0.28 * t)
    pitch = 0.131
    radius = 14.24
    fov = 35.5
    focus = 0.18
  } else if (view === 2) {
    yaw = -1.171
    pitch = 0.68
    radius = 16.66
    fov = 51
    focus = 1.37
  } else if (view === 3) {
    yaw = -0.56 + 1.11 * Math.sin(0.211 * t + 0.537)
    pitch = 0.251 + 0.173 * Math.sin(0.262 * t)
    radius = 14.6 + 1.65 * Math.sin(0.441 * t)
    fov = 39.65 - 3.36 * Math.cos(t * 0.25)
    focus = 0.6
  }
  const landscape = camera.aspect > 1
  yaw = blend(t > 10 ? 0.494 : 0.292, yaw, ramp)
  pitch = blend(0.101, pitch, ramp)
  radius = blend(12.17, radius, ramp)
  fov = blend(31, fov, ramp)
  focus = blend(0.05, focus, ramp)
  if (!landscape) {
    radius *= Math.max(1, (0.86 + 0.08 * glide) / Math.max(0.36, camera.aspect))
    pitch = blend(pitch, 0.139, 0.48 * glide)
  }
  const height = dock + f.y
  camera.fov = fov
  camera.updateProjectionMatrix()
  camera.position.set(
    radius * Math.sin(yaw) * Math.cos(pitch),
    height + Math.sin(pitch) * radius,
    f.z + radius * Math.cos(yaw) * Math.cos(pitch),
  )
  camera.lookAt(view === 0 ? 4 * ramp : 0, height + focus, f.z)
  camera.rotateZ(-0.084 * f.roll)
}
