import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { race } from '../race/run.js'
import { archive, saveKey } from '../race/archive.js'
import { readSeries, raceTiming, classification } from '../race/league.js'
import { sprint } from '../race/lines.js'
import { splits, splitLength, total } from '../race/course.js'

const ledger = (length, winner = 0) =>
  Array.from({ length }, (_, k) => ({
    seconds: 41.624 + 0.33 * (k % 17),
    points: 83317,
    rank: winner ? 4 : 1,
    winner,
    gap: 0.417,
  }))
function memory(data) {
  const db = new Map()
  if (data) db.set(saveKey, JSON.stringify({ version: 1, ...data }))
  return { setItem: (k, v) => db.set(k, v), getItem: (k) => db.get(k) }
}

test('Countback uses the most recent line win and keeps jointly unplaced riders even', () => {
  const inputs = [1, 2, 1, 0, 3, 0].map((winner, i) => ({ ...ledger(1, winner)[0], seconds: 42 + i }))
  const board = classification(inputs)
  assert.equal(board.rider.wins, 2)
  assert.equal(board.rider.place, 1)
  assert.deepEqual(
    board.table.map((q) => q.id),
    [0, 1, 3, 2],
  )
  assert.equal(board.seconds, 267)
  assert.ok(!board.complete)
  const tie = classification(ledger(1, 1))
  assert.deepEqual(
    tie.table.map((q) => q.place),
    [1, 2, 2, 2],
  )
  const old = classification([...new Array(98).fill(null), ...inputs])
  assert.equal(old.count, 6)
  assert.equal(old.seconds, 267)
  assert.equal(old.rider.wins, 2)
})
test('Each rider triggers a transponder, a winner cannot lose a stage to a later arrival', () => {
  const entries = []
  const track = raceTiming(entries)
  track.arrival(1600, 1, 42.4836)
  track.arrival(1600, 2, 42.47293)
  track.arrival(3200, 1, 87.426)
  const first = track.player(0, 1600, 47.993, 3, 47.993, 4720, [])
  assert.equal(first.winner, 2)
  assert.ok(Math.abs(first.gap - 5.52007) < 0.00001)
  const second = track.player(1, 3200, 91.244, 2, 43.251, 3321, [])
  assert.equal(second.winner, 1)
  const third = track.player(2, 4800, 123.1, 1, 31.856, 19701, [])
  assert.equal(third.gap, null)
  const closest = track.arrival(4800, 3, 123.11134)
  assert.equal(closest.index, 2)
  assert.ok(Math.abs(third.gap - 0.01134) < 1e-7)
  assert.equal(track.arrival(4800, 1, 125.817), null)
  assert.equal(track.arrival(3200, 2, 127.883), null)
  assert.equal(third.winner, 0)
  assert.equal(entries.length, 3)
})
test('Physical 120 Hz line timing records either wheel on either side of a one-tick photo finish', () => {
  for (const margin of [-0.042, 0.042, -0.811]) {
    const local = memory()
    const book = archive(local)
    const events = []
    const game = race(book, (kind, state, value) => events.push({ kind, value }))
    const s = game.state
    for (const [i, p] of s.all.entries()) {
      p.d = 1599.936 + (i === 1 ? margin : i ? -12 : 0)
      p.v = 32
      p.clock = 43.4
      p.lane = 1.9 * i - 2.84
      p.next = sprint(0).at(-1)
    }
    game.update(1 / 120)
    const before = archive(local)
    const item = before.data.results[0]
    assert.equal(item.rank, margin > 0 ? 2 : 1)
    assert.equal(item.winner, margin > 0 ? 1 : 0)
    game.update(0.25)
    const after = archive(local)
    assert.equal(after.data.results.length, 1)
    const final = after.data.results[0]
    assert.ok(Math.abs(final.gap - Math.abs(s.lineTime - s.pack[0].lineTime)) < 1e-7)
    if (margin < -0.5) assert.ok(events.some((q) => q.kind === 'photo'))
    assert.equal(s.cup.seconds, s.lineTime)
    game.restart()
    assert.equal(s.d, 1600)
    assert.equal(s.results.length, 1)
    assert.equal(s.cup.rider.place, margin > 0 ? 2 : 1)
    assert.deepEqual(s.results[0], final)
    game.restart(true)
    assert.equal(s.results.length, 0)
    assert.equal(s.cup.seconds, 0)
    assert.equal(archive(local).data.times[0], final.seconds)
  }
})
test('The final sheet survives a new race and a second finish cannot erase the faster one', () => {
  let db = memory()
  for (const winner of [0, 1]) {
    const info = archive(db)
    const saved = ledger(splits - 1, winner)
    const oldBest = info.data.fastest
    if (winner) for (const e of saved) e.seconds += 9.93
    Object.assign(info.data, {
      results: saved,
      medals: winner === 0 ? splits - 1 : 0,
      checkpoint: splits - 1,
      score: 98382731,
      peak: 861,
    })
    info.save()
    const book = archive(db)
    const tour = race(book)
    const s = tour.state
    assert.equal(s.d, total - splitLength)
    assert.equal(s.peak, 861)
    tour.update(132, { boost: true })
    assert.equal(s.phase, 'finish')
    assert.equal(s.results.length, splits)
    assert.ok(s.cup.complete)
    assert.equal(s.cup.table[0].id, winner)
    assert.equal(s.cup.rider.place, winner ? (s.latest.winner > 1 ? 3 : 2) : 1)
    const next = archive(db)
    assert.equal(next.data.results.length, 0)
    assert.equal(next.data.previous.results.length, splits)
    assert.equal(next.data.previous.score, s.score)
    assert.equal(next.data.previous.peak, 861)
    assert.equal(next.data.titles, 1)
    assert.equal(next.data.runs, winner + 1)
    assert.equal(next.data.fastest, winner ? oldBest : s.cup.seconds)
    assert.equal(s.earlierBest, oldBest)
    const fresh = race(next)
    assert.equal(fresh.state.d, 0)
    assert.equal(fresh.state.peak, 0)
    assert.deepEqual(next.data.previous.results, s.results)
  }
})
test('An older save has no invented split times, invalid fields cannot claim a real win', () => {
  const book = archive(memory({ checkpoint: 173, times: [37.3], medals: 31, score: 1031011 }))
  assert.equal(book.at, 173 * splitLength)
  assert.equal(book.data.times[0], 37.3)
  assert.equal(book.data.medals, 31)
  assert.equal(book.data.score, 1031011)
  assert.ok(book.data.results.every((x) => x === null))
  const first = ledger(1)[0]
  const records = readSeries(
    [
      {},
      null,
      { ...first, winner: -1 },
      { ...first, seconds: -35 },
      { ...first, rank: 3 },
      { ...first, points: 1e18 },
      first,
    ],
    8,
  )
  assert.equal(records.filter(Boolean).length, 1)
  assert.equal(classification(records).count, 1)
  const failed = archive({
    getItem() {
      throw Error('No storage')
    },
    setItem() {
      throw Error('Quota')
    },
  })
  const game = race(failed)
  game.update(67, { boost: true })
  assert.ok(!failed.canSave && game.state.cup.count > 0)
})
