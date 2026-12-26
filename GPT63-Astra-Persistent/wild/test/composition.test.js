import test from 'node:test'
import assert from 'node:assert/strict'
import { T, V } from '../lib/space.js'
import { race } from '../race/run.js'
import { archive } from '../race/archive.js'
import { positionRider } from '../race/entrants.js'
import { roadPose } from '../coast/track.js'
import { markers } from '../race/markers.js'
import { chase } from '../film/chase.js'
import { breach, settle } from '../venues/humpback.js'

const anchors = [
  [-0.557, 0, 0],
  [0.556, 0, 0],
  [0.919, 0.343, 0],
  [-0.953, 0.343, 0],
  [0.009, 1.802, 0],
  [0.941, 1.429, 0],
  [-0.892, 0.953, 0],
]
test('The dolly, chase, launch and landing keep the beak and both contact patches clear of the dashboard', () => {
  const tour = race(archive())
  const s = tour.state
  const hero = new T.Group()
  const sizes = [
    [1440, 900],
    [1920, 1080],
    [390, 844],
    [3440, 1440],
    [870, 880],
  ]
  const cameras = sizes.map(() => chase())
  for (let j = 0; j < 360; j++) {
    tour.update(1 / 36)
    const bank = roadPose(s.d, s.lane)
    positionRider(hero, s, bank, bank.origin)
    for (let i = 0; i < sizes.length; i++) {
      const [w, h] = sizes[i]
      const { camera } = cameras[i].pose(s, bank, w, h)
      const future = s.next
      if (s.clock >= 2.094 && s.clock < 2.81 && future.type === 'ramp') {
        const at = roadPose(future.at)
        const lift = at.origin.sub(bank.origin).project(camera)
        assert.ok(Math.abs(lift.x) < 0.79 && Math.abs(lift.y) < 0.742, 'Ramp stays on screen')
      }
      for (const a of anchors) {
        const v = hero.localToWorld(V(...a)).project(camera)
        const right = 0.5 + 0.5 * v.x,
          down = 0.5 - 0.5 * v.y
        const why = [j, s.clock, w, a.join(), right, down].join(' ')
        assert.ok(right > 0.018 && right < 0.982, why)
        assert.ok(down > 0.071 && down < (w / h < 0.83 ? 0.866 : 0.892), why)
      }
    }
  }
})
test('Course markers stream in both directions and the breach follows its own clock', () => {
  const scene = new T.Scene(),
    tour = race(archive()),
    s = tour.state
  const course = markers(scene)
  const cetacean = breach(scene)
  const inspected = new WeakSet()
  let peak = -40,
    seaTime = 0
  for (let i = 0; i < 93; i++) {
    tour.update(0.091)
    const bank = roadPose(s.d, s.lane)
    course.update(s, bank.origin)
    assert.ok(course.active.size > 1 && course.active.size < 14)
    const ripple = cetacean.update(s, bank)
    if (ripple.w > 0.5) seaTime++
    if (cetacean.pool.visible) {
      peak = Math.max(peak, settle(ripple.z).y)
    }
    scene.updateMatrixWorld(true)
    scene.traverseVisible((node) => {
      if (!node.isMesh) return
      const g = node.geometry
      if (inspected.has(g)) return
      inspected.add(g)
      if (!g.boundingSphere) g.computeBoundingSphere()
      assert.ok(Number.isFinite(g.boundingSphere.radius), node.name)
      assert.ok(g.index?.array.every((x) => x < g.attributes.position.count) ?? true)
    })
  }
  assert.ok(peak > 5.68 && seaTime > 13)
  tour.restart()
  course.update(s, roadPose(0).origin)
  const next = [...course.active.values()].find((obj) => obj.item.id === s.next.id)
  assert.ok(next && next.item.type === 'pad')
  const frame = cetacean.update(s, roadPose(0))
  assert.equal(frame.w, 0)
})
