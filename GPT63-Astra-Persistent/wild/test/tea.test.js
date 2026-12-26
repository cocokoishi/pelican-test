import test from 'node:test'
import assert from 'node:assert/strict'
import { V, T } from '../lib/space.js'
import { LEG } from '../race/course.js'
import { trellis, hedge, teaRows, teaGardens } from '../venues/tea.js'
import { contour, rowPitch, landform } from '../coast/headlands.js'
import { terrainContact } from '../coast/terrain.js'
import { clearing } from '../venues/highcountry.js'
import { roadPose } from '../coast/track.js'

test('Tender shoots and distant hedges retain a solid underlayer and accurate surface normals', () => {
  let last = Infinity
  for (let level = 0; level < 3; level++) {
    const g = hedge(level)
    assert.ok(g.index.count < last)
    last = g.index.count
    assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
    assert.ok(g.attributes.normal.array.every(Number.isFinite))
    g.computeBoundingBox()
    assert.ok(g.boundingBox.min.y < 0 && g.boundingBox.max.y > 0.77)
  }
})
test('Adjacent picking rows follow every curve and terrace riser without crossing the road', () => {
  const a = 16 * LEG
  let total = 0
  for (let s = a + 800; s < a + LEG - 263; s += 231.8) {
    const form = landform(s)
    for (const side of [-1, 1]) {
      if (side < 0 && form.shelf < 0.924) continue
      for (const row of [1, 2, 7, 13]) {
        const d = 1.391 + rowPitch * row + contour(s)
        if (clearing(s, d, side, 3)) continue
        const p = trellis(s, row, side),
          q = trellis(s + 4, row, side)
        assert.ok(p.origin.distanceTo(terrainContact(s, d, side)) < 1e-5)
        assert.ok(p.end.distanceTo(q.start) < 1e-5)
        const tangent = V(1, 0, 0).applyQuaternion(p.turn)
        assert.ok(tangent.dot(p.end.clone().sub(p.start).normalize()) > 0.999)
        assert.ok(Math.abs(p.span * 4 - p.start.distanceTo(p.end)) < 1e-5)
        total++
      }
    }
  }
  assert.ok(total > 300)
})
test('Tea banks collect beside the first pagoda and leave with the shrubs', () => {
  const first = 16 * LEG + 312
  let n = 0
  teaRows(Math.floor(first / 48), () => n++)
  assert.ok(n > 60)
  const field = teaGardens(new T.Scene())
  const camera = new T.PerspectiveCamera(68, 1, 0.15, 871)
  function move(d) {
    const pose = roadPose(d)
    camera.lookAt(pose.forward.clone().multiplyScalar(60))
    camera.updateMatrixWorld(true)
    field.update({ d, clock: 12 }, pose, camera, 1080)
  }
  move(first)
  assert.ok(field.bank.root.children.some((m) => m.visible))
  move(first)
  const n1 = field.bank.all.length
  move(0)
  assert.ok(!field.bank.root.visible)
  move(first)
  assert.equal(field.bank.all.length, n1)
})
