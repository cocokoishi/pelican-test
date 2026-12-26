import { firstPromontory, lighthouse } from '../coast/beacon.js'
import { buildingAssets } from '../coast/architecture.js'
import { flora, herbAssets } from '../coast/botany.js'
import { coastline, terrainAssets } from '../coast/terrain.js'
import { cliffs, geoAssets } from '../coast/geology.js'
import { roadAssets, roadSurface, pavingRing } from '../coast/asphalt.js'
import { roadPose } from '../coast/track.js'
import { reflected, roadMirror } from '../coast/reflection.js'
import { ocean, waterAssets } from '../coast/ocean.js'
import { warmScan } from '../lib/scan.js'
import { courier } from '../trail/rider.js'
import { bicycle } from '../cycle/bicycle.js'
import { drive } from '../cycle/drive.js'
import { crankAngle } from '../cycle/fit.js'
import { wheel, axleHardware } from '../cycle/wheels.js'
import { workshop, rideTextures } from '../cycle/finish.js'
import { pelican } from '../animal/pelican.js'
import { legs } from '../animal/legs.js'
import { trunk } from '../animal/body.js'
import { wings } from '../animal/wings.js'
import { biological } from '../animal/plumage.js'
import { makeHead } from '../animal/head.js'
import { T, V } from '../lib/space.js'
import { daylight, daylightSpec } from '../lib/daylight.js'
import { lens, rendererFor } from '../lib/lens.js'
import { installAssets, warmTextures } from '../lib/stock.js'

const store = {}
installAssets(store)
const sheet = [
  'plume',
  'covert',
  'primary',
  'vane',
  'gular-n',
  'gular-tone',
  'silk-n',
  'silk-tone',
  'bill-n',
  'bill-tone',
  'scales-n',
  'scales-tone',
].map((n) => 'plumage/' + n + '.webp')
const canvas = document.createElement('canvas')
document.body.append(canvas)
const gl = rendererFor(canvas)
if (!gl) throw Error('A WebGL 2 context with HDR colour is required')
const film = lens(gl)
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(29, 1.6, 0.009, 2400)
const lighting = daylight(gl, scene)
const stage = new T.Group()
scene.add(stage)
function demo(root) {
  const floor = new T.Mesh(
    new T.PlaneGeometry(320, 320),
    new T.MeshStandardMaterial({ color: 0x5e615d, roughness: 0.61 }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  root.add(floor)
  for (let i = 0; i < 5; i++) {
    const m = new T.Mesh(
      new T.SphereGeometry(0.196, 80, 48),
      new T.MeshStandardMaterial({
        color: [0xede3d4, 0x063f33, 0xffb247, 0x575653, 0xf4f4f4][i],
        roughness: [0.84, 0.17, 0.26, 0.8, 0.086][i],
        metalness: [0, 0.49, 0.95, 0, 0.98][i],
      }),
    )
    m.castShadow = true
    m.receiveShadow = true
    m.position.set((i - 2) * 0.422, 0.196, 0)
    root.add(m)
  }
}
function floor(root, cloth = 0x313534) {
  const f = new T.Mesh(
    new T.PlaneGeometry(120, 120),
    new T.MeshStandardMaterial({ color: cloth, roughness: 0.84 }),
  )
  f.rotation.x = -Math.PI / 2
  f.receiveShadow = true
  root.add(f)
}
window.studyAssets = (s) => {
  const all = [daylightSpec(s.light || 'surf').file]
  if (['coast', 'pioneer'].includes(s.subject))
    all.push(...terrainAssets, ...geoAssets, ...buildingAssets, ...herbAssets)
  if (s.subject && !['sea', 'tarmac', 'coast'].includes(s.subject)) all.push(...sheet)
  if (['road', 'sea', 'tarmac', 'coast', 'pioneer'].includes(s.subject))
    all.push(...waterAssets, ...roadAssets)
  if (['wheel', 'drive', 'frame', 'cycle', 'team', 'road', 'pioneer'].includes(s.subject))
    all.push(...rideTextures)
  return all.filter((k) => !(k in store))
}
let mode = null,
  motion = null
window.study = async (s, images) => {
  Object.assign(store, images)
  await Promise.all([
    warmTextures(Object.keys(images).filter((x) => !x.endsWith('.bin'))),
    ...Object.keys(images)
      .filter((x) => x.endsWith('.bin'))
      .map(warmScan),
  ])
  console.log('Textures ready')
  const spec = await lighting.set(s.light || 'surf')
  const {
    width = 1120,
    height = 700,
    eye = [0.41, 0.43, 3.04],
    look = [0, 0.33, 0],
    fov = 26,
    t = 0,
    subject = 'instruments',
  } = s
  const phase = s.phase ?? -t * 8.8 - 0.76
  gl.setSize(width, height)
  camera.aspect = width / height
  camera.fov = fov
  camera.updateProjectionMatrix()
  camera.position.fromArray(eye)
  camera.lookAt(...look)
  camera.updateMatrixWorld(true)
  if (subject !== mode) {
    stage.clear()
    gl.shadowMap.autoUpdate = true
    mode = subject
    motion = null
    if (subject === 'instruments') demo(stage)
    else if (subject === 'base') floor(stage)
    else if (subject === 'head') {
      const bird = makeHead(stage, biological())
      bird.hinge.position.set(0, 0.5, 0)
      motion = (t, a, s) => bird.pose(t, s.nod || 0, s.lookAround || 0, s.incline ?? -0.176)
    } else if (['sea', 'tarmac', 'road', 'coast', 'pioneer'].includes(subject)) {
      const mirror = roadMirror(gl, scene)
      const water = ocean(stage, lighting)
      const road = roadSurface(mirror)
      const surface = pavingRing(stage, road.coating)
      const subjectRoot = new T.Group()
      stage.add(subjectRoot)
      let model
      const landscape = ['coast', 'pioneer'].includes(subject)
      const land = landscape ? coastline(stage) : null
      const boulders = landscape ? cliffs(stage) : null
      const islands = [firstPromontory()]
      const tower = landscape ? lighthouse(stage, islands[0]) : null
      const plants = landscape ? flora(stage) : null
      if (landscape) {
        camera.near = 0.045
        camera.updateProjectionMatrix()
      }
      if (subject === 'road' || subject === 'pioneer') model = courier(subjectRoot)
      if (subject === 'tarmac') {
        const material = new T.MeshStandardMaterial({ color: 0x186251, metalness: 0.442, roughness: 0.221 })
        const cube = new T.Mesh(new T.BoxGeometry(0.661, 0.801, 0.66), material)
        cube.castShadow = cube.receiveShadow = true
        cube.position.y = 0.402
        subjectRoot.add(cube)
      }
      reflected(subjectRoot)
      motion = (t, a, s) => {
        const distance = s.distance || 0
        const pose = roadPose(distance, s.lane || 0)
        subjectRoot.quaternion.copy(pose.rotation)
        model?.animate(t, distance, { ...s, look: s.lookAround })
        surface.root.visible = subject !== 'sea'
        surface.place(distance, pose.origin)
        road.set(pose, t, s)
        land?.place(distance, pose, s)
        const reefs = boulders?.place(distance, pose, s, camera, s.height || 700, islands)
        const dark = s.light === 'stars' ? 1 : s.light === 'dusk' ? 0.72 : 0.017
        plants?.place(distance, pose, s, camera, s.height || 700, t)
        tower?.update(t, camera, pose, dark)
        water.move(t, pose, s, reefs || s.reefs, tower?.echo)
        lighting.advance(t)
        mirror.capture(camera, pose.up, subject !== 'sea' && s.mirror !== false)
      }
    } else if (subject === 'team' || subject === 'cycle') {
      const model = subject === 'cycle' ? bicycle(stage) : courier(stage)
      floor(stage, 0x564d43)
      motion = (t, a, s) => {
        const settings = { ...s, look: s.lookAround, lamps: s.lamps ?? (s.light === 'stars' ? 1 : 0.056) }
        if (subject === 'cycle') model.ride(s.distance || 0, settings)
        else model.animate(t, s.distance || 0, settings)
      }
    } else if (subject === 'drive') {
      const m = workshop()
      const shafts = drive(stage, m)
      const left = wheel(stage, m, true)
      const right = wheel(stage, m, false)
      axleHardware(stage, m, true)
      axleHardware(stage, m, false)
      floor(stage)
      const pin = legs(stage, biological())
      motion = (t, a, s) => {
        const distance = s.distance || 0
        const phase = crankAngle(distance)
        shafts.move(distance, phase)
        left.roll(distance, s.speed || 0)
        right.roll(distance, s.speed || 0)
        pin.step(phase)
        pin.pair.forEach((b) => {
          for (const node of [b.hip, b.thighbone, b.bone, b.foot]) node.visible = !s.bare
        })
      }
    } else if (subject === 'wheel') {
      const m = workshop()
      const w = wheel(stage, m, true)
      axleHardware(stage, m, true)
      floor(stage)
      motion = (t, a, s) => w.roll(s.distance || 0, s.speed || 0)
    } else if (subject === 'legs') {
      const pin = legs(stage, biological())
      motion = (t, a) => pin.step(a)
    } else if (subject === 'rider') {
      const animal = pelican(stage)
      motion = (t, a, s) =>
        animal.pose(t, a, { nod: s.nod, look: s.lookAround, flight: s.flight, effort: s.effort })
    } else if (subject === 'body') {
      const bird = trunk(stage)
      const fly = wings(bird.torso, bird.m)
      motion = (t, a, s) => {
        bird.pose(t, a, { nod: s.nod || 0, look: s.lookAround ?? 0.064, flight: s.flight || 0 })
        fly(t, s.flight || 0, 0, 1)
      }
    } else throw Error('Unknown subject ' + subject)
  }
  motion?.(t, phase, s)
  lighting.advance(t)
  console.log('Scene ready')
  const start = performance.now()
  film.expose(scene, camera, {
    focus: camera.position.distanceTo(V(...look)),
    gain: spec.exposure,
    aperture: 0.003,
    ...s.lens,
  })
  const info = { ...gl.info.render }
  const encoded = canvas.toDataURL('image/jpeg', 0.974).split(',')[1]
  const error = gl.getContext().getError()
  if (error) throw Error('GL error ' + error)
  return {
    encoded,
    seconds: (performance.now() - start) / 1000,
    info,
    programs: gl.info.programs.length,
    images: gl.info.memory.textures,
  }
}
