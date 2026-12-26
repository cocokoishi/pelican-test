import { moon, lanterns, reunion } from './home.js'
import { cabins, skaters, ghost } from './fjord.js'
import { fish, tea, orrery } from './clouds.js'
import { ferry, deer, falls } from './valley.js'
import { caravan, arches, train } from './desert.js'
import { butterflies, pinwheels, dragon } from './meadow.js'
import { citrus, rooftop, aqueduct } from './islands.js'
import { group } from '../shape.js'
import { dolphins, regatta, whales } from './coast.js'
const scenes = [
  dolphins,
  regatta,
  whales,
  citrus,
  rooftop,
  aqueduct,
  butterflies,
  pinwheels,
  dragon,
  caravan,
  arches,
  train,
  ferry,
  deer,
  falls,
  fish,
  tea,
  orrery,
  cabins,
  skaters,
  ghost,
  moon,
  lanterns,
  reunion,
]
export function encounters(scene) {
  const cache = new Map()
  let last
  return (s, camera) => {
    if (last) last.visible = false
    const e = s.encounter
    if (!e || camera.position.z < 0 || !scenes[e.id]) return
    if (!cache.has(e.id)) {
      const root = group(scene)
      const run = scenes[e.id](root)
      cache.set(e.id, { root, run })
    }
    const { root, run } = cache.get(e.id)
    root.visible = true
    // Scale around the waterline for narrow screens, keeping the action on
    // the far side of the road and the two wheels at their normal size.
    const k = Math.min(1, 0.65 + 0.33 * camera.aspect)
    root.scale.setScalar(k)
    root.position.y = -1.13 * (1 - k)
    last = root
    run(e.t, e.act, s)
  }
}
