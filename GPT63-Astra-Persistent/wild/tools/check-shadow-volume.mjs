// Real assets and camera poses, counted on the CPU. Reports geometry
// submitted to the tight sun map alone, never a GPU frame-rate estimate.
import { strict as assert } from 'node:assert'
import { T } from '../lib/space.js'
import { assetTable } from './assets.mjs'
import { installAssets } from '../lib/stock.js'
import { warmScan } from '../lib/scan.js'
import { locationAt, LEG } from '../race/course.js'
import { race } from '../race/run.js'
import { archive } from '../race/archive.js'
import { daylightSpec } from '../lib/daylight.js'
import { shadowVolume } from '../coast/shadow-volume.js'
import { barriers } from '../coast/barriers.js'
import { cliffs } from '../coast/geology.js'
import { flora } from '../coast/botany.js'
import { forest } from '../venues/forest.js'
import { roadPose } from '../coast/track.js'
import { chase } from '../film/chase.js'

const raw = assetTable('wild/assets', (p) => p.endsWith('.bin'))
installAssets(raw)
await Promise.all(Object.keys(raw).map(warmScan))
installAssets(null)
const scene = new T.Scene(),
  sun = new T.DirectionalLight(0xfff4ed)
Object.assign(sun.shadow.camera, { left: -3.05, right: 3.05, bottom: -2.7, top: 2.7, near: 0.1, far: 61 })
sun.shadow.camera.updateProjectionMatrix()
scene.add(sun, sun.target)
const views = chase()
const banks = cliffs(scene),
  plants = flora(scene),
  trees = forest(scene),
  rails = barriers(scene)
const collections = [banks.bank, plants.bank, trees.bank, rails.metalwork]
const empty = []
let before = 0,
  after = 0,
  draws = 0,
  active = 0,
  angles = 0
for (const [leg, range] of [
  [0, 0],
  [0, 57],
  [0, 121],
  [3, 1260],
  [6, 177],
  [7, 374],
  [10, 95],
  [13, 141],
  [14, 237],
  [15, 1777],
  [18, 727],
  [20, 441],
  [22, 1362],
  [23, 17832],
]) {
  const s = race(archive()).state
  s.d = leg * LEG + range
  s.clock = s.since = range / 31
  s.lift = range === 121 ? 4.78 : 0
  const base = roadPose(s.d, s.lane)
  const spec = locationAt(s.d)
  const { sun: dir } = daylightSpec(spec.sky)
  sun.target.position.set(0, 0.896 + s.lift, 0)
  sun.position.copy(sun.target.position).addScaledVector(dir, 26)
  for (const view of [0, 1, 2, 4]) {
    views.preset(view)
    const { camera } = views.pose(s, base, 1920, 1080)
    shadowVolume(camera, sun)
    banks.place(s.d, base, spec, camera, 1080, empty)
    plants.place(s.d, base, spec, camera, 1080, s.clock)
    trees.place(s, base, spec, camera, 1080)
    rails.move(s.d, base, camera, 1080)
    angles++
    for (const bank of collections)
      for (const bin of bank.buckets.values()) {
        if (!bin.node.visible || !bin.casts) continue
        const node = bin.node,
          count = node.count
        const cost = (node.geometry.index?.count ?? node.geometry.attributes.position.count) / 3
        before += cost * count
        draws++
        node.onBeforeShadow(null, node, camera, sun.shadow.camera)
        if (node.castShadow) active++
        after += node.count * cost
        assert.ok(node.count <= count)
        node.onAfterShadow()
        assert.equal(node.count, count)
        assert.equal(node.count, bin.list.length)
      }
  }
}
console.log({
  angles,
  draws,
  active,
  before,
  after,
  meanBefore: Math.round(before / angles),
  meanAfter: Math.round(after / angles),
  reduction: ((1 - after / before) * 100).toFixed(2) + '%',
})
assert.ok(after > 0 && after < before)
