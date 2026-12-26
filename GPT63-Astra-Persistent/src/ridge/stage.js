import { groundcover } from './land.js'
import { group } from '../shape.js'
import { regions } from '../routes.js'
import { radius } from '../bike.js'
import { dock } from '../flight/course.js'
import { pier } from './bridge.js'
import { signals, pennants } from './letters.js'

export function tiltWithRoad(r) {
  const vertical = dock - radius
  const pitch = r.pitch
  return {
    x: -vertical * Math.sin(pitch),
    y: r.cy + vertical * Math.cos(pitch) - dock,
    pitch,
    roll: 0,
    t: r.t,
    spread: r.spread,
  }
}
export function trailState(r) {
  const route = r.course.route
  return {
    route,
    region: regions[route.region],
    ratio: r.x / r.course.length,
    d: r.x,
    local: r.x,
    ridge: r,
    altitude: r.cy - radius,
    preview: true,
    velocity: r.course.speed,
  }
}

export function lookAhead(camera, r, shot) {
  const { aspect } = camera
  const { road } = r.course
  const shoulder = shot === 1
  const scenic = shot === 2
  const portrait = Math.min(1, aspect / 0.938)
  const rising = Math.max(0, Math.min(1, (r.altitude - 0.84) / 3.2))
  const loft = rising * rising * (3 - 2 * rising)
  const yaw = shoulder ? -0.921 : scenic ? -0.475 + 0.17 * Math.sin(r.t * 0.212) : 0.153 + 0.217 * loft
  const tilt = shoulder ? 0.342 : scenic ? 0.303 : 0.164 + 0.081 * loft
  const h = (scenic ? 17.9 : shoulder ? 14.9 : 13.46) / portrait
  const distance = h / (2 * Math.tan((camera.fov * Math.PI) / 360))
  const lead = (shoulder ? 4.68 : scenic ? 4.52 : 3.86) * (1 - 0.61 * Math.max(0, 1 - aspect))
  const ground = road.at(r.x + lead * 0.72).cy
  // Leave the rear wheel clear of the timing bar at the steepest crest.
  const weight = shoulder ? 0.227 : 0.56
  const aim =
    weight * ground +
    (1 - weight) * (r.cy - r.altitude) +
    (shoulder ? 1.31 : 2.304) +
    r.altitude * (shoulder ? 0.511 : 0.432)
  camera.position.set(
    lead + distance * Math.cos(tilt) * Math.sin(yaw),
    aim + distance * Math.sin(tilt),
    distance * Math.cos(tilt) * Math.cos(yaw),
  )
  camera.lookAt(lead, aim, 0)
  camera.updateMatrixWorld()
}

// This is the original bike, saddle, feet, scarf, pannier and face rig.
// During a jump the group rotates about the axle midpoint rather than the
// gliding wings' pivot. No mesh swaps are needed as the bird touches down.
export function ridgeScene({ scene, camera, pose, landscape, renderer }) {
  const layer = group(scene)
  const trestle = pier(layer)
  const field = groundcover(layer, scene)
  const collect = signals(layer)
  const checkered = pennants(layer)
  layer.visible = false
  return {
    close() {
      layer.visible = false
      trestle.clear()
    },
    draw(r, shot = 0, outfit = 0, light = 0) {
      layer.visible = true
      trestle.draw(r)
      collect(r)
      checkered(r)
      const s = trailState(r)
      const lean = tiltWithRoad(r)
      const phase = -(r.roll / radius + r.pitch) * 0.5 - 0.9
      const bump = Math.sin(r.landed * Math.PI) * 0.47
      pose(s, r.t, phase, outfit, bump, lean)
      lookAhead(camera, r, shot)
      const weather = landscape(s, r.t, light)
      field(r, weather?.night)
      renderer.render(scene, camera)
      return s
    },
  }
}
