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

import { group, instanceDetails } from '../src/shape.js'
test('Instancing keeps all rider parts in place through pedal, head, leg and scarf motion', () => {
  const root = new T.Group()
  const bike = group(root),
    rider = group(root)
  const ride = bicycle(bike),
    pedal = pelican(rider)
  const part = new T.Matrix4(),
    moved = new T.Matrix4()
  function frame(i) {
    const d = i * 3.46
    const phase = -d * 0.625 - 0.9
    ride(d, phase)
    pedal(i * 0.63, phase, Math.sin(i) ** 2)
    root.updateMatrixWorld(true)
    const byPart = new Map()
    let count = 0
    root.traverseVisible((node) => {
      if (!node.isMesh) return
      count++
      const key = [
        node.parent.id,
        node.material.id,
        node.geometry.id,
        node.castShadow,
        node.receiveShadow,
      ].join('/')
      if (!byPart.has(key)) byPart.set(key, [])
      const values = byPart.get(key)
      if (node.isInstancedMesh) {
        for (let j = 0; j < node.count; j++) {
          node.getMatrixAt(j, part)
          moved.multiplyMatrices(node.matrixWorld, part)
          values.push(...moved.elements)
        }
      } else values.push(...node.matrixWorld.elements)
    })
    return { byPart, count }
  }
  const poses = Array.from({ length: 28 }, (_, j) => frame(j))
  instanceDetails(bike)
  instanceDetails(rider, false)
  let worst = 0
  for (const [i, expected] of poses.entries()) {
    const now = frame(i)
    assert.ok(now.count < expected.count * 0.65)
    assert.equal(now.byPart.size, expected.byPart.size)
    for (const [key, values] of expected.byPart) {
      const data = now.byPart.get(key)
      assert.equal(data.length, values.length)
      for (let j = 0; j < data.length; j++) {
        const d = Math.abs(data[j] - values[j])
        worst = Math.max(worst, d)
      }
    }
  }
  assert.ok(worst < 0.000001)
  console.log('Rider draw objects', poses[0].count, 'to', frame(0).count, 'max matrix delta', worst)
})
