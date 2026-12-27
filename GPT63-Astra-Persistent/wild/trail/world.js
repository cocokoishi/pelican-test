import { rasterSize } from '../film/resolution.js'
import { T, V, clamp, smooth } from '../lib/space.js'
import { warmTextures, assetList, decode } from '../lib/stock.js'
import { warmScan } from '../lib/scan.js'
import { landshade } from '../lib/landshade.js'
import { daylight, daylightSpec } from '../lib/daylight.js'
import { lens, rendererFor } from '../lib/lens.js'
import { backgroundSurvey, asphaltReach, landReach } from '../coast/survey.js'
import { shadowVolume } from '../coast/shadow-volume.js'
import { roadPose } from '../coast/track.js'
import { ocean } from '../coast/ocean.js'
import { pavingRing, roadSurface } from '../coast/asphalt.js'
import { roadMirror } from '../coast/reflection.js'
import { coastline } from '../coast/terrain.js'
import { cliffs } from '../coast/geology.js'
import { flora } from '../coast/botany.js'
import { lighthouse } from '../coast/beacon.js'
import { lightSites, nearestLight } from '../venues/survey.js'
import { entrants } from '../race/entrants.js'
import { markers } from '../race/markers.js'
import { locationAt, routes } from '../race/course.js'
import { chase } from '../film/chase.js'
import { barriers } from '../coast/barriers.js'
import { highlands } from '../venues/highlands.js'
import { forest } from '../venues/forest.js'
import { expressLine } from '../venues/train.js'
import { overpass } from '../venues/viaduct.js'
import { mills } from '../venues/mills.js'
import { balloons } from '../venues/balloons.js'
import { harvest } from '../venues/harvest.js'
import { canyon, throat } from '../venues/sandstone.js'
import { chaparral } from '../venues/chaparral.js'
import { scrub } from '../venues/scrub.js'
import { campsite } from '../venues/campsite.js'
import { cascades } from '../venues/falls.js'
import { easternRidge } from '../venues/eastern.js'
import { observatories } from '../venues/observatory.js'
import { teaGardens } from '../venues/tea.js'
import { lanterns } from '../venues/lanterns.js'
import { glaciers } from '../venues/glaciers.js'
import { harbour } from '../venues/harbour.js'
import { regatta } from '../venues/regatta.js'
import { gulls } from '../venues/gulls.js'
import { breach } from '../venues/humpback.js'
import { porpoising } from '../venues/pod.js'
import { finishParty } from '../effects/foil.js'
import { velocityEffects } from '../effects/velocity.js'
import { weather, setWeather } from '../effects/weather.js'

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

export async function world(canvas, state, progress = () => {}, fault = console.error, initialPercent = 100) {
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
  const rig = chase()
  const scene = new T.Scene()
  const sun = daylight(gl, scene)
  const active = locationAt(state.d)
  let requested = active.sky
  progress(0.059, '准备 WebGL 2')
  await yieldPaint()
  const survey = backgroundSurvey(state.d)
  if (survey) {
    window.addEventListener('pagehide', (event) => {
      if (!event.persisted) survey.close()
    })
    canvas.addEventListener('webglcontextlost', survey.close, { once: true })
  }
  await resources(progress, requested)
  progress(0.553, '预计算天空反射')
  await yieldPaint()
  await sun.set(requested)
  progress(0.612, '组装 072 号赛车')
  await yieldPaint()
  const team = entrants(scene)
  const signals = markers(scene)
  const finish = finishParty(scene)
  const motion = velocityEffects(scene, team)
  const drifting = weather(scene)
  progress(0.718, '整理鹈鹕的飞羽')
  await yieldPaint()
  const mirror = roadMirror(gl, scene)
  const shade = landshade(gl, scene)
  const water = ocean(scene, sun)
  const birds = gulls(scene)
  const oceanLife = breach(scene)
  const dolphins = porpoising(scene, water)
  const flotilla = regatta(scene, water)
  const iceShelf = glaciers(scene, water)
  const port = harbour(scene, water)
  const crossing = overpass(scene)
  const locomotive = expressLine(scene)
  const road = roadSurface(mirror)
  const surface = pavingRing(scene, road.coating, asphaltReach, survey)
  const ridges = highlands(scene)
  const rails = barriers(scene)
  const land = coastline(scene, landReach, survey)
  const banks = cliffs(scene)
  const plants = flora(scene)
  const woods = forest(scene)
  const fields = harvest(scene)
  const gorge = canyon(scene)
  const succulents = scrub(scene)
  const broom = chaparral(scene)
  const tents = campsite(scene)
  const torrents = cascades(scene)
  const summits = easternRidge(scene)
  const scopes = observatories(scene)
  const tea = teaGardens(scene)
  const festoon = lanterns(scene, shade.lamps)
  const wind = mills(scene)
  const skyRides = balloons(scene)
  const lights = new Map(lightSites.map((site) => [site, [site]]))
  const openSea = []
  const tower = lighthouse(scene, lightSites[0])
  const shadowBanks = [woods.bank, banks.bank, rails.metalwork, port.bank, crossing.bank]
  const shadowSets = [land.root, signals.host, tower.root]
  let lastRegion = null
  // The window and projection stay at the original drawing buffer size.
  // Only the inner views change, never the detail thresholds, silhouette
  // meshes, shadow maps or screen-space sizes used by effects.
  const metrics = { w: 0, h: 0, scale: 1, percent: initialPercent, pixelWidth: 0, pixelHeight: 0 }
  const limit = Math.min(
    gl.capabilities.maxTextureSize,
    gl.getContext().getParameter(gl.getContext().MAX_RENDERBUFFER_SIZE),
  )
  function resolution(percent) {
    const { width, height } = rasterSize(metrics.w, metrics.h, percent)
    metrics.percent = percent
    metrics.pixelWidth = width
    metrics.pixelHeight = height
  }
  let preflight = -1
  function fit(width, height, scale = 1) {
    const ratio = Math.min(scale, limit / width, limit / height)
    const w = Math.max(1, Math.round(width * ratio)),
      h = Math.max(1, Math.round(height * ratio))
    metrics.scale = ratio
    if (w !== metrics.w || h !== metrics.h) {
      metrics.w = w
      metrics.h = h
      resolution(metrics.percent)
      gl.setSize(w, h, false)
    }
  }
  function careForLight(conditions, d) {
    if (requested !== conditions.sky) {
      preflight = -1
      requested = conditions.sky
      sun.set(requested).catch(fault)
    }
    const next = routes[conditions.route.i + 1]
    if (
      next &&
      conditions.route.end - d < 1319 &&
      preflight !== next.i &&
      next.sky !== requested &&
      sun.current.id === requested
    ) {
      preflight = next.i
      sun.prepare(next.sky).catch(fault)
    }
    sun.blend(requested, conditions.nextSky, conditions.change)
  }
  function arrange(s, options = {}) {
    const { w, h, scale } = metrics
    const config = setWeather(s.d, locationAt(s.d))
    careForLight(config, s.d)
    const t = s.clock
    const lift = s.lift
    const bank = roadPose(s.d, s.lane, 0)
    const choice = rig.pose(s, bank, w / scale, h / scale, options)
    const camera = choice.camera
    sun.center(0, 0.896 + lift, 0)
    shadowVolume(camera, sun.sun)
    team.pose(s, bank, camera, config)
    shade.lamps.begin(bank)
    signals.update(s, bank.origin, shade.lamps, config.dark)
    finish.update(s, bank)
    motion.update(s, bank, camera, config)
    surface.place(s.d, bank.origin)
    ridges.update(s, bank.origin, sun.current, config)
    rails.move(s.d, bank, camera, h)
    land.place(s.d, bank, config)
    survey?.advance(s.d)
    const lamp = nearestLight(s.d)
    const islands = Math.abs(lamp.at - s.d) < 834 ? lights.get(lamp) : openSea
    const reefs = banks.place(s.d, bank, config, camera, h, islands)
    plants.place(s.d, bank, config, camera, h, t)
    woods.place(s, bank, config, camera, h)
    for (const feature of [
      fields,
      wind,
      skyRides,
      gorge,
      succulents,
      broom,
      tents,
      torrents,
      summits,
      scopes,
      tea,
      festoon,
    ]) {
      const live = feature.update(s, bank, camera, h, sun.current)
      if (feature === torrents) config.cascade = live
      if (feature !== skyRides && feature.bank && !shadowBanks.includes(feature.bank))
        shadowBanks.push(feature.bank)
    }
    tower.update(t, camera, bank, config.dark, lamp)
    water.uniforms.upwelling.value.copy(oceanLife.update(s, bank, config.dark))
    config.dolphins = dolphins.update(s, bank, config)
    flotilla.update(s, bank, config, camera, h)
    iceShelf.update(s, bank, camera, h, config)
    port.update(s, bank, config, camera, h)
    birds.update(s, bank, camera)
    const bridge = crossing.update(s, bank, camera, h)
    config.rail = locomotive.update(s, bank, bridge, config.dark)
    config.underpass = Math.max(bridge.inside, throat(s.d))
    config.rain *= 1 - 0.931 * config.underpass
    drifting.update(s, bank, camera, config, sun.current, h)
    road.set(bank, t, { ...config, lift }, s.all)
    if (oceanLife.pool.visible) config.whale = { age: oceanLife.water.z, index: oceanLife.active.split }
    water.move(t, bank, config, reefs, tower.echo)
    sun.advance(t, config)
    shade.update(s, bank, sun.current, shadowBanks, shadowSets)
    const pressure = clamp(s.boost * 0.783 + s.flash * 0.33 + 0.314 * smooth(0.05, 0.741, s.burst))
    const exposure = s.since < 0.44 ? smooth(0, 0.44, s.since) : 1
    const shutter = (options.shutter ?? 1) * exposure * (0.00457 + 0.00343 * pressure)
    const velocity = bank.forward
      .clone()
      .multiplyScalar(s.v * shutter)
      .addScaledVector(bank.right, s.lateral * shutter * 0.7)
    const spec = sun.current
    const focus = options.focus || choice.focus
    const aperture = options.aperture ?? choice.aperture
    const look = {
      focus,
      aperture,
      gain: spec.exposure * (options.exposure ?? 1),
      contrast: 1.033,
      grain: 0.0098,
      velocity,
      pressure,
      wings: s.flight,
      subject: V(0, 0.914 + lift, 0),
    }
    lastRegion = { camera, bank, look, config, mirror: config.wet > 0.063, choice }
    return lastRegion
  }
  function expose() {
    const { camera, bank, look, mirror: wet } = lastRegion
    const { pixelWidth, pixelHeight } = metrics
    look.pixelWidth = pixelWidth
    look.pixelHeight = pixelHeight
    // All animation and the floating origin were settled in arrange().
    // The reflection and the main view read the identical set of matrices.
    scene.updateMatrixWorld()
    scene.matrixWorldAutoUpdate = false
    try {
      mirror.capture(camera, bank.up, wet, pixelWidth, pixelHeight, surface)
      film.expose(scene, camera, look)
    } finally {
      scene.matrixWorldAutoUpdate = true
    }
  }
  function draw(s, options) {
    const shot = arrange(s, options)
    expose()
    return shot
  }
  function capture(s, { width = 3840, height = 2160, ...options } = {}) {
    const { w, h, scale, percent } = metrics
    const k = Math.max(width / w, height / h)
    let png
    try {
      resolution(100)
      fit(width / k, height / k, k)
      draw(s, options)
      png = canvas.toDataURL('image/png')
      if (!png || png === 'data:,') throw Error('无法导出照片')
    } finally {
      resolution(percent)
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
  progress(1, '开赛')
  return {
    gl,
    scene,
    hero: team.hero,
    team,
    rig,
    signals,
    film,
    survey,
    shade,
    metrics,
    resolution,
    fit,
    draw,
    capture,
    sun,
    arrange,
    expose,
    get shot() {
      return lastRegion
    },
  }
}
