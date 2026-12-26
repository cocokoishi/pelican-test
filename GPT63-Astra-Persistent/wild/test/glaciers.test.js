import { test } from 'node:test'
import assert from 'node:assert/strict'
import { T, V } from '../lib/space.js'
import {
  iceTop,
  iceWall,
  bodies,
  iceberg,
  shoal,
  driftBerg,
  glaciers,
  reefStride,
} from '../venues/glaciers.js'
import { LEG, locationAt } from '../race/course.js'
import { roadPose, centre } from '../coast/track.js'
import { swellAt } from '../coast/ocean.js'

test('The five glacial shapes close at the cap and share every point on their upper edge', () => {
  for (let i = 0; i < bodies.length; i++) {
    for (let n = 0; n <= 80; n++) {
      const u = n / 80
      const a = iceTop(i, u, 0)
      assert.ok(a.distanceTo(iceWall(i, u, 1)) < 1e-6)
      assert.ok(iceTop(i, u, 1).distanceTo(iceTop(i, 0, 1)) < 1e-5)
      assert.ok(iceWall(i, 0, u).distanceTo(iceWall(i, 1, u)) < 1e-5)
      assert.ok(iceWall(i, u, 0).y < 0)
      assert.ok(a.y > 0)
    }
    let previous = Infinity
    for (let level = 0; level < 3; level++) {
      const g = iceberg(i, level)
      assert.ok(g.index.count < previous)
      assert.ok(g.index.array.every((k) => k < g.attributes.position.count))
      assert.ok(g.attributes.position.array.every(Number.isFinite))
      assert.ok(g.attributes.normal.array.every(Number.isFinite))
      previous = g.index.count
    }
  }
})

test('Ice follows the surface spectrum outside the channel and stays in the northern fjords', () => {
  const items = []
  const from = (19 * LEG) / reefStride
  for (let k = from; k < from + LEG / reefStride; k++) items.push(...shoal(k))
  const bergs = items.filter((b) => !b.little)
  assert.ok(bergs.length > 170)
  console.log(bergs.length, 'bergs', items.length - bergs.length, 'smaller pieces')
  for (const q of items) {
    const range = centre(q.at).z - q.center.z
    assert.ok(range < 140 || range > 190)
  }
  assert.deepEqual(shoal(0), [])
  const floe = items.find((b) => b.id === 4)
  const frame = centre(floe.at)
  for (let t = 11900; t < 11913; t += 0.068) {
    const { position, angles, range } = driftBerg(floe, t, frame, 1.3)
    const value = swellAt(position.x, position.z, t, 1.3, range, 3)
    assert.ok(Math.abs(position.y + 0.047 - 0.81 * value.h) < 1e-7)
    assert.ok(Math.abs(angles[0]) <= 0.155 && Math.abs(angles[2]) <= 0.155)
  }
})
test('Floating shelves refresh the local foam and reflection buffers when switching districts', () => {
  const scene = new T.Scene()
  const uniforms = {
    iceSpots: { value: Array.from({ length: 8 }, () => new T.Vector4()) },
    iceCount: { value: 0 },
  }
  const bank = glaciers(scene, { uniforms })
  const view = new T.PerspectiveCamera(74, 1.78, 0.1, 2100)
  const move = (d) => {
    view.lookAt(V(100, -5, -40))
    view.updateMatrixWorld(true)
    bank.update({ d, clock: d / 36 }, roadPose(d), view, 1080, locationAt(d))
  }
  move(19 * LEG + 111)
  assert.ok(bank.bank.all.length > 20)
  assert.ok(uniforms.iceCount.value >= 1 && uniforms.iceCount.value <= 8)
  assert.ok(uniforms.iceSpots.value[0].w > 0)
  move(0)
  assert.ok(!bank.bank.root.visible)
  assert.equal(uniforms.iceCount.value, 0)
})
