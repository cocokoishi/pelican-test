import test from 'node:test'
import { strict as assert } from 'node:assert'
import { race } from '../race/run.js'
import { archive } from '../race/archive.js'
import { ceiling } from '../race/motion.js'
import { timecode, gap, shortScore } from '../ui/guide.js'

test('The pack races continuously and each challenger has an independent line', () => {
  const tour = race(archive())
  const s = tour.state
  const previous = s.pack.map((p) => p.d)
  let chases = 0,
    moves = 0,
    near = 0
  const marks = new Set()
  for (let n = 0; n < 1644; n++) {
    tour.update(1 / 30, { boost: true })
    for (let i = 0; i < s.pack.length; i++) {
      const rider = s.pack[i]
      const travel = rider.d - previous[i]
      assert.ok(travel <= ceiling / 30 + 0.00001 && travel > 0)
      previous[i] = rider.d
      if (i === 0 && rider.draft > 0.31) chases++
      if (i === 1 && rider.spin) moves++
    }
    if (s.pack.some((other) => Math.abs(other.d - s.d) < 17)) near++
    marks.add(s.rank)
  }
  assert.ok(moves > 0)
  assert.ok(chases > 0)
  assert.equal(marks.size, 4)
  assert.ok(near > 500)
  assert.ok(s.split >= 1)
})
test('Lead display handles a dead heat, minutes, sub-second boundaries and long scores', () => {
  const p = { d: 111.1, pack: [{ d: 127.86 }, { d: 116.8 }, { d: 113 }] }
  assert.equal(gap(p), '落后 16.8 m')
  p.d = 127.8
  assert.equal(gap(p), '并排冲刺')
  p.d = 131.99
  assert.equal(gap(p), '领先 4.1 m')
  assert.equal(timecode(59.99), '0:59.9')
  assert.equal(timecode(59.9999999999), '1:00.0')
  assert.equal(timecode(106.4), '1:46.4')
  assert.equal(shortScore(1993725, true), '199.4万')
  assert.equal(shortScore(1993725, false), '1,993,725')
})
