import test from 'node:test'
import assert from 'node:assert/strict'
import { T, V, seed, C } from '../lib/space.js'
import { swellAt, ocean } from '../coast/ocean.js'
import { track } from '../coast/track.js'
import { courseBoats, underway, regatta } from '../venues/regatta.js'
import { hull, flashes, sails } from '../venues/sloop.js'
import { kit } from '../venues/kit.js'
import { locationAt, LEG } from '../race/course.js'
test('Water surface inversion puts keel contacts on the moving mesh even far from the origin', () => {
  const r = seed(6886)
  let maximum = 0
  for (let i = 0; i < 900; i++) {
    const x = (r() - 0.1) * 444512,
      z = r() * 3811
    const t = r() * 18540
    const energy = 1.441 * r()
    const range = r() * 338
    const { u, v, h, dx, dz } = swellAt(x, z, t, energy, range)
    const check = swellAt(x, z, t, energy, range, 9)
    maximum = Math.max(maximum, Math.hypot(x - u - dx, z - v - dz), Math.abs(h - check.h))
  }
  assert.ok(maximum < 0.029, 'residual ' + maximum)
})
test('Each racing sail, pennant and hull forms a continuous, finite indexed model', () => {
  for (const g of [hull(), hull(false), sails(), sails(false), flashes()]) {
    const a = g.attributes
    for (const q of Object.values(a)) assert.ok(q.array.every(Number.isFinite))
    assert.equal(a.normal.count, a.position.count)
    assert.ok(g.index.array.every((i) => i < a.position.count))
    assert.ok(g.boundingBox.max.y > 14)
    assert.ok(g.boundingSphere.radius < 13)
  }
  const sample = kit('Check')
  sample.box(0x543bda, 0, 0, 0, 1, 2, 3)
  sample.post(0xa69921, [0, 0, 0], [0, 5, 0], 0.4)
  const color = sample.build().attributes.color
  assert.ok(Math.abs(C(0x543bda).g - color.getY(0)) < 1e-6)
  assert.ok(Math.abs(C(0xa69921).g - color.getY(color.count - 1)) < 1e-6)
})
test('Regatta tacks stay in the channel, with no onscreen teleport when the shore streams', () => {
  for (let tile = 50; tile < 100; tile++) {
    const boats = courseBoats(tile)
    assert.deepEqual(boats, courseBoats(tile))
    assert.ok(boats.length >= 3)
    const origin = track(tile * 384).origin
    for (let t = 0; t <= 240; t += 7.27) {
      const values = boats.map((b) => underway(b, t, origin, 1.132))
      for (let i = 0; i < boats.length; i++) {
        const p = values[i],
          q = underway(boats[i], t + 1 / 120, origin, 1.132)
        assert.ok(p.pos.distanceTo(q.pos) < 0.065)
        const depth = track(p.s).origin.z - p.pos.z
        assert.ok(depth > 48 && depth < 185)
        for (const other of values.slice(i + 1)) assert.ok(other.pos.distanceTo(p.pos) > 14)
      }
    }
  }
})
test('Reflected sails and bow waves use identical survey coordinates after large progress jumps', () => {
  const scene = new T.Scene()
  const water = ocean(scene, { sky: {}, current: { fog: 0xffffff } })
  const fleet = regatta(scene, water)
  const camera = new T.PerspectiveCamera(69, 1.78, 0.033, 2300)
  for (const d of [0, 16, 1747, LEG + 7711, LEG + 8811, 9 * LEG + 238, 21 * LEG + 200, 0]) {
    const base = track(d)
    const cfg = locationAt(d)
    camera.lookAt(V(77, -14, -94))
    camera.updateMatrixWorld(true)
    const s = { d, clock: d / 21.29 }
    fleet.update(s, base, cfg, camera, 1080)
    water.move(s.clock, base, cfg)
    const n = water.uniforms.wakeCount.value
    const boats = fleet.equipment.all.filter((k) => k.id === 'boat')
    assert.ok(n >= 0 && n <= 5)
    if (d === 0 || cfg.route.kind === 'regatta') assert.ok(n > 0)
    for (const a of water.uniforms.wakes.value.slice(0, n)) {
      assert.ok(
        boats.some(
          (b) => Math.hypot(b.position.x - base.origin.x - a.x, b.position.z - base.origin.z - a.y) < 1e-7,
        ),
      )
    }
  }
})
