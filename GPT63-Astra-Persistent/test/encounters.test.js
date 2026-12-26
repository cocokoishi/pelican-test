import test from 'node:test'
import assert from 'node:assert/strict'
import { routes, LEG, SPEED, moment } from '../src/routes.js'
import {
  encounterAt,
  stories,
  intervals,
  duration,
  reelStart,
  reelLength,
} from '../src/encounters/schedule.js'
import { stops } from '../src/journey.js'
import { flightAt } from '../src/pilots.js'
test('Each route has three separate roadside stories between existing events', () => {
  assert.equal(stories.length, routes.length)
  assert.equal(new Set(stories.map((s) => s.name)).size, routes.length)
  const counts = Array(stories.length).fill(0)
  for (const { i, region } of routes) {
    const events = new Set()
    const first = reelStart(i)
    assert.equal(encounterAt(moment(first)).id, i)
    assert.equal(encounterAt(moment(first + reelLength)), null)
    for (let step = 0; step < LEG * 2; step++) {
      const s = moment(i * LEG + step / 2)
      const e = encounterAt(s)
      if (!e) continue
      events.add(e.id)
      assert.ok(e.focus >= 0 && e.focus <= 1)
      assert.equal(stories[e.id].route.region, region)
      assert.ok(!flightAt(s))
      assert.ok(stops.every((p) => Math.abs(s.local - p) > 55))
      assert.ok(s.local < LEG - 148)
      assert.ok([14, 213, 446].every((x) => Math.abs(s.local / SPEED - x) > 14))
    }
    assert.equal(events.size, 3)
    for (const id of events) counts[id]++
    for (const start of intervals) {
      const s = moment(i * LEG + (start + duration / 2) * SPEED)
      assert.equal(encounterAt(s).focus, 1)
      assert.equal(encounterAt({ ...s, flight: true }), null)
      assert.equal(encounterAt({ ...s, retry: true }), null)
    }
  }
  assert.ok(counts.every((n) => n === 3))
})
