import { encounters } from './encounters/stage.js'
import { delivery } from './delivery.js'
import { fleet } from './flight/fleet.js'
import { contrails } from './flight/trails.js'
import { portals } from './flight/gates.js'
import { dock } from './flight/course.js'
import { parade } from './parade.js'
import { visitors } from './pilots.js'
import { wardrobe } from './colors.js'
import { coast } from './coast.js'
import { T, group, instanceDetails } from './shape.js'
import { bicycle } from './bike.js'
import { pelican } from './bird.js'
export function createScene(renderer, { instanceRider = false } = {}) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(30, 1, 0.1, 220)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  scene.background = new T.Color(0x87dff8)
  const sun = new T.DirectionalLight(0xffecd0, 2.16)
  sun.position.set(5, 8, 4)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 6, bottom: -3, near: 0.5, far: 20 })
  sun.shadow.normalBias = 0.009
  sun.shadow.bias = -0.00016
  sun.shadow.intensity = 0.76
  const sky = new T.HemisphereLight(0xe4faff, 0xffdfda, 1.63)
  const rim = new T.DirectionalLight(0xfff1c5, 1.44)
  rim.position.set(-4, 4, -5)
  scene.add(sun, sky, rim, sun.target)
  const bikePivot = group(scene, 0, dock, 0)
  const rider = group(bikePivot, 0, -dock, 0)
  const ride = bicycle(rider)
  if (instanceRider) instanceDetails(rider)
  const pedal = pelican(rider)
  // The two sets of leg bones are animated meshes at the root. Keep them independent.
  if (instanceRider) instanceDetails(rider, false)
  const wear = wardrobe(rider)
  const world = coast(scene, sun, sky, rim),
    fly = visitors(scene),
    celebrate = parade(scene)

  function pose(s, t, phase, outfit, nod, flight = null) {
    const y = flight?.y || 0,
      z = flight?.z || 0
    bikePivot.position.set(flight?.x || 0, dock + y, z)
    bikePivot.rotation.set(flight?.roll || 0, flight?.yaw || 0, flight?.pitch || 0, 'YXZ')
    sun.position.set(5, 8 + y, 4 + z)
    sun.target.position.set(0, y, z)
    rider.rotation.x = 0.014 * Math.sin(t * 3.75) + 0.032 * Math.sin(s.d * 0.0062)
    wear(outfit)
    ride(s.ridge?.roll ?? s.d, phase, s.ridge?.pitch ?? 0, s.ridge?.frontRoll)
    pedal(t, phase, nod, flight)
  }
  const stories = encounters(scene)
  let rings, traffic, post
  function landscape(s, t, light) {
    if (s.run && !rings) {
      const show = portals(scene),
        streaks = contrails(scene, rider)
      rings = (f) => {
        show(f)
        streaks(f)
      }
    }
    rings?.(s.run)
    if (!traffic) traffic = fleet(scene)
    traffic(s, t)
    if (!s.flight && s.local > 2820 && !post) post = delivery(scene)
    post?.(s)
    const night = world(s.d, t, camera, s, light)
    stories(s, camera)
    celebrate(s, t)
    const inFrame = fly(s, t, camera)
    return { night, inFrame }
  }
  return { scene, camera, pose, landscape }
}
