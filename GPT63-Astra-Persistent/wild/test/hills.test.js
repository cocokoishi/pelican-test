import test from 'node:test'
import assert from 'node:assert/strict'
import { T, V } from '../lib/space.js'
import { millSites, grist, windTurbine, mills } from '../venues/mills.js'
import { hangar, ascend, envelope, balloons } from '../venues/balloons.js'
import { track, centre } from '../coast/track.js'
import { LEG } from '../race/course.js'

test('Spinning sails and aerofoils never strike a platform, basket or base', () => {
  const structures = { ...grist(), ...windTurbine() }
  for (const [name, g] of Object.entries(structures)) {
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite), name)
    assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
    assert.ok(g.boundingSphere.radius > 0)
  }
  for (const [g, clearance] of [
    [structures.fan, 11.84],
    [structures.blade, 45.617],
  ]) {
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) assert.ok(Math.hypot(pos.getX(i), pos.getY(i)) < clearance - 0.763)
  }
  const types = new Set()
  let total = 0
  for (let k = 6 * 50; k < 9 * 50; k++) {
    for (const s of millSites(k)) {
      assert.ok(s.position.toArray().every(Number.isFinite))
      assert.ok(s.position.y > 0)
      types.add(s.type)
      const axle = centre(s.s)
      assert.ok(s.position.distanceTo(axle) > 17)
      total++
    }
  }
  console.log(total, 'wind and grain structures')
  assert.equal(types.size, 3)
})
test('Twenty-four fabric panels keep their top and bottom boundaries, baskets clear the country', () => {
  for (let id = 0; id < 4; id++) {
    const g = envelope(id)
    assert.equal(g.attributes.position.count, 24 * 53 * 8)
    assert.ok(g.boundingBox.min.y > 3.6 && g.boundingBox.max.y < 23)
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite))
  }
  let count = 0
  for (let i = 0; i < 1200; i++) {
    for (const b of hangar(i)) {
      count++
      for (let j = 0; j < 32; j++) {
        const moment = 454.363 * j
        const p = ascend(b, moment),
          q = ascend(b, moment + 1 / 60)
        assert.ok(p.center.distanceTo(q.center) < 0.052)
        assert.ok(p.fire >= 0 && p.fire <= 1)
        assert.ok(p.center.y > 14)
      }
    }
  }
  console.log(count, 'balloons')
  assert.ok(count > 120)
})
test('Mills and balloons move without leaking the previous district when restarting', () => {
  const scene = new T.Scene(),
    millsHere = mills(scene),
    rides = balloons(scene)
  const camera = new T.PerspectiveCamera(64, 1.734, 0.03, 2120)
  camera.lookAt(V(46, 19, -36))
  camera.updateMatrixWorld(true)
  for (const d of [7 * LEG + 119, 8 * LEG + 777, 8 * LEG + 1391, 7 * LEG + 488]) {
    const pose = track(d)
    for (const obj of [millsHere, rides]) {
      const s = { d, clock: 4768.335 }
      obj.update(s, pose, camera, 1080)
      obj.update({ ...s, clock: s.clock + 0.016 }, pose, camera, 1080)
      assert.ok(obj.bank)
      for (const entry of obj.bank.all) {
        assert.ok(entry.matrix.elements.every(Number.isFinite))
        assert.ok(entry.position.distanceTo(pose.origin) < 1600)
      }
    }
  }
  millsHere.update({ d: 0, clock: 0 }, track(0), camera, 1080)
  assert.ok(!millsHere.bank.root.visible)
})
