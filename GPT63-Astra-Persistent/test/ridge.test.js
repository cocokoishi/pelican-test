import test from 'node:test'
import assert from 'node:assert/strict'
import { routes } from '../src/routes.js'
import { radius } from '../src/bike.js'
import { stage, runTrail } from '../src/ridge/rider.js'
import { axle, letterCount, hz, maxPoints } from '../src/ridge/road.js'

function perform(course, step) {
  const ride = runTrail(course)
  const events = []
  for (const b of course.beats) {
    if (b.kind === 'T') continue
    events.push([b.start, true], [b.kind === 'J' ? b.start + 14 : b.aim + 5, false])
  }
  let t = 0
  for (const [tick, down] of events) {
    const to = tick / hz
    while (t + step < to) {
      ride.advance(step)
      t += step
    }
    ride.advance(to - t)
    t = to
    ride.input(down)
  }
  ride.input(false)
  return ride.advance(course.duration)
}
test('Every ridge letter can be caught with a short press or hold on the same control', () => {
  const phrases = new Set()
  for (const route of routes) {
    const c = stage(route.i)
    assert.equal(c.beats.length, letterCount)
    phrases.add(c.beats.map((b) => b.kind).join(''))
    const demo = runTrail(c, true).advance(200)
    const actual = perform(c, 1 / 30)
    assert.equal(demo.score, 0)
    assert.equal(demo.hits, letterCount)
    assert.equal(actual.perfect, letterCount, c.name)
    assert.equal(actual.score, maxPoints)
    assert.equal(actual.up, false)
    assert.equal(actual.done, true)
    assert.equal(actual.jumps, c.beats.filter((b) => b.kind !== 'T').length)
    assert.equal(actual.best, letterCount)
    const coast = runTrail(c).advance(200)
    assert.equal(coast.hits, letterCount - actual.jumps)
    assert.ok(coast.done)
  }
  assert.equal(phrases.size, routes.length)
})
test('On rollers and crests, both tyres touch the exact curved surface and keep their wheelbase', () => {
  let worst = 0,
    gap = 0
  for (const { i } of routes) {
    const c = stage(i)
    for (let x = 0; x < c.length; x += 0.437) {
      const { pitch, cy } = c.road.at(x)
      for (const sign of [-1, 1]) {
        const cx = x + sign * axle * Math.cos(pitch),
          y = cy + sign * axle * Math.sin(pitch)
        let u = cx
        for (let j = 0; j < 7; j++) {
          const { m } = c.road.point(u)
          u = cx + (radius * m) / Math.hypot(1, m)
        }
        const { h, m } = c.road.point(u)
        gap = Math.max(gap, Math.abs(cx - u + (y - h) * m))
        worst = Math.max(worst, Math.abs(Math.hypot(cx - u, y - h) - radius))
      }
    }
  }
  assert.ok(gap < 0.0006, 'normal error ' + gap)
  assert.ok(worst < 0.0006, 'tyre clearance ' + worst)
})
test('The hills and catches agree at 12 and 144 Hz, including the final input and release', () => {
  for (const i of [0, 11, 17, 23]) {
    const c = stage(i)
    const slow = perform(c, 1 / 12)
    const fast = perform(c, 1 / 144)
    assert.deepEqual(slow.log, fast.log)
    assert.equal(slow.tick, c.ticks)
    assert.equal(slow.pitch, fast.pitch)
    assert.equal(slow.x, fast.x)
  }
})
test('Short taps between frames are retained, sustained key repeat does not retrigger a jump', () => {
  const c = stage(4)
  const p = runTrail(c)
  p.input(true)
  p.input(false)
  const f = p.advance(0.25)
  assert.ok(f.up)
  assert.equal(f.gliding, false)
  assert.equal(p.advance(2).up, false)
  p.input(true)
  assert.equal(p.advance(0.4).gliding, true)
  for (let j = 0; j < 100; j++) {
    p.input(true)
    p.advance(0.1)
  }
  assert.equal(f.jumps, 2)
  assert.equal(f.up, false)
  assert.equal(f.spread, 0)
})

import { journey } from '../src/journey.js'
test('Best rides survive older imports, a second tab and invalid scores without changing the postal run', () => {
  const values = new Map()
  globalThis.localStorage = { getItem: (k) => values.get(k), setItem: (k, v) => values.set(k, v) }
  const trip = journey()
  trip.advance(10)
  const old = JSON.parse(trip.exportSave())
  delete old.ridges
  const second = journey()
  assert.ok(trip.logTrail(7, 2400))
  assert.ok(!trip.logTrail(7, 2180))
  assert.ok(!trip.logTrail(8, 2380))
  assert.ok(!trip.logTrail(9, 2401))
  assert.ok(second.logTrail(22, 1800))
  assert.ok(second.importSave(JSON.stringify(old)))
  const saved = journey()
  assert.equal(saved.ridges[7], 2400)
  assert.equal(saved.ridges[22], 1800)
  assert.equal(saved.progress, 60)
  assert.ok(saved.records.every((v) => !v))
  assert.equal(saved.gold, 0)
})

test('Axle rotations follow separate front and rear paths through a crest', () => {
  const c = stage(8)
  let before = c.road.at(0)
  let distinct = 0
  for (let i = 1; i < 7800; i++) {
    const step = 1 / 12
    const after = c.road.at(i * step)
    for (const dir of [-1, 1]) {
      const dx = step + dir * axle * (Math.cos(after.pitch) - Math.cos(before.pitch))
      const dy = after.cy - before.cy + dir * axle * (Math.sin(after.pitch) - Math.sin(before.pitch))
      const travel = dir === 1 ? after.frontRoll - before.frontRoll : after.roll - before.roll
      assert.ok(Math.abs(travel - Math.hypot(dx, dy)) < 1e-6)
    }
    distinct = Math.max(distinct, Math.abs(after.frontRoll - after.roll))
    before = after
  }
  // On smooth crests the wheels follow almost the same arc. Check the
  // separation against the integration tolerance, not a minimum slope.
  assert.ok(distinct > 100 * 1e-6)
})
