import test from 'node:test'
import assert from 'node:assert/strict'
import { T } from '../src/shape.js'
import { runTrail, stage } from '../src/ridge/rider.js'
import { ridgeScene, tiltWithRoad } from '../src/ridge/stage.js'
import { axle } from '../src/ridge/road.js'
import { radius } from '../src/bike.js'
import { dock } from '../src/flight/course.js'

test('The real trail builds visible bridge spans, pads and winged mail without retaining expired tiles', () => {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(30, 1.6, 0.1, 220)
  let samples = 0
  const render = () => {
    samples++
    scene.updateMatrixWorld(true)
    let bridges = 0,
      geometry = 0
    scene.traverseVisible((m) => {
      if (!m.isMesh) return
      assert.ok(m.matrixWorld.elements.every(Number.isFinite))
      const geo = m.geometry
      assert.ok(geo.attributes.position.count > 0)
      assert.ok(geo.attributes.normal)
      if (m.material.customProgramCacheKey() === 'trailDeck') bridges++
      geometry++
    })
    assert.equal(bridges, 6)
    assert.ok(geometry > 15)
  }
  const noop = () => {}
  const course = stage(0)
  const ride = runTrail(course, true)
  const viewer = ridgeScene({ scene, camera, renderer: { render }, pose: noop, landscape: noop })
  for (const [i, t] of [0, 3.85, 0.546, 10, 49, 65].entries()) {
    const state = ride.advance(t)
    viewer.draw(state, i % 3)
    const f = tiltWithRoad(state)
    // The two axle centres must still be on a rigid frame after rotating the
    // body about its original wing pivot.
    for (const side of [-1, 1]) {
      const v = new T.Vector3(side * axle, radius - dock, 0).applyAxisAngle(
        new T.Vector3(0, 0, 1),
        state.pitch,
      )
      assert.ok(Math.abs(v.x + f.x - side * axle * Math.cos(state.pitch)) < 1e-9)
      assert.ok(Math.abs(v.y + f.y + dock - state.cy - side * axle * Math.sin(state.pitch)) < 1e-9)
    }
  }
  assert.equal(samples, 6)
  viewer.close()
  scene.traverseVisible((m) => assert.ok(!m.isMesh))
})
