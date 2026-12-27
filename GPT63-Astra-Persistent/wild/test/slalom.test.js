import test from 'node:test'
import assert from 'node:assert/strict'
import { T } from '../lib/space.js'
import { poleResponse } from '../race/slalom.js'
import { race } from '../race/run.js'
import { archive } from '../race/archive.js'
import { markers } from '../race/markers.js'
import { roadPose } from '../coast/track.js'

test('The soft gate folds when brushed, clears an airborne rider and returns above its socket', () => {
  const item = { type: 'gate', at: 185, z: 0.814, width: 2.61 }
  const x = item.at + 0.91
  for (const side of [-1, 1]) {
    const lane = item.z + item.width * side * 0.5
    const cyclist = { v: 36, d: x, flight: 0, lane, lift: 0 }
    const crisp = poleResponse(item, side, [cyclist], 2)
    assert.ok(crisp.bend > 0.63 && side * crisp.lean > 0.22)
    for (const change of [{ lift: 7.21 }, { lane: lane - 3.1 * side }, { d: x + 25 }, { d: x - 14 }]) {
      const q = poleResponse(item, side, [{ ...cyclist, ...change }], 2)
      assert.ok(Math.abs(q.bend) < 0.04 && Math.abs(q.lean) < 0.05)
    }
    const near = poleResponse(item, side, [{ ...cyclist, lane: lane - 1 * side }], 2)
    const wings = poleResponse(item, side, [{ ...cyclist, lane: lane - 1 * side, flight: 1 }], 2)
    assert.ok(wings.bend > near.bend + 0.16)
    let previous = poleResponse(item, side, [{ ...cyclist, d: x - 5 }], 2)
    for (let j = 0; j <= 150; j++) {
      const pose = poleResponse(item, side, [{ ...cyclist, d: x - 5 + 0.2 * j }], 2 + j / 180)
      assert.ok(Math.abs(pose.bend - previous.bend) < 0.18)
      assert.ok(Math.abs(pose.lean - previous.lean) < 0.16)
      previous = pose
    }
  }
})
test('Shared pole meshes remain allocated when old timing sectors stream out', () => {
  const host = new T.Scene()
  const course = markers(host)
  const s = race(archive()).state
  const seen = new Set()
  let removed = 0,
    raised = 0
  for (const d of [0, 242, 740, 1541, 1920, 2550, 5780, 0]) {
    s.d = d
    course.update(s, roadPose(d).origin)
    host.updateMatrixWorld(true)
    for (const { masts } of course.active.values())
      if (masts) {
        raised++
        assert.equal(masts.length, 2)
        for (const { base } of masts)
          base.traverse((node) => {
            if (!node.isMesh) return
            const g = node.geometry
            assert.equal(g.userData.shared, true)
            if (!seen.has(g)) g.addEventListener('dispose', () => removed++)
            seen.add(g)
            assert.ok(node.matrixWorld.elements.every(Number.isFinite))
          })
      }
  }
  assert.ok(raised >= 9)
  assert.equal(seen.size, 12)
  assert.equal(removed, 0)
})

test('Night light stays on the bent mast, independently of the floating camera origin', () => {
  const host = new T.Scene(),
    course = markers(host)
  const s = race(archive()).state
  s.d = 187.8
  s.lane = 1.913 + 1.3
  const origin = roadPose(s.d, s.lane).origin
  const lamps = []
  const light = {
    emit(point, color, power) {
      lamps.push({ point: point.clone(), color, power })
    },
  }
  course.update(s, origin, light, 0)
  assert.equal(lamps.length, 0)
  course.update(s, origin, light, 1)
  host.updateMatrixWorld(true)
  const flags = [...course.active.values()].find((x) => x.item.at === 187)
  assert.equal(lamps.length, 2)
  for (const [j, { base }] of flags.masts.entries()) {
    const axis = base.localToWorld(new T.Vector3(-0.02, 2.264, 0)).add(origin)
    assert.ok(lamps[j].point.distanceTo(axis) < 1e-8)
    assert.ok(lamps[j].power > 3)
  }
  for (const at of [36, 84, 123, 1600]) {
    s.d = at
    lamps.length = 0
    const eye = roadPose(s.d)
    course.update(s, eye.origin, light, 1)
    assert.ok(lamps.length >= 2)
    assert.ok(lamps.some((x) => x.point.distanceTo(eye.origin) < 10))
  }
})
