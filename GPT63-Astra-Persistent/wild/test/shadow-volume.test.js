import { test } from 'node:test'
import assert from 'node:assert/strict'
import { T, V, seed, TAU } from '../lib/space.js'
import { grove } from '../coast/instances.js'
import { casterView, shadowVolume, partitionCasters } from '../coast/shadow-volume.js'

function sunlight(scene) {
  const light = new T.DirectionalLight(0xffdfbc)
  Object.assign(light.shadow.camera, { left: -3.05, right: 3.05, top: 2.7, bottom: -2.7, near: 0.1, far: 61 })
  light.shadow.camera.updateProjectionMatrix()
  scene.add(light, light.target)
  return light
}
test('The original shadow frustum sees exactly the same silhouettes at every rider altitude', () => {
  const root = new T.Scene()
  const light = sunlight(root)
  const camera = new T.PerspectiveCamera(82, 1.78, 0.05, 650)
  const plain = new T.PerspectiveCamera(82, 1.78, 0.05, 650)
  const origin = V(457001.21, 18.17, -27771.788)
  const material = new T.MeshStandardMaterial()
  const geometry = new T.BoxGeometry(0.567, 2.94, 0.86)
  geometry.translate(0.17, 1.47, -0.133)
  const objects = { plant: { material, geometry: [geometry], cast: true, pad: 0.1 } }
  const bank = grove(root, 'partial', objects),
    reference = grove(root, 'all', objects)
  const random = seed(174778)
  for (let j = 0; j < 870; j++) {
    const position = origin.clone().add(V(-8 + 77 * random(), -1.47 + 4.83 * random(), -21 + 42 * random()))
    const rotation = [0.47 * random(), TAU * random(), 0.11 * random()]
    const scale = V(0.13 + random(), 0.16 + 2 * random(), 0.8 + random())
    const color = Math.floor(0xffffff * random())
    for (const g of [bank, reference]) g.add('plant', position, rotation, scale, color)
  }
  const visible = (batch) => batch.list.map((i) => i.position.x).sort()
  for (const cam of [camera, plain]) {
    cam.position.set(-4.71, 1.96, 0)
    cam.lookAt(31, 0.87, 3.5)
    cam.updateMatrixWorld(true)
  }
  reference.show(plain, 1270, origin)
  const expected = reference.buckets.get('plant/0')
  assert.ok(expected.list.length > 290)
  assert.equal(casterView(plain), undefined)
  let original = 0,
    submitted = 0
  for (let i = 0; i < 29; i++) {
    const angle = (i * TAU) / 29
    light.target.position.set(0, 0.91 + 11.9 * Math.abs(Math.sin(2 * angle)), 0)
    light.position.copy(light.target.position).add(
      V(Math.cos(angle), 0.106 + i * 0.023, Math.sin(angle))
        .normalize()
        .multiplyScalar(26),
    )
    const lightSpace = shadowVolume(camera, light)
    bank.show(camera, 1270, origin)
    const bin = bank.buckets.get('plant/0'),
      node = bin.node
    assert.deepEqual(visible(bin), visible(expected))
    assert.equal(bin.list.length, node.count)
    node.onBeforeShadow(null, node, camera, lightSpace.camera)
    assert.equal(node.count, bin.casterCount)
    assert.equal(node.castShadow, node.count > 0)
    original += bin.list.length
    submitted += node.count
    const v = V()
    for (let j = 0; j < bin.list.length; j++) {
      const p = bin.list[j]
      const matrix = new T.Matrix4()
      node.getMatrixAt(j, matrix)
      assert.ok(v.setFromMatrixPosition(matrix).distanceTo(p.position.clone().sub(origin)) < 0.00001)
      const c = node.instanceColor
      assert.equal(c.getX(j), Math.fround(p.color.r))
      if (j < node.count) continue
      const meshBounds = geometry.boundingSphere.clone().applyMatrix4(matrix)
      assert.equal(lightSpace.getFrustum().intersectsSphere(meshBounds), false)
    }
    node.onAfterShadow()
    assert.equal(node.count, expected.list.length)
    node.onBeforeShadow(null, node, camera, plain)
    assert.equal(node.count, expected.list.length)
    node.onAfterShadow()
  }
  console.log('Local shadow instances before and after', original, submitted)
  assert.ok(submitted > 0 && submitted < original * 0.27)
})
test('Animated depth materials leave room for wind and transparent order is untouched', () => {
  const light = sunlight(new T.Scene()),
    camera = new T.PerspectiveCamera()
  light.position.set(0, 0, 26)
  const view = shadowVolume(camera, light)
  const g = new T.BoxGeometry(0.3, 1, 0.17)
  g.translate(0, 0.5, 0)
  const family = { material: new T.MeshStandardMaterial() }
  const item = { matrix: new T.Matrix4().makeTranslation(3.86, 0, 0) }
  assert.equal(partitionCasters([item], g, family, V(), view), 0)
  assert.equal(partitionCasters([item], g, { ...family, shadowSway: 1.046 }, V(), view), 1)
  family.material.transparent = true
  assert.equal(partitionCasters([item], g, family, V(), view), 1)
})
