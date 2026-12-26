import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { T, V } from '../lib/space.js'
import { podAt, launchPod, dolphinPose, porpoising } from '../venues/pod.js'
import { dolphinMesh, flexTail } from '../venues/dolphin.js'
import { reservedWater } from '../venues/survey.js'
import { emergence } from '../venues/humpback.js'
import { nearestCrossing } from '../venues/viaduct.js'
import { locationAt, splits } from '../race/course.js'
import { roadPose } from '../coast/track.js'
import { swellAt } from '../coast/ocean.js'
test('Flukes deform with the trunk while the rostrum, blowhole and eyes remain rigid', () => {
  const g = dolphinMesh()
  assert.ok(g.index.count > 25000)
  assert.equal(g.morphAttributes.position.length, 2)
  assert.equal(g.morphAttributes.normal.length, 2)
  const v = V(),
    p = V()
  let span = 0
  for (const [index, attr] of g.morphAttributes.position.entries()) {
    assert.equal(attr.count, g.attributes.position.count)
    const q = g.morphAttributes.normal[index]
    assert.ok(q.array.every(Number.isFinite))
    for (let i = 0; i < attr.count; i++) {
      v.fromBufferAttribute(g.attributes.position, i)
      p.fromBufferAttribute(attr, i)
      if (v.x > 0.732) assert.ok(p.distanceTo(v) < 0.000001)
      if (v.x < -1.5) span = Math.max(span, Math.abs(v.y - p.y))
      assert.ok(p.distanceTo(flexTail(v, index === 0 ? -1 : 1)) < 0.000001)
    }
  }
  assert.ok(span > 0.477 && span < 0.76)
  for (const f of [-1, -0.68, 0, 0.44, 1]) {
    const b = flexTail(V(-1.396, 0, 0.052), f)
    const a = flexTail(V(-1.398, 0, 0.052), f)
    assert.ok(Math.abs(a.distanceTo(b) - 0.002) < 0.000013)
  }
})
test('Every dolphin clears the pier, launches and re-enters on the actual dynamic water, and obeys gravity', () => {
  let individuals = 0,
    schools = 0
  for (let i = 0; i < splits; i++) {
    const site = podAt(i)
    if (!site) continue
    schools++
    const aim = site.at + 41.67
    assert.ok(!reservedWater(aim))
    assert.ok(Math.abs((nearestCrossing(aim)?.at ?? -1e4) - aim) > 78)
    if (emergence(i)) assert.ok(Math.abs(emergence(i).at - site.at) >= 284)
    const energy = locationAt(aim).energy
    for (const epoch of [12.129, 211.3132, 7169.317]) {
      const swimming = launchPod(site, epoch, energy)
      assert.ok(swimming.length >= 4 && swimming.length <= 6)
      for (const b of swimming) {
        if (epoch < 15) individuals++
        for (const [p, t] of [
          [b.first, -b.start],
          [b.last, b.exit],
        ]) {
          const expected = swellAt(p.x, p.z, b.epoch + t, energy, 38).h
          assert.ok(
            Math.abs(p.y - expected) < 0.00014,
            'waterline ' + i + ' / ' + b.j + ' ' + p.y + ' ' + expected,
          )
          const pos = dolphinPose(b, b.epoch + t)
          assert.ok(pos.visible && pos.p.distanceTo(p) < 0.000002)
        }
        const peak = dolphinPose(b, b.epoch)
        assert.ok(peak.p.y > b.first.y + 1.16)
        const left = dolphinPose(b, b.epoch - 0.1)
        const right = dolphinPose(b, b.epoch + 0.1)
        const acc = (left.p.y - 2 * peak.p.y + right.p.y) / 0.01
        assert.ok(Math.abs(acc + 9.81) < 0.0001)
        assert.ok(left.pitch > 0 && right.pitch < 0)
        for (const x of swimming) {
          if (x === b) continue
          const dist = peak.p.distanceTo(dolphinPose(x, b.epoch).p)
          assert.ok(dist > 2.731)
        }
      }
    }
  }
  assert.ok(individuals > 310 && schools >= 72)
  console.log(schools, 'pods', individuals, 'dolphins')
})
test('A pod uses its own clock, does not move when paused, and never leaves foam at an old origin', () => {
  const sea = {
    uniforms: {
      splashMarks: { value: Array.from({ length: 12 }, () => new T.Vector4()) },
      splashCount: { value: 0 },
    },
  }
  const ocean = porpoising(new T.Scene(), sea)
  const frame = { clock: 321.33, v: 36, d: podAt(0).at }
  const update = () => ocean.update(frame, roadPose(frame.d), locationAt(frame.d))
  const a = update()
  assert.ok(ocean.root.visible)
  assert.ok(sea.uniforms.splashCount.value >= 3 && sea.uniforms.splashCount.value <= 12)
  const before = ocean.bodies.map((m) => m.position.toArray())
  assert.deepEqual(update(), a)
  assert.deepEqual(
    ocean.bodies.map((m) => m.position.toArray()),
    before,
  )
  frame.clock += 0.17
  frame.v = 12
  frame.d += 2
  const b = update()
  assert.ok(Math.abs(b.age - a.age - 0.17) < 0.00001)
  frame.d = 0
  frame.clock = 0.16
  update()
  assert.equal(sea.uniforms.splashCount.value, 0)
  assert.ok(!ocean.root.visible)
})
