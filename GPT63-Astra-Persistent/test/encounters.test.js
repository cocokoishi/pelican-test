import test from 'node:test'
import assert from 'node:assert/strict'
import { routes, LEG, SPEED, moment } from '../src/routes.js'
import {
  encounterAt,
  stories,
  intervals,
  duration,
  reelStart,
  reelLength,
} from '../src/encounters/schedule.js'
import { stops } from '../src/journey.js'
import { flightAt } from '../src/pilots.js'
test('Each route has three separate roadside stories between existing events', () => {
  assert.equal(stories.length, routes.length)
  assert.equal(new Set(stories.map((s) => s.name)).size, routes.length)
  const counts = Array(stories.length).fill(0)
  for (const { i, region } of routes) {
    const events = new Set()
    const first = reelStart(i)
    assert.equal(encounterAt(moment(first)).id, i)
    assert.equal(encounterAt(moment(first + reelLength)), null)
    for (let step = 0; step < LEG * 2; step++) {
      const s = moment(i * LEG + step / 2)
      const e = encounterAt(s)
      if (!e) continue
      events.add(e.id)
      assert.ok(e.focus >= 0 && e.focus <= 1)
      assert.equal(stories[e.id].route.region, region)
      assert.ok(!flightAt(s))
      assert.ok(stops.every((p) => Math.abs(s.local - p) > 55))
      assert.ok(s.local < LEG - 148)
      assert.ok([14, 213, 446].every((x) => Math.abs(s.local / SPEED - x) > 14))
    }
    assert.equal(events.size, 3)
    for (const id of events) counts[id]++
    for (const start of intervals) {
      const s = moment(i * LEG + (start + duration / 2) * SPEED)
      assert.equal(encounterAt(s).focus, 1)
      assert.equal(encounterAt({ ...s, flight: true }), null)
      assert.equal(encounterAt({ ...s, retry: true }), null)
    }
  }
  assert.ok(counts.every((n) => n === 3))
})

import { T } from '../src/shape.js'
import { encounters } from '../src/encounters/stage.js'

test('All 72 roadside performances have finite geometry, articulated poses and usable instance data', () => {
  const scene = new T.Scene()
  const draw = encounters(scene)
  const camera = new T.PerspectiveCamera()
  camera.position.set(4, 3, 14)
  const checked = new Set()
  let bytes = 0
  for (let act = 0; act < 3; act++) {
    camera.aspect = [16 / 9, 390 / 844, 4 / 3][act]
    for (const { i, name } of stories) {
      const r = i - (i % 3) + ((3 + i - act) % 3)
      for (const t of [0.02, 6.144, 14.382, 21, 28.17, 33.94]) {
        const s = moment(r * LEG + (intervals[act] + t) * SPEED)
        s.encounter = encounterAt(s)
        assert.equal(s.encounter.id, i)
        draw(s, camera)
        scene.updateMatrixWorld(true)
        let n = 0
        scene.traverseVisible((m) => {
          assert.ok(m.matrixWorld.elements.every(Number.isFinite), name)
          if (!m.isMesh) return
          n++
          if (m.isInstancedMesh) {
            assert.ok(m.count <= m.instanceMatrix.count, name)
            assert.ok(m.instanceMatrix.array.every(Number.isFinite), name)
          }
          if (!checked.has(m.geometry)) {
            m.geometry.computeBoundingSphere()
            assert.ok(Number.isFinite(m.geometry.boundingSphere.radius), name)
            for (const a of Object.values(m.geometry.attributes)) bytes += a.array.byteLength
            bytes += m.geometry.index?.array.byteLength ?? 0
            checked.add(m.geometry)
          }
        })
        assert.ok(n > 0, name)
      }
      draw({}, camera)
      assert.ok(
        scene.children.every((m) => !m.visible),
        name,
      )
    }
  }
  console.log('Roadside geometry MB', Math.round(bytes / 1e6))
})

import { batch } from '../src/scenery.js'
import { mesh, egg } from '../src/shape.js'
test('Indexed scenery preserves positions, normals and winding for mixed paper panels and solid meshes', () => {
  const g = new T.Group()
  const solid = egg(g, 0x112244, -2, 1.3, 0.21, 0.754, 1.315, 0.927, 0.396)
  const paper = mesh(g, new T.PlaneGeometry(1.16, 2.5).toNonIndexed(), 0xeeaa11, -0.68, 0.062, 0.53)
  const parts = [solid, paper].map((m) => {
    m.updateMatrix()
    const p = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    return p.applyMatrix4(m.matrix)
  })
  const result = batch(g).geometry
  assert.ok(result.index)
  assert.ok(result.attributes.position.count < result.index.count * 0.5)
  const expanded = result.toNonIndexed()
  for (const key of ['position', 'normal']) {
    const expected = Float32Array.from(parts.flatMap((p) => [...p.attributes[key].array]))
    assert.deepEqual(expanded.attributes[key].array, expected)
  }
  assert.equal(expanded.attributes.color.count, expanded.attributes.position.count)
})
