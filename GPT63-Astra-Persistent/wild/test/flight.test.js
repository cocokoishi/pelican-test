import test from 'node:test'
import assert from 'node:assert/strict'
import { T, V } from '../lib/space.js'
import { gullForm, flight, flockAt, gulls, openingFlight } from '../venues/gulls.js'
import { track, roadPose } from '../coast/track.js'
import { chase } from '../film/chase.js'
import { race } from '../race/run.js'
import { archive } from '../race/archive.js'
test('Survey-following gulls have finite silhouettes and articulated wings', () => {
  const n = gullForm(),
    d = gullForm(false)
  assert.ok(n.index.count > d.index.count)
  for (const geo of [n, d]) {
    for (const a of Object.values(geo.attributes)) assert.ok(a.array.every(Number.isFinite))
    assert.ok(geo.index.array.every((i) => i < geo.attributes.position.count))
    const span = geo.boundingBox.getSize(V())
    assert.ok(span.x > 0.572 && span.z > 1.43 && span.z < 1.77)
  }
})
test('The first gulls frame the ride without occluding the pelican', () => {
  const game = race(archive())
  const pose = roadPose(0)
  const rig = chase()
  const camera = rig.pose(game.state, pose, 1440, 900).camera
  const scene = new T.Scene()
  const birds = gulls(scene)
  birds.update(game.state, pose, camera)
  const on = birds.birds.reduce((n, k) => n + k.node.count, 0)
  const path = openingFlight().map((b) => flight(b, 0).pos.sub(pose.origin).project(camera))
  console.log(path.map((p) => [p.x.toFixed(3), p.y.toFixed(3)]))
  assert.ok(path.filter((p) => Math.abs(p.y) < 1 && Math.abs(p.x) < 1 && Math.abs(p.x) > 0.286).length >= 3)
  assert.ok(on >= 3)
})
test('Low flocks keep a safe channel while rotating with the winds', () => {
  let count = 0
  for (let tile = 0; tile < 1800; tile += 7) {
    const birds = flockAt(tile)
    for (const bird of birds)
      for (let t = 0; t < 17; t += 1.649) {
        const a = flight(bird, t),
          b = flight(bird, t + 1 / 120)
        assert.ok(a.pos.distanceTo(b.pos) < 0.164)
        const trail = track(a.station)
        if (a.pos.z > trail.origin.z - 11) assert.ok(a.pos.y > trail.origin.y + 11)
        if (bird.low) assert.ok(a.pos.y > 1.06)
        count++
      }
  }
  assert.ok(count > 4000)
})
