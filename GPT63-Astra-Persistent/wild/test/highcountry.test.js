import test from 'node:test'
import assert from 'node:assert/strict'
import { T, V } from '../lib/space.js'
import { roadPose, track } from '../coast/track.js'
import { highSite, clearing, atSite } from '../venues/highcountry.js'
import { campsite, cablePoint, pavilion } from '../venues/campsite.js'
import { coveAt } from '../race/lines.js'
import { LEG } from '../race/course.js'
import { frontage } from '../venues/survey.js'
import { nearestCrossing } from '../venues/viaduct.js'

test('Surveyed mountain clearings leave through lanes, railway, trees and water channels separate', () => {
  let camps = 0,
    cliffs = 0
  for (let k = (12 * LEG) / frontage; k < (15 * LEG) / frontage; k++) {
    const site = highSite(k)
    if (!site) continue
    if (site.kind === 'camp') camps++
    if (site.kind === 'falls') cliffs++
    assert.ok(site.kind && site.base.y > 1)
    assert.equal(highSite(k), site)
    assert.ok(clearing(site.at, site.distance, site.side))
    assert.equal(clearing(site.at, site.distance, -site.side), false)
    assert.ok(Math.abs(site.at - (nearestCrossing(site.at)?.at ?? -5000)) > 48 + site.width)
    assert.ok(!coveAt(site.at))
    for (let j = -4; j <= 4; j++) {
      const x = (site.width * j) / 4
      const point = atSite(site, x / site.scale, 0, site.depth / site.scale)
      const p = track(site.at - site.side * x)
      const span = point.sub(p.origin).dot(p.right) * site.side
      assert.ok(span > 6.47, [site.index, site.kind, j, span].join(' '))
    }
  }
  console.log(camps, 'camps', cliffs, 'waterfalls')
  assert.ok(camps >= 35 && cliffs >= 33)
})
test('Camp poles and ropes share a ground plane and the cable hangs below the pegs', () => {
  const kit = pavilion({ value: 0 })
  assert.equal(kit.awning.geometry.length, 3)
  for (const id of Object.keys(kit)) {
    for (const g of kit[id].geometry) {
      for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite), id)
      assert.ok(
        g.index.array.every((i) => i < g.attributes.position.count),
        id,
      )
      const { min, max } = g.boundingBox
      assert.ok(min.x >= -9.74 && max.x <= 9.74)
      assert.ok(min.z >= -4.16 && max.z <= 4.16)
    }
  }
  for (const z of [-3.11, 3.11]) {
    const a = cablePoint(0, z),
      b = cablePoint(1, z)
    assert.ok(cablePoint(0.5, z).y < Math.min(a.y, b.y) - 0.51)
    assert.ok(Math.abs(a.x + b.x) < 0.01)
  }
})
test('The warm camp disappears on reboot and returns at exactly the same timber coordinates', () => {
  const field = campsite(new T.Scene())
  const view = new T.PerspectiveCamera(59, 1.7, 0.15, 1283)
  const first = highSite((13 * LEG) / frontage)
  const draw = (d) => {
    const pose = roadPose(d)
    view.position.set(-4, 3, 0)
    view.lookAt(V(25, 0, 0))
    view.updateMatrixWorld(true)
    field.update({ d, clock: d / 31 }, pose, view, 900)
  }
  draw(first.at - 27)
  const points = field.bank.all.map((a) => a.position.clone())
  const seen = field.bank.root.children.filter((m) => m.visible).map((m) => m.name)
  assert.ok(seen.some((k) => k.startsWith('awning')) && seen.some((k) => k.startsWith('fire')))
  draw(0)
  assert.equal(field.bank.root.visible, false)
  draw(first.at - 27)
  assert.deepEqual(
    field.bank.all.map((a) => a.position),
    points,
  )
})
