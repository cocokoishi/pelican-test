import test from 'node:test'
import assert from 'node:assert/strict'
import { T } from '../src/shape.js'
import { coast } from '../src/coast.js'
import { bicycle } from '../src/bike.js'
import { pelican } from '../src/bird.js'
import { moment, LEG, routes } from '../src/routes.js'
test('All 24 scenes, articulated poses and light presets have finite transforms and bounds', () => {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera()
  const world = coast(scene, new T.DirectionalLight(), new T.HemisphereLight(), new T.DirectionalLight())
  const ride = bicycle(scene),
    pedal = pelican(scene)
  const checked = new Set()
  for (const r of routes) {
    for (let i = 0; i < 4; i++) {
      const d = LEG * r.i + [0, 225, 1381, 2879][i]
      ride(d, -d * 0.625)
      pedal(d / 6, -d * 0.625, 0)
      world(d, d / 6, camera, moment(d), i)
      scene.updateMatrixWorld(true)
      scene.traverseVisible((m) => {
        assert.ok(m.matrixWorld.elements.every(Number.isFinite))
        if (m.geometry && !checked.has(m.geometry)) {
          m.geometry.computeBoundingSphere()
          assert.ok(Number.isFinite(m.geometry.boundingSphere.radius))
          checked.add(m.geometry)
        }
      })
    }
  }
})

import { delivery, letterPosition, mailFraming } from '../src/delivery.js'
test('Letters track the slot at road speed and clear the crest of the helmet', () => {
  const scene = new T.Scene()
  const draw = delivery(scene)
  const pos = letterPosition(-2.11)
  assert.ok(pos.y > 5)
  const landed = letterPosition(0.22)
  assert.ok(Math.abs(landed.x - (3.032 - 0.22 * 6)) < 0.0001)
  assert.ok(Math.abs(landed.y - 1.383) < 0.001)
  assert.ok(landed.z < -2.23)
  for (let i = 0; i < 780; i++) {
    const t = i / 60
    const at = moment(LEG - 78 + t * 6)
    draw({ ...at, d: t * 6 })
    assert.ok(Number.isFinite(mailFraming(at)))
    scene.updateMatrixWorld()
    scene.traverseVisible((m) => {
      assert.ok(m.matrixWorld.elements.every(Number.isFinite))
    })
  }
})
