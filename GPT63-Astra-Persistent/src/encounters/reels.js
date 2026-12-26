import { moment, SPEED, LEG } from '../routes.js'
import { blend, dock, ease, pilot, segment } from '../flight/course.js'
import { trackingCamera } from '../flight/camera.js'
import { fps, shots, frames, shoot } from './timeline.js'
import { stories } from './schedule.js'

// Travel and flight camera keys are shared by the live screening and the
// offline renderers. Time is continuous during interactive playback.
export const coastalCuts = [
  [5, 0, 0, [0.34, 0.087, 12.66, 2.31, 0], [0.634, 0.051, 11.48, 2.34, 0.18]],
  [2, 0, 5, [-0.108, 0.042, 6.75, 1.225, -0.32], [0.17, 0.081, 6.15, 1.34, 0.2]],
  [4, 0, 64, [0.371, 0.06, 13.2, 2.405, -0.517], [0.272, 0.139, 11.79, 2.38, -0.78]],
  [3, 4, 0, [-0.548, 0.29, 13.235, 2.141, 0], [-0.156, 0.106, 12.55, 2.236, 0.26]],
  [3, 7, 0, [0.305, 0.145, 13.48, 2.27, 0], [0.465, 0.091, 12.48, 2.12, 0.21]],
  [4, 11, 0, [0.213, 0.126, 12.58, 2.238, 0.13], [0.543, 0.107, 11.998, 2.251, 0]],
  [3, 12, 10, [0.518, 0.11, 8.18, 3.131, 0.337], [0.211, 0.05, 7.178, 3.34, 0.268]],
  [3, 15, 0, [0.12, 0.349, 14.22, 2.13, 0.34], [0.396, 0.084, 12.28, 2.243, 0.176]],
  [4, 20, 0, [0.527, 0.064, 12.24, 2.372, 0.151], [0.222, 0.043, 13.455, 2.56, 0.1]],
  [3, 22, 0, [-0.874, 0.142, 12.26, 2.243, 0], [-0.381, 0.029, 11.29, 2.245, 0.14]],
  [5, 23, 475, [0.774, 0.108, 12.523, 2.124, 0], [0.293, 0.078, 13.776, 2.32, 0.02]],
]
export const aerialCuts = [
  [0, 0, 0, 'launch'],
  [162, 0, 5.4, 'track'],
  [321, 16, 6.18, 'garden'],
  [420, 0, 47.13, 'friend'],
  [528, 20, 13.329, 'track'],
  [645, 23, -3.04, 'home'],
]
export const airFrames = 840
const roadStarts = []
let coastDuration = 0
for (const [seconds] of coastalCuts) {
  roadStarts.push(coastDuration)
  coastDuration += seconds
}
export const coastFrames = coastDuration * fps
const coastTitles = [
  '晴湾早安',
  '链条与脚蹼',
  '纸飞机来信',
  '蓝顶小镇',
  '风车迎面',
  '落日列车',
  '枫叶特写',
  '云上花开',
  '极光之下',
  '灯火万家',
  '灯塔在等你',
]
const airTitles = ['离开栈桥', '第一道邮环', '云上茶室', '空中伙伴', '穿越极光', '归航着陆']
const titles = {
  coast: coastTitles,
  air: airTitles,
  trailer: [...stories.map((s) => s.name), '最后一封信'],
}
export const films = [
  { id: 'coast', title: '骑行', seconds: coastDuration, starts: roadStarts },
  { id: 'air', title: '飞邮', seconds: airFrames / fps, starts: aerialCuts.map((c) => c[0] / fps) },
  { id: 'trailer', title: '奇遇', seconds: frames / fps, starts: shots.map((c) => c.offset / fps) },
]

// Publish one continuous seek bar. Audio remains in independent streams so
// that watching a single reel never requires decoding the other two.
export function screening(selection = 'trailer') {
  const clips = [],
    chapters = []
  let duration = 0
  for (const film of films) {
    if (selection !== 'reels' && selection !== film.id) continue
    const clip = { ...film, start: duration, number: clips.length }
    clips.push(clip)
    film.starts.forEach((at, index) =>
      chapters.push({
        at: duration + at,
        index,
        clip,
        label: titles[clip.id][index],
        number: chapters.length + 1,
      }),
    )
    duration += film.seconds
  }
  if (!clips.length) throw Error('Unknown film')
  const clamp = (t) => Math.max(0, Math.min(t, duration))
  const chapter = (t) => chapters.findLast((c) => c.at <= clamp(t) + 1e-9)
  const shift = (t, dir) =>
    chapters[Math.min(chapters.length - 1, Math.max(0, chapter(t).number - 1 + dir))].at
  return { clips, chapters, duration, clamp, chapter, shift }
}
export function roadTake(frame) {
  const f = Math.max(0, Math.min(frame, coastFrames - 1))
  const index = roadStarts.findLastIndex((t) => t * fps <= f)
  const [duration, route, begin, a, b] = coastalCuts[index]
  const at = f - roadStarts[index] * fps
  const k = Math.min(1, at / (duration * fps - 1))
  const t = k * k * (3 - 2 * k)
  const key = a.map((v, j) => v + (b[j] - v) * t)
  const local = begin + at / fps
  const d = route * LEG + local * SPEED
  const nod = route === 0 && local > 65 && local < 65.65 ? Math.sin(((local - 65) * Math.PI) / 0.65) : 0
  return { state: { ...moment(d), d }, key, nod, index }
}
export function normalLens(camera) {
  if (camera.fov === 30) return
  camera.fov = 30
  camera.updateProjectionMatrix()
}
export function filmRoad({ renderer, camera, scene, pose, landscape }, frame, outfit = 0) {
  const { state, key, nod, index } = roadTake(frame)
  const [a, p, r, h, x] = key
  const dist = r * Math.max(1, 0.984 / camera.aspect)
  const d = state.d,
    t = d / SPEED
  normalLens(camera)
  camera.position.set(
    x + Math.sin(a) * Math.cos(p) * dist,
    h + Math.sin(p) * dist,
    Math.cos(a) * Math.cos(p) * dist,
  )
  camera.lookAt(x, h, 0)
  pose(state, t, -d * 0.625 - 0.9, outfit, nod)
  landscape(state, t, 0)
  renderer.render(scene, camera)
  return index
}

export function flightTake(frame) {
  const f = Math.max(0, Math.min(frame, airFrames - 1))
  const index = aerialCuts.findLastIndex((c) => c[0] <= f)
  const [start, route, begin, id] = aerialCuts[index]
  const duration = (aerialCuts[index + 1]?.[0] ?? airFrames) - start
  return { route, begin, id, index, duration, frame: f - start }
}

export function filmFlight({ renderer, scene, camera, pose, landscape }) {
  let sim,
    prior = -1
  return (number, outfit = 0) => {
    const { route, begin, id, index, duration, frame } = flightTake(number)
    const cut = prior !== index
    if (cut) {
      sim = pilot(route, true)
      prior = index
    }
    const t = (begin < 0 ? sim.state.path.land + begin : begin) + frame / fps
    const k = ease(0, duration - 1, frame)
    if (cut || t < sim.state.t || t - sim.state.t > 0.1) {
      if (!cut) sim = pilot(route, true)
      landscape(segment(sim.state.path, 0), 0, 0)
    }
    let state
    function world(at) {
      const f = sim.advance(Math.max(0, at - sim.state.t))
      const s = segment(f.path, at)
      s.altitude = f.y
      s.lateral = f.z
      s.run = f
      pose(s, at, -s.d * 0.625 - 0.9, outfit, 0, f)
      if (at !== t) landscape(s, at, 0)
      state = s
      return f
    }
    // Reconstruct the preceding 0.56 seconds of wing-tip vortices on seek.
    if (t - sim.state.t > 0.11)
      for (let j = 17; j > 0; j--) if (t - j / fps > sim.state.t) world(t - j / fps)
    const f = world(t)
    function aim(yaw, pitch, r, fov, high = 0, forward = 0, z = 0) {
      const dist = r * Math.max(1, 1.006 / camera.aspect)
      camera.fov = fov
      camera.updateProjectionMatrix()
      camera.position.set(
        Math.sin(yaw) * Math.cos(pitch) * dist,
        dock + f.y + dist * Math.sin(pitch),
        f.z + Math.cos(yaw) * Math.cos(pitch) * dist,
      )
      camera.lookAt(forward, dock + f.y + high, f.z + z)
      camera.rotateZ(-f.roll * 0.08)
    }
    if (id === 'launch') {
      const w = ease(1.13, 5.4, t)
      aim(
        blend(0.571, -0.841, w),
        blend(0.055, 0.172, k),
        blend(10.99, 14.01, k),
        blend(32, 41.8, k),
        0.28,
        0.113,
      )
    } else if (id === 'garden') {
      aim(blend(1.059, 0.682, k), blend(0.203, 0.064, k), blend(10.64, 12.68, k), 36, 0.4, 0.31)
    } else if (id === 'friend') {
      aim(blend(-1.41, -1.73, k), 0.242, 13.771, 43, 0.6, 1.2, 1.268)
    } else if (id === 'home') {
      aim(
        blend(-0.394, 0.635, k),
        blend(0.23, 0.063, k),
        blend(15.23, 11.74, k),
        blend(38, 31, k),
        0.104,
        0.071,
      )
    } else trackingCamera(camera, f, 0)
    camera.updateMatrixWorld()
    landscape(state, t, 0)
    renderer.render(scene, camera)
    return index
  }
}

export function projection(stage) {
  let flight = null
  return (id, seconds, outfit = 0) => {
    // Subtracting a film's offset can move an exact cut a fraction of a
    // floating-point step into the previous shot. Preserve all subframes.
    const raw = seconds * fps
    const f = Math.abs(raw - Math.round(raw)) < 1e-7 ? Math.round(raw) : raw
    if (id === 'air') {
      flight ??= filmFlight(stage)
      return flight(f, outfit)
    }
    flight = null
    normalLens(stage.camera)
    if (id === 'coast') return filmRoad(stage, f, outfit)
    return shoot(stage, f, outfit)
  }
}
