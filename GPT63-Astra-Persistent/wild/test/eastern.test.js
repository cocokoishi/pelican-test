import test from 'node:test'
import assert from 'node:assert/strict'
import { V, T } from '../lib/space.js'
import { eave, pagoda, gateway, easternRidge } from '../venues/eastern.js'
import { highSite, atSite, clearing } from '../venues/highcountry.js'
import { roadPose, track } from '../coast/track.js'
import { LEG } from '../race/course.js'
import { frontage } from '../venues/survey.js'

test('Opposite sweeping roofs meet each adjacent corner from eaves to the ridge', () => {
  for (const size of [5.16, 6.347, 7.144]) {
    const apex = eave(0.5, 0, 0.74, size, 4)
    const edge = eave(0.5, 1, 0.74, size, 4)
    const corner = eave(0, 1, 0.74, size, 4)
    assert.ok(apex.y > corner.y && corner.y > edge.y)
    for (let i = 0; i <= 40; i++) {
      const a = eave(1, i / 40, 0.74, size, 4)
      const b = eave(0, i / 40, 0.74, size, 4).applyAxisAngle(V(0, 1, 0), Math.PI * 0.5)
      assert.ok(a.distanceTo(b) < 1e-7)
    }
  }
})
test('The spires, bells, gates and terraces have finite geometry on the surveyed footprints', () => {
  const models = [pagoda(3), pagoda(5), gateway()]
  assert.ok(models[0].wood.boundingBox.max.y + 5 < models[1].wood.boundingBox.max.y)
  for (const m of models)
    for (const [name, g] of Object.entries(m)) {
      for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite), name)
      assert.ok(
        g.index.array.every((i) => i < g.attributes.position.count),
        name,
      )
      assert.ok(Math.abs(g.boundingBox.max.x) < 7.8)
      assert.ok(g.boundingBox.max.z < 10.364)
    }
  const plans = { gate: 0, pagoda: 0 }
  for (let i = (15 * LEG) / frontage; i < (18 * LEG) / frontage; i++) {
    const site = highSite(i)
    if (!site || !(site.kind in plans)) continue
    plans[site.kind]++
    assert.ok(clearing(site.at, site.distance, site.side))
    for (let s = -1; s <= 1; s += 0.25) {
      const position = atSite(site, (s * site.width) / site.scale, 0, site.depth / site.scale)
      const pose = track(site.at - s * site.side * site.width)
      assert.ok(position.sub(pose.origin).dot(pose.right) * site.side > 6.216)
    }
  }
  console.log(plans)
  assert.ok(plans.gate >= 20 && plans.pagoda >= 20)
})
test('The first tower rises beyond the trees and leaves the frustum when the race starts over', () => {
  const temple = easternRidge(new T.Scene())
  const camera = new T.PerspectiveCamera(64, 1.671, 0.1, 1231)
  const move = (d) => {
    const pose = roadPose(d)
    camera.lookAt(pose.forward.clone().multiplyScalar(21))
    camera.updateMatrixWorld(true)
    temple.update({ d }, pose, camera, 1080)
  }
  move(0)
  assert.ok(!temple.bank)
  move(16 * LEG + 44)
  const all = temple.bank.root.children.filter((x) => x.visible).map((x) => x.name)
  assert.ok(all.some((k) => k.startsWith('tower')))
  move(18 * LEG + 200)
  assert.ok(!temple.bank.root.children.some((mesh) => mesh.visible))
  move(0)
  assert.ok(!temple.bank.root.visible)
})
