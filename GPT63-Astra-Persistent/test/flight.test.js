import test from 'node:test'
import assert from 'node:assert/strict'
import { pilot, course, gateAt, gateCount, MAX_SCORE, rank } from '../src/flight/course.js'
import { routes } from '../src/routes.js'

test('Every guided itinerary clears each gate, touches down and earns no player points', () => {
  const distinct = new Set()
  for (const { i } of routes) {
    const p = pilot(i, true),
      s = p.advance(200)
    assert.ok(s.done)
    assert.equal(s.results.length, gateCount)
    assert.equal(s.perfect, gateCount)
    assert.equal(s.score, 0)
    assert.equal(s.z, 0)
    assert.equal(s.y, 0)
    assert.equal(s.spread, 0)
    distinct.add(JSON.stringify(course(i).gates.map((g) => [g.y, g.z])))
  }
  assert.equal(distinct.size, routes.length)
})
test('A steering policy using only arrow-key input can reach gold on all courses', () => {
  for (const { i } of routes) {
    const p = pilot(i),
      s = p.state
    while (!s.done) {
      const next = s.path.gates[s.index]
      const pos = next ? gateAt(next, next.at) : { y: 9, z: 0 }
      const axis = (d) => (Math.abs(d) < 0.17 ? 0 : Math.sign(d))
      p.advance(1 / 30, { y: axis(pos.y - s.alt - s.vy / 8), z: axis(pos.z - s.side - s.vz / 8) })
    }
    assert.equal(rank(s.score), 3, routes[i].name)
    assert.equal(s.score, MAX_SCORE)
  }
})
test('Gate crossings do not depend on frame rate', () => {
  const run = (dt) => {
    const p = pilot(13)
    while (!p.state.done) p.advance(dt)
    return p.state
  }
  const slow = run(0.25),
    fast = run(1 / 144)
  assert.deepEqual(
    slow.results.map((r) => r.pts),
    fast.results.map((r) => r.pts),
  )
  assert.ok(slow.score < 1500)
  assert.equal(slow.score, fast.score)
})

import { journey } from '../src/journey.js'
test('Air scores merge into old postal saves without advancing or replacing the main ride', () => {
  const values = new Map()
  globalThis.localStorage = { getItem: (k) => values.get(k), setItem: (k, v) => values.set(k, v) }
  const trip = journey()
  trip.advance(58)
  const origin = JSON.parse(trip.exportSave())
  delete origin.flights
  assert.ok(trip.logFlight(13, 2040))
  assert.ok(!trip.logFlight(13, 1500))
  assert.ok(!trip.logFlight(24, 100))
  const current = journey()
  assert.equal(current.progress, 348)
  assert.equal(current.records[13], 2040)
  assert.ok(current.importSave(JSON.stringify(origin)))
  assert.equal(current.records[13], 2040)
  const upgrade = JSON.parse(current.exportSave())
  upgrade.flights[21] = 2300
  upgrade.flights[13] = 100
  assert.ok(current.importSave(JSON.stringify(upgrade)))
  assert.equal(current.records[13], 2040)
  assert.equal(current.records[21], 2300)
  assert.equal(current.progress, 348)
})

import { unpack } from '../src/flight/recording.js'
test('Touch and keyboard recordings reproduce every gate and the same flight pose at different render rates', () => {
  for (const i of [0, 4, 14, 23]) {
    const run = pilot(i)
    let frames = 0
    while (!run.state.done) {
      const dt = [1 / 60, 1 / 33, 0.205, 1 / 150][frames % 4]
      const continuous = i >= 14
      const input = continuous
        ? { y: Math.sin(frames ** 2 * 3), z: Math.cos(frames ** 2 * 7) }
        : { z: frames % 73 < 6 ? 1 : 0, y: frames % 37 < 5 ? -1 : 0 }
      run.advance(dt, input)
      frames++
    }
    const record = run.recording()
    assert.ok(record)
    assert.ok(record.length < 33000)
    assert.ok(unpack(record, run.state.path.duration))
    const playback = pilot(i, false, record)
    while (!playback.state.done) playback.advance(0.15)
    assert.equal(playback.state.score, run.state.score)
    assert.deepEqual(playback.state.results, run.state.results)
    const snap = pilot(i, false, record).advance(42.66)
    const realtime = pilot(i, false, record)
    for (let f = 0; f < 4266; f++) realtime.advance(0.01)
    for (const key of ['y', 'z', 'roll', 'yaw', 'pitch', 'index'])
      assert.equal(snap[key], realtime.state[key])
  }
  assert.equal(unpack('Pbad', 120), null)
  assert.equal(unpack('R' + btoa(String.fromCharCode(0, 0, 0)), 121), null)
})
test('Personal best and its replay stay paired across sessions and old save imports', () => {
  const values = new Map()
  globalThis.localStorage = { getItem: (k) => values.get(k), setItem: (k, v) => values.set(k, v) }
  const trip = journey()
  const a = pilot(0)
  a.advance(110)
  const rec = a.recording()
  assert.equal(rec[0], 'R')
  assert.ok(trip.logFlight(0, a.state.score, rec))
  assert.equal(journey().reels[0], rec)
  const older = JSON.parse(trip.exportSave())
  delete older.reels
  older.flights[0] = 10
  const loaded = journey()
  assert.ok(loaded.importSave(JSON.stringify(older)))
  assert.equal(loaded.reels[0], rec)
  const fresh = JSON.parse(trip.exportSave())
  fresh.reels[0] = 'not-valid'
  fresh.flights[0] = 2400
  assert.ok(loaded.importSave(JSON.stringify(fresh)))
  assert.equal(loaded.records[0], 2400)
  assert.equal(loaded.reels[0], null)
})

test('A valid tape with a mismatched score is discarded, and an equal-scoring run can repair it', () => {
  const values = new Map()
  globalThis.localStorage = { getItem: (k) => values.get(k), setItem: (k, v) => values.set(k, v) }
  const home = pilot(0)
  const neighbor = pilot(1)
  const score = home.advance(120).score
  const other = neighbor.advance(120, { y: 1 }).score
  const wrong = neighbor.recording()
  assert.equal(home.state.path.duration, neighbor.state.path.duration)
  assert.notEqual(other, score)
  assert.notEqual(pilot(0, false, wrong).advance(120).score, score)
  const trip = journey()
  const backup = JSON.parse(trip.exportSave())
  backup.flights[0] = score
  backup.reels[0] = wrong
  assert.ok(trip.importSave(JSON.stringify(backup)))
  assert.equal(trip.records[0], score)
  assert.equal(trip.reels[0], null)
  assert.equal(trip.logFlight(0, score, wrong), false)
  assert.ok(trip.logFlight(0, score, home.recording()))
  assert.equal(journey().reels[0], home.recording())
  assert.ok(trip.importSave(JSON.stringify(backup)))
  assert.equal(journey().reels[0], home.recording())
})

test('An older tab cannot announce a lower flight score as a personal best', () => {
  const values = new Map()
  globalThis.localStorage = { getItem: (k) => values.get(k), setItem: (k, v) => values.set(k, v) }
  const old = journey()
  const current = journey()
  assert.ok(current.logFlight(12, 2400))
  assert.equal(old.logFlight(12, 2040), false)
  assert.equal(old.records[12], 2400)
  assert.equal(journey().records[12], 2400)
})

import { clock, wholeSeconds } from '../src/clock.js'
test('Seeking an exact replay second shows that second, including the minute transition', () => {
  const first = pilot(0)
  first.advance(first.state.path.duration)
  const tape = first.recording()
  const continuous = pilot(0, false, tape)
  for (let n = 1; n < Math.floor(first.state.path.duration); n++) {
    const before = continuous.advance(1 - 1 / 120).t
    assert.equal(wholeSeconds(before), n - 1)
    const at = continuous.advance(1 / 120).t
    assert.equal(wholeSeconds(at), n)
    const expected = Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')
    assert.equal(clock(at), expected)
    if ([9, 50, 59, 60, 61, 94].includes(n)) {
      const restored = pilot(0, false, tape)
      assert.equal(clock(restored.advance(n).t), expected)
    }
  }
})
