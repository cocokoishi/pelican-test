import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { inspectRun, wheelChoice, spotLanding, paceWheel } from '../race/tactics.js'
import { racer, ceiling } from '../race/motion.js'
import { splits } from '../race/course.js'
import { archive } from '../race/archive.js'
import { race } from '../race/run.js'

function pocket() {
  const target = racer(0, 104.713, 0.01)
  const bike = racer(1, 100, 0.111)
  const blocker = racer(2, 106.21, 1.612)
  Object.assign(bike, {
    clock: 12,
    wakePlan: wheelChoice(),
    breakaways: 0,
    energy: 19,
    charged: true,
    v: 31,
    next: { at: 230, type: 'gate' },
  })
  const all = [target, bike, blocker]
  return { target, bike, blocker, all }
}
function prepare(bike, all) {
  for (let i = 0; i < 82; i++) paceWheel(bike, all, 512, 1 / 120)
}
test('No.18 charges a real draft, checks for traffic and takes only the open shoulder', () => {
  const { target, bike, all } = pocket()
  prepare(bike, all)
  const choice = bike.wakePlan
  assert.equal(choice.id, 0)
  assert.equal(choice.side, -1)
  assert.ok(choice.release > 1 && choice.release <= 1.183)
  assert.equal(bike.breakaways, 0)
  bike.d = target.d + 1.03
  bike.lane = -1.367
  const used = paceWheel(bike, all, 512, 1 / 120)
  assert.equal(used, null)
  assert.equal(bike.breakaways, 1)
  assert.equal(bike.energy, 32)
  assert.ok(bike.v > 32 && bike.v < ceiling)
  assert.equal(choice.charge, 0)
  assert.ok(choice.cooldown > 2)
  paceWheel(bike, all, 512, 1 / 120)
  assert.equal(bike.breakaways, 1)
})
test('A different wheel, a collision or going airborne cannot cash in stored momentum', () => {
  for (const why of ['air', 'late', 'damage', 'traffic', 'slow', 'far']) {
    const { target, bike, all } = pocket()
    prepare(bike, all)
    if (why === 'air') bike.air = true
    if (why === 'late') for (let i = 0; i < 144; i++) paceWheel(bike, all, 512, 1 / 120)
    if (why === 'damage') bike.stun = 0.16
    if (why === 'traffic') bike.next = { at: bike.d + 26, type: 'hurdle' }
    if (why === 'slow') bike.charged = false
    if (why === 'far') bike.lane = 3.67
    bike.d = target.d + 1.527
    paceWheel(bike, all, 512, 1 / 120)
    assert.equal(bike.breakaways, 0, why)
  }
  const { target, bike, all } = pocket()
  target.lane = -1.57
  prepare(bike, all)
  assert.equal(bike.wakePlan.release, 0)
  assert.equal(bike.wakePlan.charge, 0)
})
test('No.36 spots a landing and tucks for the boost strip rather than missing it in flight', () => {
  const p = racer(2, 9328, 1.75)
  Object.assign(p, {
    air: true,
    airTime: 1.18,
    rampFlight: true,
    stunt: true,
    next: { type: 'pad' },
    v: 39,
    vy: -3.47,
    lift: 6.1,
  })
  const dive = spotLanding(p, -0.941, 16, 440)
  assert.ok(dive.tuck && !dive.glide)
  p.lift = 1.179
  const steady = spotLanding(p, -0.941, 16, 440)
  assert.ok(steady.aim > 0.03 && !steady.glide)
  p.next = { type: 'gate' }
  p.lift = 7.834
  p.vy = 3.7
  const second = spotLanding(p, -0.941, 79, 421)
  assert.ok(second.flip && second.glide)
  assert.ok(!spotLanding(p, -0.941, 79, 51).glide)
})
test('Terrain bias follows the actual gates, platforms and bends of each timing sector', () => {
  const profiles = Array.from({ length: splits }, (_, index) => inspectRun(index))
  const all = profiles.flatMap((x) => x.terrain)
  assert.ok(all.every(Number.isFinite))
  assert.ok(Math.max(...all) < 1.1)
  assert.ok(profiles.some((p) => p.hurdles > 3) && profiles.some((p) => p.jumps > 3))
  assert.ok(profiles.some((p) => p.runway > 1) && profiles.some((p) => p.changes > 41))
  for (const p of profiles) assert.deepEqual(inspectRun(p.sector), p)
})
test('Counterattacks and landings reproduce across display rates without overwriting the player', () => {
  const outcomes = []
  for (const frequency of [30, 144]) {
    const game = race(archive())
    for (let f = 0; f < frequency * 38; f++) game.update(1 / frequency, { boost: true })
    outcomes.push(game.state.pack.map((p) => [p.v, p.d, p.breakaways, p.tricks, p.wakePlan.charge]))
    assert.equal(game.state.id, 0)
    assert.equal(game.state.wakePlan, undefined)
    assert.ok(game.state.pack[1].tricks > 0)
  }
  assert.deepEqual(outcomes[0], outcomes[1])
})
