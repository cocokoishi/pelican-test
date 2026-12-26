import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { race } from '../race/run.js'
import { archive } from '../race/archive.js'
import { total, splits } from '../race/course.js'
import { nextMark } from '../race/lines.js'
import { finishDuration, filmTime } from '../race/runout.js'
import { roadPose } from '../coast/track.js'
import { chase } from '../film/chase.js'
import { tourTime, gain, splitMargin } from '../ui/standings.js'
function approach(gap = 0.72) {
  const db = archive()
  db.data.checkpoint = splits - 1
  db.data.results = Array.from({ length: splits - 1 }, () => ({
    rank: 1,
    seconds: 49.386,
    winner: 0,
    points: 4401,
    gap: 0.38,
  }))
  db.data.medals = splits - 1
  const signals = []
  const game = race(db, (type, s, extra) => signals.push({ type, extra }))
  const s = game.state
  for (const p of s.all) {
    p.d = total - 0.128 - [0, gap, 16, 7.33][p.id]
    p.lane = [0, -2.63, 2.53, 1.47][p.id]
    p.next = nextMark(p.d)
    p.clock = 44.143
    p.v = 34
  }
  return { db, game, s, signals }
}
test('The post-line run keeps the result and tyre clocks independent of the camera', () => {
  const motions = []
  for (const hz of [30, 60, 144]) {
    const { game, s, signals, db } = approach(0.862)
    game.update(1 / 120)
    assert.equal(s.phase, 'finish')
    assert.equal(s.d, total)
    assert.equal(s.rank, 1)
    assert.ok(game.celebrating)
    assert.ok(game.frame.titleWon)
    const start = [s.clock, s.lineTime, s.score, s.odometer, s.driveDistance, s.d, s.v, s.lane]
    const rig = chase()
    const p = game.frame
    let prev = p.d
    for (let n = 0; n < hz * 4; n++) {
      game.update(1 / hz, { boost: true, side: 1 })
      assert.ok(p.d >= prev && p.d - prev < 1.21)
      prev = p.d
      const frame = rig.pose(p, roadPose(p.d, p.lane), 1440, 900)
      assert.ok(frame.camera.matrixWorld.elements.every(Number.isFinite))
      assert.ok(frame.camera.position.y > 0.1)
      assert.ok(frame.focus > 0.27)
    }
    assert.ok(!game.celebrating)
    assert.equal(s.latest.gap, db.data.previous.results.at(-1).gap)
    assert.ok(s.latest.gap > 0 && s.latest.gap < 0.039)
    assert.ok(p.salute > 0.94)
    assert.ok(p.d > total + 24 && p.d < total + 53)
    assert.ok(p.v < s.v && p.odometer > s.odometer)
    assert.equal(p.arrival, finishDuration)
    assert.equal(p.runout, Math.floor(filmTime(finishDuration) * 120) / 120)
    assert.deepEqual(start, [s.clock, s.lineTime, s.score, s.odometer, s.driveDistance, s.d, s.v, s.lane])
    const count = (t) => signals.filter((event) => event.type === t).length
    assert.equal(count('finish'), 1)
    assert.equal(count('report'), 1)
    assert.equal(count('line'), 1)
    assert.equal(count('photo'), 1)
    motions.push([p.d, p.v, p.lane, p.clock, p.odometer, p.driveDistance, p.salute, p.pack.map((q) => q.d)])
    game.restart(true)
    assert.equal(game.frame, s)
    assert.ok(!game.celebrating)
    assert.equal(s.d, 0)
    assert.equal(db.data.titles, 1)
  }
  assert.deepEqual(motions[0], motions[1])
  assert.deepEqual(motions[1], motions[2])
})
test('Skipping the tracking shot produces the same finish photo and exactly one result sheet', () => {
  const full = approach(),
    fast = approach()
  for (const { game } of [full, fast]) game.update(1 / 120)
  full.game.update(7)
  fast.game.update(0.427)
  fast.game.skip()
  fast.game.skip()
  assert.equal(fast.game.frame.d, full.game.frame.d)
  assert.equal(fast.game.frame.odometer, full.game.frame.odometer)
  assert.equal(fast.signals.filter((e) => e.type === 'report').length, 1)
  assert.ok(!fast.game.celebrating)
})
test('The line winner continues to roll when the yellow bib comes across behind', () => {
  const { s, game } = approach()
  s.d = total - 32
  game.update(0.61)
  assert.equal(s.phase, 'run')
  assert.ok(s.pack[0].d > total + 12)
  const time = s.pack[0].lineTime
  game.update(2)
  assert.equal(s.phase, 'finish')
  assert.equal(s.latest.winner, 1)
  assert.equal(s.rank, 4)
  assert.equal(s.pack[0].lineTime, time)
  assert.equal(s.cup.rider.place, 1)
  assert.ok(game.frame.titleWon)
})
test('Hour codes, very small photo margins and gains use readable precision', () => {
  assert.equal(tourTime(3600), '1:00:00.0')
  assert.equal(tourTime(12723.799), '3:32:03.7')
  assert.equal(gain(0.00034), '不足 0.001 秒')
  assert.equal(gain(3601.691), '1 小时 1.7 秒')
  assert.equal(splitMargin({ rank: 1, gap: 0.0002 }), '领先不足 0.001 秒')
  assert.equal(splitMargin({ rank: 2, gap: 0.1834 }), '落后 0.183 秒')
  assert.equal(splitMargin({ rank: 2, gap: null }), '')
})
