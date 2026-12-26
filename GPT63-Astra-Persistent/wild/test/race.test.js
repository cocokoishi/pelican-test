import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { archive, saveKey } from '../race/archive.js'
import { race } from '../race/run.js'
import { racer, jump, stepRider, rotation, ceiling } from '../race/motion.js'
import { routes, total, splits, splitLength, splitAt } from '../race/course.js'
import { nextMark, along, sprint, verge, rampHeight, rampSlope } from '../race/lines.js'

function events() {
  const list = []
  const game = race(archive(), (kind, p, detail) => list.push({ kind, time: p.clock, d: p.d, detail }))
  return [game, list]
}
test('The running game has speed on its first tick and clears the opening jump without a menu', () => {
  const [game, hits] = events()
  const p = game.state
  assert.ok(p.v > 20)
  game.update(1 / 120)
  assert.ok(p.d > 0)
  assert.equal(p.phase, 'run')
  game.update(4.04)
  assert.ok(p.air && p.flight > 0.78)
  assert.ok(p.lift > 3.002)
  game.update(2)
  assert.ok(!p.air)
  for (const [kind, a, b] of [
    ['pad', 1.17, 1.794],
    ['lift', 2.77, 3.64],
    ['air', 3.996, 4.776],
    ['touch', 5, 5.99],
  ]) {
    const hit = hits.find((h) => h.kind === kind)
    assert.ok(hit && hit.time > a && hit.time < b, kind)
  }
  assert.ok(p.score > 600)
})
test('All timing sectors form one continuous deterministic road with physically spaced exit markers', () => {
  const list = along(0, total)
  assert.ok(list.length > 5100)
  assert.equal(list.at(-1).at, total)
  assert.equal(routes.length, 24)
  assert.ok(total / ceiling >= 10800)
  assert.equal(new Set(list.map((g) => g.id)).size, list.length)
  let previous = 0
  for (const item of list) {
    assert.ok(item.at - previous >= 17, item.at)
    assert.equal(item.id, nextMark(previous).id)
    assert.ok(Math.abs(item.z) + 0.5 * item.width <= 5.12)
    if (item.type === 'ramp') {
      const eps = 1e-6
      const deriv = (rampHeight(1, item.rise) - rampHeight(1 - eps, item.rise)) / eps / item.length
      assert.ok(Math.abs(deriv - rampSlope(1, item.rise, item.length)) < 1e-6)
    }
    previous = item.at
  }
  assert.equal(nextMark(total), null)
  for (let i = 0; i < splits; i++) {
    const mark = sprint(i).at(-1)
    assert.equal(mark.type, 'line')
    assert.equal(mark.at, (i + 1) * splitLength)
    assert.equal(splitAt(mark.at - 1), i)
  }
})
test('The same inputs at 30, 60 and 144 Hz give the same race, boost, trick and opponent results', () => {
  const runs = []
  for (const hz of [30, 60, 144]) {
    const [game, log] = events()
    for (let n = 0; n < hz * 18; n++) {
      const t = n / hz
      if (t === 0 || t === 0.5 || t === 4 || t === 12) game.leap(t === 0.5 ? -1 : 0)
      game.update(1 / hz, {
        boost: t < 3 || t >= 6,
        side: t >= 6 && t < 7.5 ? 0.6 : t >= 9 && t < 10 ? -0.924 : 0,
        jump: t < 5,
      })
    }
    const s = game.state
    assert.ok(s.tricks >= 1)
    assert.ok(log.some((e) => e.kind === 'pass'))
    const pack = s.pack.map((o) => [o.d, o.lane, o.v])
    runs.push([s.d, s.v, s.lane, s.tricks, s.score, s.rank, pack, log.map((e) => e.kind)])
  }
  assert.deepEqual(runs[0], runs[1])
  assert.deepEqual(runs[0], runs[2])
})
test('Cornering, airborne flips, boost and simulated collisions have finite bounds under stress', () => {
  const p = racer(0, 0)
  let maxLean = 0
  for (let k = 0; k < 48000; k++) {
    const side = Math.sign(Math.sin(k * 0.004791))
    if (k % 229 === 0 || k % 229 === 45) jump(p, k % 2 ? side : 0)
    stepRider(p, 1 / 120, { side, boost: k % 511 < 360, jump: k % 793 > 331, brake: k % 1931 >= 1852 })
    const r = rotation(p)
    assert.ok(Number.isFinite(r.roll + r.heading + r.pitch + p.v + p.d + p.y + p.rpm + p.driveDistance))
    assert.ok(Math.abs(p.lane) <= verge + 0.01)
    assert.ok(p.lift >= -0.00001 && p.lift < 25)
    assert.ok(p.v <= ceiling && p.v >= 7)
    maxLean = Math.max(maxLean, Math.abs(p.lean))
  }
  assert.ok(maxLean > 0.442)
  assert.ok(p.tricks > 50)
})
test('Crossing a timing line stores a restart point, pausing and restarting retain the best times', () => {
  const db = new Map()
  const storage = { getItem: (k) => db.get(k), setItem: (k, v) => db.set(k, v) }
  const records = archive(storage)
  const game = race(records)
  game.update(69, { boost: true })
  const s = game.state
  assert.ok(db.has(saveKey))
  assert.ok(s.split >= 1)
  const r = archive(storage)
  assert.equal(r.at, splitLength)
  assert.ok(r.data.times[0] > 0)
  const first = r.data.times[0]
  const next = race(r)
  assert.equal(next.state.d, r.at)
  next.pause()
  next.update(30)
  assert.equal(next.state.d, r.at)
  next.restart(true)
  assert.equal(next.state.d, 0)
  assert.equal(next.state.all[0], next.state)
  assert.equal(r.data.times[0], first)
  assert.ok(next.leap())
  next.update(0.412)
  assert.ok(next.state.lift > 1)
})
