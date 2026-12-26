import test from 'node:test'
import assert from 'node:assert/strict'
import { archive } from '../race/archive.js'
import { race } from '../race/run.js'
import { racer, jump, canTrick, canPreload, stepRider } from '../race/motion.js'
import { nextMark } from '../race/lines.js'

test('An early second press belongs to the takeoff and cannot escape into the next landing', () => {
  const rider = racer(0, 916)
  const events = []
  const call = (type) => events.push(type)
  assert.equal(jump(rider, 0, call), true)
  assert.equal(jump(rider, -1, call), true)
  assert.ok(rider.buffered > 0)
  let rolling = false
  for (let i = 0; i < 260; i++) {
    stepRider(rider, 1 / 120, {}, call)
    if (rider.spin?.dir === -1) rolling = true
  }
  assert.ok(rolling)
  assert.equal(events.filter((t) => t === 'spin').length, 1)
  assert.equal(events.filter((t) => t === 'trick').length, 1)
  assert.equal(rider.buffered, 0)
})
test('The assisted takeoff window accounts for speed and a late press wins more height', () => {
  let apex = []
  for (const lead of [18, 7]) {
    const rider = racer(0, 84 - lead)
    rider.v = 34
    const events = []
    const fire = (kind, r, data) => events.push({ kind, data })
    assert.equal(canPreload(rider), true)
    assert.ok(jump(rider, 0, fire))
    assert.ok(!rider.air && rider.pump)
    for (let i = 0; i < 400 && !rider.air; i++) stepRider(rider, 1 / 120, { boost: true }, fire)
    const launch = events.find((e) => e.kind === 'lift')
    assert.ok(launch.data.manual)
    assert.equal(launch.data.perfect, lead === 7)
    assert.ok(rider.rampFlight)
    apex.push(rider.launch)
  }
  assert.ok(apex[1] > apex[0])
})
test('Timing discriminates between two front tyres crossing during the same 120 Hz tick', () => {
  for (const metres of [-0.042, 0.042]) {
    const book = archive()
    const game = race(book)
    const p = game.state
    const pair = [p, p.pack[0]]
    for (let i = 0; i < 2; i++) {
      const s = pair[i]
      s.d = 1599.87 + (i ? metres : 0)
      s.v = 32
      s.clock = 48
      s.next = nextMark(s.d)
    }
    game.update(1 / 120)
    assert.equal(book.data.places[0], metres > 0 ? 2 : 1)
    assert.ok(book.data.times[0] > 48 && book.data.times[0] < 48 + 1 / 120)
    assert.ok(Math.abs(p.lineTime - p.pack[0].lineTime) > 0.001)
  }
})
test('A linked ramp produces a larger reward than repeated untargeted hops and compounds through landing', () => {
  const events = []
  const game = race(archive(), (type, state, detail) => events.push({ type, d: state.d, ...detail }))
  const p = game.state
  let double = false
  for (let i = 0; i < 900; i++) {
    if (!p.air && canPreload(p) && !p.pump && p.next.at - p.d < 7.5) game.leap()
    if (canTrick(p) && p.rampFlight && p.airTime > 0.29) game.leap(p.flips === 0 ? 0 : 1)
    if (p.flips > 1) double = true
    game.update(1 / 120, { boost: true, jump: p.air })
  }
  assert.ok(double)
  assert.ok(events.some((e) => e.type === 'launch' && e.perfect && e.points >= 900))
  assert.ok(events.some((e) => e.type === 'trick' && e.count === 2 && e.linked && e.varied))
  assert.ok(events.some((e) => e.type === 'touch' && e.linked && e.skill && e.points > 500))
  assert.ok(p.score > 6000)
})
test('Sustained button mashing cannot keep the sprint permanently fueled', () => {
  const game = race(archive())
  const s = game.state
  let sprint = 0,
    elapsed = 0,
    last = -1
  while (s.d < 1600) {
    if (s.clock - last >= 0.22) {
      game.leap()
      last = s.clock
    }
    game.update(1 / 30, { boost: true })
    sprint += +s.charged
    elapsed++
  }
  assert.ok(sprint < elapsed * 0.8)
  assert.ok(s.tricks > 7)
  assert.ok(s.clock > 41)
  assert.ok(s.score < 145000)
})
