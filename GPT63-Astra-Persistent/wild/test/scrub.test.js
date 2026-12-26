import test from 'node:test'
import assert from 'node:assert/strict'
import { T } from '../lib/space.js'
import { saguaro, agave, succulentBed, scrub } from '../venues/scrub.js'
import { roadPose } from '../coast/track.js'
import { LEG } from '../race/course.js'
const start = 9 * LEG
test('Every pleated cactus keeps its branching crown when the LOD drops', () => {
  for (let id = 0; id < 4; id++) {
    const levels = [0, 1, 2].map((detail) => saguaro(id, detail))
    const g = levels[0]
    assert.ok(g.boundingBox.min.y < -0.4 && g.boundingBox.max.y > 3.81)
    assert.ok(g.index.count > levels[1].index.count && levels[1].index.count > levels[2].index.count)
    for (const item of levels) {
      assert.ok(Math.abs(item.boundingBox.max.y - g.boundingBox.max.y) < 0.262)
      for (const a of ['position', 'normal', 'color'])
        assert.ok(item.attributes[a].array.every(Number.isFinite))
      assert.ok(item.index.array.every((i) => i < item.attributes.position.count))
    }
  }
  assert.ok(agave().boundingBox.max.y > 0.81)
})
test('Shrub clusters are repeatable and turn off after leaving the last ochre headland', () => {
  const first = []
  const list = (n) => {
    const out = []
    succulentBed(n, (id, p) => out.push([id, p]))
    return out
  }
  for (let k = 0; k < 40; k++) {
    const n = start / 32 + k
    const samples = list(n)
    assert.deepEqual(list(n), samples)
    first.push(...samples)
  }
  assert.ok(first.filter(([name]) => name.startsWith('saguaro')).length > 150)
  assert.deepEqual(list(0), [])
  const scene = new T.Scene()
  const flora = scrub(scene)
  const camera = new T.PerspectiveCamera(66, 1, 0.1, 840)
  camera.lookAt(21, 0, 0)
  camera.updateMatrixWorld()
  const visit = (d) => flora.update({ d }, roadPose(d), camera, 1080)
  visit(0)
  assert.ok(!flora.bank)
  visit(start + 330)
  assert.ok(flora.bank.all.length > 200 && flora.bank.root.visible)
  visit(14 * LEG)
  assert.equal(flora.bank.root.visible, false)
  visit(start + 612)
  assert.ok(flora.bank.root.visible)
})
