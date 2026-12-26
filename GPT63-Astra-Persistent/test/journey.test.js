import test from 'node:test'
import assert from 'node:assert/strict'
import { journey, stops } from '../src/journey.js'
import { routes, LEG, SPEED, total } from '../src/routes.js'
let memory
globalThis.localStorage = { getItem: () => memory, setItem: (k, s) => (memory = s) }
test('Full journey with 192 one-time delivery encounters, reload and credits', () => {
  memory = null
  let trip = journey()
  assert.equal(total / SPEED, 192 * 60)
  for (const route of routes) {
    assert.equal(trip.state().route, route)
    for (const stop of stops) {
      trip.advance((stop - trip.state().local) / SPEED)
      assert.ok(trip.ring())
      assert.equal(trip.ring(), false)
    }
    assert.equal(trip.score(route.i), 8)
    trip.advance((LEG - trip.state().local) / SPEED)
    trip.save()
    trip = journey()
  }
  assert.equal(trip.count, 192)
  assert.ok(trip.state().finished)
  assert.equal(trip.advance(1).d, total)
})
test('Preview loops without overwriting the journey', () => {
  memory = null
  const trip = journey()
  trip.advance(42)
  const d = trip.progress
  for (const r of routes) {
    trip.visit(r.i)
    trip.advance((LEG / SPEED) * 4 + stops[0] / SPEED)
    assert.equal(trip.state().route, r)
    assert.ok(trip.state().event)
    assert.equal(trip.ring(), false)
    trip.save()
    assert.equal(journey().progress, d)
  }
  trip.visit(null)
  assert.equal(trip.state().d, d)
})
test('Corrupt saves never block a new ride', () => {
  for (const value of ['invalid', 'null', '{"distance":-10}', '{"distance":"abc"}']) {
    memory = value
    assert.equal(journey().progress, 0)
  }
})
test('Precision stamps, missed deliveries and kit unlocks are independent of preview travel', () => {
  memory = null
  let trip = journey()
  trip.retry(0)
  assert.equal(trip.state().retry, false)
  trip.wear(1)
  assert.equal(trip.outfit, 0)
  trip.advance(LEG / SPEED)
  trip.save()
  for (let i = 0; i < 8; i++) {
    trip.retry(i)
    assert.equal(trip.state().retry, true)
    assert.ok(trip.ring())
    assert.equal(trip.medal(i), 1)
    trip.advance(9)
    assert.ok(trip.ring())
    assert.equal(trip.medal(i), 2)
    assert.equal(trip.ring(), false)
  }
  trip.wear(1)
  trip = journey()
  assert.equal(trip.gold, 8)
  assert.equal(trip.outfit, 1)
  assert.equal(trip.progress, LEG)
})
test('Viewing a past delivery returns to the exact main or preview distance', () => {
  memory = null
  const trip = journey()
  trip.advance(1610.25)
  const saved = trip.progress
  trip.visit(0, true)
  assert.equal(trip.state().local, LEG - 65)
  assert.equal(trip.advance(8).route.i, 0)
  const after = trip.advance(3)
  assert.equal(after.replayed, 0)
  assert.equal(after.d, saved)
  assert.equal(after.preview, false)
  trip.visit(12)
  const trialPosition = trip.advance(53).d
  trip.visit(2, true)
  const back = trip.advance(11.2)
  assert.equal(back.preview, true)
  assert.equal(back.d, trialPosition)
  assert.equal(trip.progress, saved)
})
