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
