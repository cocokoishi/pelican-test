import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { T, V, solid } from '../lib/space.js'
import { spanLimit, giveRoom } from '../race/clearance.js'
import { racer } from '../race/motion.js'
import { race } from '../race/run.js'
import { archive } from '../race/archive.js'
import { roadPose } from '../coast/track.js'
import { chase } from '../film/chase.js'
import { racingFork } from '../cycle/race-fork.js'
import { axle, radius, contactPatch } from '../cycle/fit.js'

const dt = 1 / 120
const flyer = (lane, d = 500, id = 1) =>
  Object.assign(racer(id, d, lane), { vy: 0, air: true, flight: 1, lift: 3.144, v: 30 })
function coast(all, n) {
  for (let j = 0; j < n; j++) giveRoom(all, dt)
}
test('The shoulder nearest the rival folds, the other keeps its stroke and both recover as the line clears', () => {
  const all = [flyer(0, 500, 0), flyer(1.29)]
  const [a, b] = all
  coast(all, 45)
  assert.ok(a.rightLimit < 0.304)
  assert.equal(a.leftLimit, 1)
  assert.equal(a.rightLimit, b.leftLimit)
  assert.equal(b.rightLimit, 1)
  const gap = a.rightLimit
  assert.equal(a.flight, 1)
  b.lift += 2.16
  giveRoom(all, dt)
  assert.ok(a.rightLimit > gap && a.rightLimit - gap < 0.069)
  coast(all, 264)
  assert.equal(a.rightLimit, 1)
  assert.equal(b.leftLimit, 1)
  b.lift = a.lift
  b.lane = -1.27
  coast(all, 36)
  assert.equal(a.rightLimit, 1)
  assert.ok(a.leftLimit < 0.31)
  assert.equal(b.rightLimit, a.leftLimit)
  const c = flyer(1.217, 500, 2)
  coast([a, b, c], 65)
  assert.ok(a.leftLimit < 0.31 && a.rightLimit < 0.31)
  a.air = false
  a.flight = 0
  giveRoom(all, dt)
  assert.equal(a.leftLimit, 1)
  assert.equal(a.rightLimit, 1)
})
test('Relative speed and bank reduce span before lateral or longitudinal overlap', () => {
  const a = flyer(0, 500, 0)
  const b = flyer(3.93)
  coast([a, b], 32)
  assert.equal(a.rightLimit, 1)
  b.lateral = -6.4
  a.lateral = 5
  giveRoom([a, b], dt)
  assert.ok(a.rightLimit < 0.916)
  assert.equal(a.leftLimit, 1)
  b.lane = 1.02
  b.d = 503.17
  b.v = 14
  coast([a, b], 32)
  assert.ok(a.rightLimit < 0.259)
  b.v = 37
  coast([a, b], 64)
  assert.ok(a.rightLimit > 0.97)
  let prev = 0
  for (let i = 0; i < 2401; i++) {
    const limit = spanLimit(i / 1000)
    assert.ok(limit >= prev && limit <= 1)
    prev = limit
  }
  assert.equal(prev, 1)
})
test('The chase head clears a following wheel smoothly and respects locked cameras and reverse', () => {
  const game = race(archive())
  const s = game.state
  s.clock = s.since = 5
  s.d = 33
  const rig = chase()
  const road = roadPose(s.d, s.lane)
  const get = () => rig.pose(s, road, 1440, 900).shot
  const base = get()
  rig.back(true)
  const head = get()
  rig.back(false)
  const rival = s.pack[0]
  rival.d = s.d - 3.49
  rival.lane = 0.4
  let last = base.rise
  for (let i = 0; i < 69; i++) {
    giveRoom(s.all, dt)
    const position = get()
    assert.ok(position.rise >= last && position.rise - last < 0.08)
    last = position.rise
  }
  assert.ok(last > base.rise + 0.93)
  rig.back(true)
  assert.deepEqual(get(), head)
  rig.back(false)
  // Number 051 started at 30.7 m and still edges into the frame
  // even after the closest rival moves away.
  rival.lane = -2.21
  coast(s.all, 302)
  assert.ok(get().rise - base.rise > 0.04)
  s.pack[2].d = 20
  coast(s.all, 302)
  assert.ok(Math.abs(get().rise - base.rise) < 0.004)
  game.restart(true)
  assert.equal(s.tailPressure, 0)
})
test('The competitor grip, wheel and dynamo travel with the steering bearing; lamps never leave the scene', () => {
  const scene = new T.Scene(),
    root = new T.Group()
  scene.add(root)
  const material = solid(0x462611)
  const rig = racingFork(root, { paint: material, black: material, metal: material }, 1)
  const wheel = V(axle, radius)
  for (let j = -6; j <= 6; j++) {
    const angle = j * 0.024
    const brake = 1 - Math.abs(j) / 6
    root.position.set(0.172 * j, 0.018, j * 0.213)
    root.rotation.set(0.419, -0.22, 0.225)
    rig.steer(angle, brake, 0.82, 8)
    scene.updateMatrixWorld(true)
    for (const s of [-1, 1]) {
      const pad = rig.assembly.localToWorld(contactPatch(s, 0, brake))
      assert.ok(pad.distanceTo(root.localToWorld(contactPatch(s, angle, brake))) < 1e-8)
    }
    const centre = root.worldToLocal(rig.assembly.localToWorld(wheel.clone()))
    assert.equal(Math.abs(centre.z) > 0.001, j !== 0)
    const lens = rig.assembly.localToWorld(V(0.53, 0.811, 0))
    assert.ok(lens.distanceTo(rig.beam.position) < 1e-9)
    const aim = rig.beam.target.position.clone().sub(lens)
    assert.ok(Math.abs(aim.length() - 8) < 1e-9)
    assert.ok(rig.beam.intensity > 33)
    assert.equal(rig.controls[0].rotation.z, -0.285 * brake)
  }
  rig.steer(0, 0, 0.75, 133)
  assert.equal(rig.beam.intensity, 0)
  assert.equal(scene.getObjectByName('Dynamo beam 1'), rig.beam)
})
