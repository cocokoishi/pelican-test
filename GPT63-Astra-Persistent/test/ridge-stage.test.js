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

import { lookAhead } from '../src/ridge/stage.js'
import { routes } from '../src/routes.js'
test('Wheel contact points and beak stay in frame and clear of the lower timing bar on all 24 tracks', () => {
  const sizes = [
    [1920, 1080],
    [1080, 675],
    [810, 615],
    [390, 844],
    [844, 390],
    [360, 640],
    [720, 720],
    [560, 348],
  ]
  const setups = sizes.map(([w, h]) => {
    const horizontal = w > h && h < 536
    const gap = horizontal ? 12 : w <= 720 ? 14 : Math.min(46, 0.03 * w)
    const height = horizontal ? 62 : w <= 710 ? 85 : 78 + Math.max(18, h * 0.04)
    const width = horizontal
      ? 224
      : w <= 710
        ? Math.min(0.62 * w, 250)
        : Math.min(415, Math.max(300, 0.28 * w))
    return { w, h, cam: new T.PerspectiveCamera(30, w / h, 0.1, 220), gap, height, width }
  })
  const v = new T.Vector3()
  const points = [
    [-axle, -radius],
    [-axle - radius, 0],
    [axle, -radius],
    [axle + radius, 0],
    [0.1, 4.12],
    [2.693, 3.23],
    [-2.1, 2.56],
  ]
  for (const { i } of routes) {
    const ride = runTrail(stage(i), true)
    while (!ride.state.done) {
      const s = ride.advance(0.33)
      const a = Math.sin(s.pitch),
        b = Math.cos(s.pitch)
      for (const { w, h, cam, gap, height, width } of setups) {
        for (let shot = 0; shot < 3; shot++) {
          lookAhead(cam, s, shot)
          for (const [x, y] of points) {
            v.set(x * b - y * a, s.cy + x * a + y * b, 0).project(cam)
            const u = ((v.x + 1) * w) / 2,
              r = ((1 - v.y) * h) / 2
            if (u < 0 || u > w || r < 0 || r > h || (u >= gap && u <= gap + width && r > h - height))
              assert.fail(JSON.stringify({ route: i, shot, t: s.t, w, h, u, r, x, y }))
          }
        }
      }
    }
  }
})
