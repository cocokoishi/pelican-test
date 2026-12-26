import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { T, V, C, seed, TAU } from '../lib/space.js'
import { grove } from '../coast/instances.js'
import { outside } from '../coast/placements.js'

// Put rings of trees, leaves and cliffs around a bend near the final cape.
// The cached and loose placements must draw exactly the same physical buffer.
const origin = V(460788.817334, 7.118211, -11673.996131)
function palette() {
  const mat = new T.MeshStandardMaterial()
  return {
    trunk: { geometry: [new T.BoxGeometry(0.31, 4, 0.45)], material: mat, cast: true, far: 90 },
    twig: {
      geometry: [new T.BoxGeometry(0.3, 0.18, 0.07), new T.BoxGeometry(0.14, 0.14, 0.15)],
      material: mat,
      thresholds: [13, 6],
      penumbra: false,
    },
    face: {
      geometry: [new T.BoxGeometry(8, 2, 1), new T.BoxGeometry(7, 1.28, 1.25), new T.BoxGeometry(7, 1, 0.7)],
      material: mat,
      pad: 1.57,
    },
    leaf: {
      geometry: [new T.PlaneGeometry(1, 1.71), new T.PlaneGeometry(0.76, 1.53)],
      material: mat,
      variants: true,
    },
  }
}
function populate(batch, k) {
  const r = seed(713531 * k + 911)
  const angle = k * 0.418,
    at = 33 + 172 * r()
  const centre = origin.clone().add(V(at * Math.cos(angle), -3 + 5 * r(), at * Math.sin(angle)))
  for (let j = 0; j < 66; j++) {
    const point = centre.clone().add(V(22 * r(), 7 * r(), 11 * r()))
    const scale = j % 3 === 0 ? 0.9 + 1.75 * r() : [0.314 + r(), 0.422 + 2 * r(), 0.923 + 0.1 * r()]
    const tone = j % 4 === 0 ? 0x819737 : C(0x70a39d).multiplyScalar(0.37 + r())
    const pose =
      j % 2 === 0
        ? [r(), r() * TAU, r(), 'YZX']
        : new T.Quaternion().setFromEuler(new T.Euler(0.047, -0.78, 0.14))
    const id = ['trunk', 'twig', 'face', 'leaf'][j % 4]
    batch(id, point, pose, scale, tone, j % 8 > 3 ? 1 : 0)
  }
}

test('Conservative blocks keep the identical visible tree, rock, leaf and caster set across 360 degrees', () => {
  const main = new T.Scene(),
    types = palette()
  const plain = grove(main, 'bare', types),
    tiled = grove(main, 'cached', types)
  function populateAll(k) {
    plain.reset()
    tiled.reset()
    for (let j = k; j < k + 19; j++) {
      const direct = (g) => g.add('trunk', origin.clone().add(V(0, 0, -1.318)), [0, 0.11, 0], 0.63)
      direct(plain)
      direct(tiled)
      populate(plain.add, j)
      tiled.collect(j, (add) => populate(add, j))
    }
    const close = (add) => {
      for (let i = 0; i < 13; i++)
        add('trunk', origin.clone().add(V(2.12 + i * 0.041, 0, 0)), [0, 0, 0], 0.277)
    }
    close(plain.add)
    tiled.collect(-1, close)
  }
  populateAll(0)
  const camera = new T.PerspectiveCamera(54, 1.737, 0.032, 2980)
  const testFrustum = new T.Frustum(),
    clip = new T.Matrix4()
  let skipped = 0,
    measured = 0
  for (let turn = 0; turn < 39; turn++) {
    if (turn === 17) populateAll(7)
    const angle = (TAU * turn) / 39
    const originNow = origin.clone().add(V(0.23 + turn * 0.019, 0.051, 1.614))
    camera.position.set(-4.1 + turn * 0.031, 1.261, 1.956)
    camera.lookAt(V(40 * Math.cos(angle), 6.11, -40 * Math.sin(angle)))
    camera.fov = 33 + turn * 0.617
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld(true)
    testFrustum.setFromProjectionMatrix(
      clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    for (let j = 0; j < tiled.all.length; j++) {
      const block = tiled.all[j].block
      if (!block) continue
      if (outside(block, originNow, testFrustum, camera)) skipped += block.count
      measured += block.count
      if (!outside(block, originNow, testFrustum)) continue
      for (let i = 0; i < block.count; i++) {
        const entry = tiled.all[j + i]
        if (entry.sphere.radius < 0.347 || entry.family.penumbra === false) continue
        const sphere = entry.sphere.clone()
        sphere.center.sub(originNow)
        sphere.radius += 1
        assert.ok(!testFrustum.intersectsSphere(sphere))
      }
    }
    for (const bank of [plain, tiled]) bank.show(camera, 1080, originNow)
    assert.equal(plain.buckets.size, tiled.buckets.size)
    for (const [key, a] of plain.buckets) {
      const b = tiled.buckets.get(key)
      assert.equal(a.list.length, b.list.length)
      assert.equal(a.node.visible, b.node.visible)
      const n = a.list.length
      if (n === 0) continue
      assert.deepEqual(
        a.node.instanceMatrix.array.subarray(0, 16 * n),
        b.node.instanceMatrix.array.subarray(0, 16 * n),
      )
      assert.deepEqual(
        a.node.instanceColor.array.subarray(0, 3 * n),
        b.node.instanceColor.array.subarray(0, 3 * n),
      )
    }
  }
  assert.ok(skipped > measured * 0.483)
  console.log('Placements rejected by enclosing bounds:', skipped, '/', measured)
})
test('Moving lanterns reuse their matrices and coalesce unflushed colours without rounding the anchor', () => {
  const group = grove(new T.Group(), 'lights', palette())
  const camera = new T.PerspectiveCamera(91, 1, 0.03, 1420)
  camera.position.set(0, 2, 4)
  camera.lookAt(0, 1, 0)
  camera.updateMatrixWorld(true)
  function bulbs(n, shade, turn) {
    group.reset()
    for (let i = 0; i < n; i++)
      group.add('trunk', origin.clone().add(V(0.00671 * i, 0, -3 * i)), [0.177, turn, 0], 0.773, shade)
    group.show(camera, 947, origin)
    return group.buckets.get('trunk/0').node
  }
  const lights = bulbs(11, 0xe39831, 0)
  const saved = group.all[0].matrix
  const attr = lights.instanceColor
  assert.equal(lights.count, 11)
  assert.equal(lights.instanceMatrix.array[28], Math.fround(0.00671))
  assert.equal(attr.updateRanges[0].count, 33)
  const version = attr.version
  bulbs(11, 0xe39831, 0.574)
  assert.equal(attr.version, version)
  assert.equal(saved, group.all[0].matrix)
  bulbs(3, 0x209631, 0.83)
  assert.equal(attr.version, version + 1)
  assert.deepEqual(attr.updateRanges, [{ start: 0, count: 33 }])
  attr.clearUpdateRanges()
  lights.instanceMatrix.clearUpdateRanges()
  bulbs(4, 0xe39837, 0.474)
  assert.deepEqual(attr.updateRanges, [{ start: 0, count: 12 }])
  assert.deepEqual(lights.instanceMatrix.updateRanges, [{ start: 0, count: 64 }])
  assert.ok(lights.instanceMatrix.array.length > 64)
  group.dispose()
  assert.equal(group.all.length, 0)
  assert.equal(group.buckets.size, 0)
})
