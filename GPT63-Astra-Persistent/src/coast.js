import { waves } from './waves.js'
import { weather } from './weather.js'
import { T, group, mesh, box } from './shape.js'
import { batch, round, rand } from './scenery.js'
import { atmosphere } from './sky.js'
import { landmarks } from './landmarks.js'
import { wildlife } from './wildlife.js'
import { terrain } from './terrain.js'
export function coast(scene, sun, sky, rim) {
  scene.fog = new T.FogExp2(0xc2edf7, 0.018)
  const ground = mesh(scene, new T.BoxGeometry(220, 1.42, 5.12, 220, 1, 1), 0xeeb68d, 0, -0.71, 0)
  ground.castShadow = false
  const ocean = box(scene, 0x0dbdc9, 0, -1.24, 0, 230, 0.2, 230)
  ocean.castShadow = ocean.receiveShadow = false
  const surroundings = terrain(scene, ground)
  const distant = group(scene)
  for (let i = 0; i < 55; i++) {
    const a = i * 2.4,
      r = 57 + rand() * 17
    round(
      distant,
      i % 2 ? 0x6ebbbc : 0x639fbe,
      Math.cos(a) * r,
      -3,
      Math.sin(a) * r,
      5 + rand() * 10,
      3 + rand() * 4.6,
      6,
    )
  }
  batch(distant)
  const clouds = group(scene)
  for (let i = 0; i < 24; i++) {
    let a = i * 2.4
    const f = group(clouds, Math.sin(a) * 45, 1.7 + rand() * 7.5, Math.cos(a) * 45)
    f.rotation.y = a
    const h = rand() * 1.39 + 0.69
    for (let j = -3; j <= 3; j++) {
      const k = (1 - Math.abs(j) / 3) * h * (rand() + 0.66) + 0.59
      round(f, 0xfffdf4, j * 1.39, k * 0.64, rand(), 1.31 + 0.21 * k, k, 1.54)
    }
    round(f, 0xfffdf4, 0, 0.226, 0.6, 3.837, 0.73, 1.54)
  }
  batch(clouds)
  const water = waves(scene)
  const skyTime = atmosphere(scene, sun, sky, rim)
  const features = landmarks(scene),
    animals = wildlife(scene),
    season = weather(scene)
  ocean.material = ocean.material.clone()
  const hills = distant.children[0]
  hills.material = hills.material.clone()
  return (d, t, camera, s, light) => {
    const night = skyTime(s, camera, light, t)
    scene.fog.density = s.flight ? 0.0138 : 0.018 * Math.min(1, Math.max(0.41, camera.aspect))
    clouds.position.y = s.flight ? 7.5 : 0
    distant.position.y = s.flight ? -1.95 : 0
    distant.scale.setScalar(s.flight ? 1.46 : 1)
    distant.rotation.y = s.flight ? t * 0.003 : 0
    ocean.material.color.set(s.region.water)
    ground.material.color.set(s.region.road)
    hills.material.color.set(s.region.hill).lerp(new T.Color(0xffffff), 0.35)
    clouds.rotation.y = t * 0.006 + 0.026
    ground.visible = !s.ridge
    surroundings(s.route.region, d, s)
    water(s, t, sky, night)
    ocean.visible = [2, 3, 5].includes(s.route.region)
    features(s, t, camera)
    animals(s, t)
    season(s, t, night)
    return night
  }
}
