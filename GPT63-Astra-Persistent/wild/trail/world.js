import { T, V, clamp, smooth, sin } from '../lib/space.js'
import { warmTextures, assetList, decode } from '../lib/stock.js'
import { warmScan } from '../lib/scan.js'
import { daylight, daylightSpec } from '../lib/daylight.js'
import { lens, rendererFor } from '../lib/lens.js'
import { roadPose, curvature } from '../coast/track.js'
import { ocean } from '../coast/ocean.js'
import { pavingRing, roadSurface } from '../coast/asphalt.js'
import { roadMirror, reflected } from '../coast/reflection.js'
import { coastline } from '../coast/terrain.js'
import { cliffs } from '../coast/geology.js'
import { flora } from '../coast/botany.js'
import { lighthouse, firstPromontory } from '../coast/beacon.js'
import { roadsidePost, clearLetterBox } from '../coast/postbox.js'
import { courier } from './rider.js'
import { locationAt, routes } from './atlas.js'
import { director } from '../film/camera.js'
import { nearPost, sealTime } from './ride.js'

const yieldPaint = () => new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 0)))
async function resources(progress, sky) {
  const images = assetList().filter((p) => !p.includes('sky/') && /\.(jpg|webp|png)$/.test(p))
  const meshes = assetList().filter((p) => p.endsWith('.bin'))
  const total = images.length + meshes.length + 1
  let count = 0
  const loaded = () => progress(0.062 + (0.46 * ++count) / total, '装入海岸与车身材质')
  await Promise.all([
    warmTextures(images, loaded),
    decode(daylightSpec(sky).file).then(loaded),
    ...meshes.map((key) => warmScan(key).then(loaded)),
  ])
}

export async function world(canvas, state, progress = () => {}, fault = console.error) {
  const gl = rendererFor(canvas)
  if (!gl) throw Error('这台浏览器没有提供 WebGL 2 和浮点颜色缓冲。请在启用硬件加速的浏览器里打开。')
  gl.debug.onShaderError = (context, program, vs, fs) => {
    const log =
      context.getProgramInfoLog(program) +
      '\n' +
      context.getShaderInfoLog(vs) +
      '\n' +
      context.getShaderInfoLog(fs)
    fault(Error('显卡着色器编译失败。' + log))
  }
  const film = lens(gl)
  const rig = director()
  const scene = new T.Scene()
  const sun = daylight(gl, scene)
  const active = locationAt(state.d)
  let requested = active.sky
  progress(0.059, '准备 WebGL 2')
  await yieldPaint()
  await resources(progress, requested)
  progress(0.553, '预计算天空反射')
  await yieldPaint()
  await sun.set(requested)
  progress(0.612, '组装七十二号邮车')
  await yieldPaint()
  const hero = courier(scene)
  reflected(hero.root)
  const pillar = roadsidePost(scene, hero)
  progress(0.718, '整理鹈鹕的飞羽')
  await yieldPaint()
  const mirror = roadMirror(gl, scene)
  const water = ocean(scene, sun)
  const road = roadSurface(mirror)
  const surface = pavingRing(scene, road.coating)
  const land = coastline(scene)
  const banks = cliffs(scene)
  const plants = flora(scene)
  const islands = [firstPromontory()]
  const tower = lighthouse(scene, islands[0])
  let lastRegion = null
  const metrics = { w: 0, h: 0, scale: 1 }
  let preflight = -1
  function fit(width, height, scale = 1) {
    const max = Math.min(
      gl.capabilities.maxTextureSize,
      gl.getContext().getParameter(gl.getContext().MAX_RENDERBUFFER_SIZE),
    )
    const ratio = Math.min(scale, max / width, max / height)
    const w = Math.max(1, Math.round(width * ratio)),
      h = Math.max(1, Math.round(height * ratio))
    if (w !== metrics.w || h !== metrics.h) {
      metrics.w = w
      metrics.h = h
      metrics.scale = ratio
      gl.setSize(w, h, false)
    }
  }
  function careForLight(conditions, d) {
    if (requested !== conditions.sky) {
      requested = conditions.sky
      sun.set(requested).catch(fault)
    }
    const next = routes[conditions.route.i + 1]
    if (next && conditions.route.end - d < 71 && preflight !== next.i && next.sky !== requested) {
      preflight = next.i
      decode(daylightSpec(next.sky).file).catch(fault)
    }
  }
  function arrange(s, options = {}) {
    const { w, h, scale } = metrics
    const config = locationAt(s.d)
    careForLight(config, s.d)
    const t = s.clock
    const lift = options.lift || 0
    const lean = s.lean + clamp(curvature(s.d) * s.v * s.v * 0.082, -0.096, 0.096)
    const bank = roadPose(s.d, s.lane, lean)
    const shift = V(0, lift, 0)
    const choice = rig.pose(s, bank, w / scale, h / scale, { ...options, extra: shift })
    const camera = choice.camera
    const steering = s.steer - curvature(s.d) * 1.128 + 0.0095 * sin(t * 1.873)
    hero.root.position.copy(shift)
    hero.root.position.y += bank.correction
    hero.root.quaternion.copy(bank.rotation)
    const during = s.phase === 'mail'
    const step = during ? s.mail / sealTime : 0
    const squeeze = smooth(0.96, 1.12, step) * smooth(1.44, 1.097, step)
    const approach = nearPost(s)
    const gaze =
      s.phase === 'opening'
        ? -0.102 + 0.037 * sin(t * 0.674)
        : 0.013 + 0.363 * approach + 0.054 * sin(t * 0.838) + 0.023 * sin(t * 1.579)
    const effort = s.effort
    const opening = s.phase === 'opening'
    const resting = smooth(0.03, 0.336, s.v)
    const pulse = smooth(0.017, 0.521, step) * smooth(1.39, 0.913, step)
    hero.animate(t, s.d, {
      speed: s.v,
      steering,
      braking: s.braking,
      bellTime: t - s.bell,
      dispatch: during,
      lamps: Math.max(config.dark, 0.033),
      look: gaze - 0.473 * pulse,
      nod: 0.861 * squeeze + 0.259 * pulse,
      flight: options.flight || 0,
      bank: bank.roll,
      attitude: options.attitude || 0,
      effort: opening ? effort : effort * resting,
    })
    surface.place(s.d, bank.origin)
    road.set(bank, t, { ...config, lift })
    land.place(s.d, bank, config)
    const reefs = banks.place(s.d, bank, config, camera, h, islands)
    plants.place(s.d, bank, config, camera, h, t, clearLetterBox)
    tower.update(t, camera, bank, config.dark)
    water.move(t, bank, config, reefs, tower.echo)
    const point = pillar.update(s, bank)
    sun.center(0, 0.896 + lift, 0)
    sun.advance(t)
    const target = point ? point.clone().project(camera) : null
    const spec = sun.current
    const focus = options.focus || choice.focus
    const aperture = options.aperture ?? choice.aperture
    const look = {
      focus,
      aperture,
      gain: spec.exposure * (options.exposure ?? 1),
      contrast: 1.033,
      grain: 0.0098,
    }
    lastRegion = { camera, bank, look, config, point: target, mirror: config.wet > 0.063, choice }
    return lastRegion
  }
  function expose() {
    const { camera, bank, look, mirror: wet } = lastRegion
    mirror.capture(camera, bank.up, wet)
    film.expose(scene, camera, look)
  }
  function draw(s, options) {
    const shot = arrange(s, options)
    expose()
    return shot
  }
  function touchesPost(x, y) {
    if (!lastRegion?.point || !pillar.root.visible) return false
    const picker = new T.Raycaster()
    picker.setFromCamera({ x, y }, lastRegion.camera)
    const cast = picker.ray.applyMatrix4(pillar.pillar.matrixWorld.clone().invert())
    const column = new T.Box3(V(-0.328, -0.07, -0.286), V(0.341, 1.331, 0.285))
    const board = new T.Box3(V(-0.414, 1.331, -0.21), V(0.414, 1.714, -0.126))
    return cast.intersectsBox(column) || cast.intersectsBox(board)
  }
  function capture(s, { width = 3840, height = 2160, ...options } = {}) {
    const { w, h, scale } = metrics
    const k = Math.max(width / w, height / h)
    let png
    try {
      fit(width / k, height / k, k)
      draw(s, options)
      png = canvas.toDataURL('image/png')
      if (!png || png === 'data:,') throw Error('无法导出照片')
    } finally {
      fit(w / scale, h / scale, scale)
      draw(s, options)
    }
    return png
  }
  progress(0.842, '校准镜头与路面')
  fit(
    Math.max(1, canvas.clientWidth || window.innerWidth),
    Math.max(1, canvas.clientHeight || window.innerHeight),
    Math.min(window.devicePixelRatio || 1, 2),
  )
  await yieldPaint()
  arrange(state)
  progress(0.947, '准备出发')
  await yieldPaint()
  expose()
  progress(1, '邮车就绪')
  return {
    gl,
    scene,
    hero,
    rig,
    pillar,
    film,
    metrics,
    fit,
    draw,
    touchesPost,
    capture,
    sun,
    arrange,
    expose,
    get shot() {
      return lastRegion
    },
  }
}
