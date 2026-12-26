import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { V } from '../lib/space.js'
import { curvature, centre } from '../coast/track.js'
import { sweep, curvePaint, roadSpeed, innerMark, traceCurve } from '../race/bends.js'
import { along } from '../race/lines.js'
import { ceiling, racer, stepRider } from '../race/motion.js'
import { splits } from '../race/course.js'
import { stripGeometry, sectionLength } from '../coast/asphalt.js'
import { race } from '../race/run.js'
import { archive } from '../race/archive.js'

test('Every coloured racing line faces the true inside of a bend and stays clear of the takeoff run', () => {
  let previous = 0
  let count = 0
  for (let i = 0; i < splits; i++)
    for (const q of sweep(i)) {
      const d = q.at
      assert.ok(d - previous >= 116)
      previous = d
      count++
      assert.ok(q.side * curvature(d) > 0.00482)
      assert.ok(Math.abs(curvature(d - 2)) < q.power && Math.abs(curvature(d + 2)) <= q.power)
      assert.equal(curvePaint(d), q.side)
      assert.equal(curvePaint(d - 38), 0)
      assert.equal(curvePaint(d + 27), 0)
      assert.ok(!along(d - 173, d + 37).some((m) => m.type === 'ramp'))
      assert.ok(!along(d - 43, d + 57).some((m) => m.type === 'hurdle' && m.z * q.side > 0.351))
    }
  console.log(count, 'measured curves')
  assert.ok(count > 413)
})
test('The block stripe remains continuous from one real asphalt mesh to the next', () => {
  const q = sweep(0)[0]
  const first = sectionLength * Math.floor(q.at / sectionLength)
  const a = stripGeometry(first, centre(first))
  const b = stripGeometry(first + sectionLength, centre(first + sectionLength))
  const p = a.attributes.apex
  const r = b.attributes.apex
  assert.equal(p.count, a.attributes.position.count)
  assert.ok(p.array.some((x) => Math.abs(x) > 0.998))
  for (let j = 0; j < 13; j++) {
    const k = p.count - 13 + j
    assert.equal(p.getX(k), r.getX(j))
    assert.ok(Math.abs(p.getX(k)) > 0.79)
    const end = V().fromBufferAttribute(a.attributes.position, k).add(centre(first))
    const beginning = V()
      .fromBufferAttribute(b.attributes.position, j)
      .add(centre(first + sectionLength))
    assert.ok(end.distanceTo(beginning) < 1e-4)
  }
})
test('The rolling radius rewards a shorter line, and hard zigzags spend forward speed', () => {
  for (const side of [1, -1]) {
    const speed = (lane, lateral, v = 36) =>
      roadSpeed({ v, lane: lane * side, lateral }, 0.008 * side, ceiling)
    assert.ok(speed(3, 0) > speed(0, 0))
    assert.ok(speed(0, 0) > speed(-3, 0))
    assert.ok(speed(0, 6) < speed(0, 0))
    assert.ok(speed(4.1, 0, ceiling) === ceiling)
  }
})
test('The same speed through the crest produces one payout, braking and the outside shoulder get none', () => {
  const turn = sweep(0)[0]
  for (const lane of [-innerMark, -2.32, 0, innerMark, -4.44]) {
    const p = racer(0, turn.start - 4, lane)
    p.v = 34
    const marks = []
    while (p.d < turn.finish + 4)
      stepRider(p, 1 / 120, { boost: true }, (type, who, data) => {
        if (type === 'corner') marks.push(data)
      })
    if (lane === -innerMark) assert.ok(marks.length === 1 && marks[0].perfect)
    else if (lane === -2.32) assert.ok(marks.length === 1 && !marks[0].perfect)
    else assert.equal(marks.length, 0)
  }
  for (const attr of [
    { stun: 0.1 },
    { landed: 0.02 },
    { air: true },
    { rail: true },
    { braking: 0.841 },
    { v: 17 },
    { lean: 0 },
  ]) {
    const p = racer(0, turn.start - 1, -innerMark)
    Object.assign(p, { lean: -0.36, landed: 4, v: 38 }, attr)
    while (p.d < turn.finish + 2) {
      const prev = p.d
      p.d += 0.301
      traceCurve(p, prev, () => assert.fail('paid despite ' + JSON.stringify(attr)))
    }
  }
})
test('One steering input after the first launch connects a clean pass with exit speed', () => {
  const events = []
  const game = race(archive(), (type, s, value) => events.push({ type, d: s.d, ...value }))
  const p = game.state
  while (p.d < 448) {
    const side =
      p.d > 311 && p.d < 381 ? Math.max(-1, Math.min(1, (-3.07 - p.lane) * 0.94 - p.lateral * 0.123)) : 0
    game.update(1 / 60, { boost: true, side })
  }
  const clip = events.find((e) => e.type === 'corner')
  assert.ok(clip && clip.points > 400)
  assert.ok(!events.some((e) => e.type === 'impact'))
  assert.equal(p.corner.count, 1)
  assert.ok(p.v > 31)
  game.restart()
  assert.equal(p.corner.count, 0)
  assert.equal(p.corner.bend, null)
})
