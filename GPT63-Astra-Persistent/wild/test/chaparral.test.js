import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { T, V } from '../lib/space.js'
import { chaparral, thicketSites, thicket } from '../venues/chaparral.js'
import { scree } from '../coast/geology.js'
import { roadPose } from '../coast/track.js'
import { LEG } from '../race/course.js'
test('Successive projections preserve the footprint and atlas seam of a sage shrub', () => {
  let faces = Infinity
  for (let lod = 0; lod < 3; lod++) {
    const g = thicket(lod)
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite))
    assert.ok(g.index.count < faces)
    faces = g.index.count
    g.computeBoundingBox()
    assert.ok(g.boundingBox.min.y < 0)
    assert.ok(g.boundingBox.max.y > 0.622)
    const uv = g.attributes.uv
    const direction = V()
    for (let j = 0; j < uv.count; j++) {
      assert.ok(uv.getX(j) > 0 && uv.getX(j) < 1)
      assert.ok(uv.getY(j) >= 0 && uv.getY(j) <= 1)
      direction.fromBufferAttribute(g.attributes.normal, j)
      assert.ok(Math.abs(direction.length() - 1) < 1e-5)
    }
  }
})
test('Shrubs and stone piles grow on the two inland shelves and clear the start and harbour', () => {
  let stems = 0,
    slabs = 0
  for (const leg of [0, 4, 6, 7, 8, 9, 10, 11, 13, 21, 22]) {
    const occupied = leg >= 6 && leg <= 11
    const marker = stems,
      initial = slabs
    for (let j = 0; j < 600; j += 17) {
      const k = (leg * LEG) / 32 + j
      thicketSites(k, (kind, root, rotation, size, tone) => {
        stems++
        assert.ok(occupied && kind === 'sage')
        assert.ok(root.y > 0 && [...root, ...size, ...tone].every(Number.isFinite))
        assert.ok(size.y > 0.11 && size.x < 4)
        assert.equal(rotation[3], 'YXZ')
      })
      scree(
        (key, pos, rotation, size, tint) => {
          slabs++
          assert.ok(occupied && [...pos, ...size, ...tint].every(Number.isFinite))
          assert.ok(size.every((t) => t > 0.07))
        },
        k * 32,
        Math.floor(leg / 3),
      )
    }
    assert.equal(occupied, stems > marker)
    assert.equal(occupied, slabs > initial)
  }
  console.log(stems, 'sage plants and', slabs, 'rocks surveyed')
})
test('An instanced bank returns to the same root sockets after leaving and revisiting a province', () => {
  const layer = chaparral(new T.Scene())
  const cam = new T.PerspectiveCamera(50, 1.64, 0.1, 760)
  const place = (leg) => {
    const d = leg * LEG + 1431
    const pose = roadPose(d)
    cam.position.set(0, 2, 0)
    cam.lookAt(pose.forward)
    cam.updateMatrixWorld()
    layer.update({ clock: 18, d }, pose, cam, 1080)
    return layer.bank.root.visible ? layer.bank.all.map((entry) => entry.position.toArray()) : []
  }
  const first = place(9)
  assert.ok(first.length > 138)
  assert.deepEqual(place(19), [])
  assert.notDeepEqual(place(7), first)
  assert.deepEqual(place(9), first)
})
