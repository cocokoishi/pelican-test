import test from 'node:test'
import assert from 'node:assert/strict'
import { wheelprints, lengthMetres } from '../coast/wheelprints.js'
import { axle } from '../cycle/fit.js'
import { racer, fieldSize } from '../race/motion.js'
import { wrap } from '../lib/space.js'

function values(ink, id, d) {
  const k = 4 * (id * 2 * lengthMetres + wrap(Math.floor(2 * d), 2 * lengthMetres))
  return Array.from(ink.image.data.subarray(k, k + 4))
}
function ride(hz) {
  const p = Array.from({ length: fieldSize }, (_, k) => racer(k, 0))
  const prints = wheelprints()
  for (let j = 0; j <= hz * 3; j++) {
    const seconds = j / hz
    for (const rider of p) {
      rider.d = 342 + axle + 30 * seconds
      rider.lane = (rider.id - 1.5) * 1.631 + 0.643 * seconds
      rider.slide = rider.id === 3 ? 0.74 : 0
      rider.air = rider.id === 1 && seconds >= 1.59 && seconds < 2.12
    }
    prints.draw(p, seconds)
  }
  return { prints, riders: p }
}
test('Four disjoint contact tracks cross the texture seam, record braking and leave a clean gap during flight', () => {
  const { prints, riders } = ride(30)
  const { ink } = prints
  for (const d of [366, 383.5, 384, 384.5, 390.5, 403, 409]) {
    const t = (d - 342) / 30
    for (let id = 0; id < 4; id++) {
      const [lane, weight, stamp, brake] = values(ink, id, d)
      assert.ok(Math.abs(t - stamp) < 1e-4)
      assert.ok(Math.abs(lane - ((id - 1.5) * 1.631 + 0.643 * t)) < 1e-4)
      if (t > 1.64 && t < 2.08 && id === 1) assert.equal(weight, 0)
      else if (id !== 1 || t < 1.55 || t > 2.19) assert.equal(weight, 1)
      assert.equal(brake > 0.67, id === 3)
    }
  }
  const again = ink.version
  prints.draw(riders, 3)
  assert.equal(ink.version, again)
  for (const p of riders) p.d = 1622
  prints.draw(riders, 0)
  assert.deepEqual(values(ink, 0, 383), [0, 0, 0, 0])
})
test('Replaying a line at 20 and 144 presentation frames per second gives the same ground path', () => {
  const fast = ride(144).prints
  const slow = ride(20).prints
  for (let d = 343; d < 432; d += 0.5) {
    const a = values(fast.ink, 3, d)
    const b = values(slow.ink, 3, d)
    assert.ok(a.every((x, k) => Math.abs(b[k] - x) < 1e-5))
  }
})
