import test from 'node:test'
import assert from 'node:assert/strict'
import { follow, passRider, completePass } from '../race/wake.js'
import { archive } from '../race/archive.js'
import { race } from '../race/run.js'
import { ceiling } from '../race/motion.js'
test('A slingshot needs sustained pressure behind the wheel being passed, a sprint and a timely cut', () => {
  const p = race(archive()).state
  const [one, two] = p.pack
  p.v = 36
  p.charged = true
  const chase = () => {
    for (let i = 0; i < 77; i++) follow(p, one, 1 / 120, 3.41, 0.118)
  }
  chase()
  assert.equal(one.wheel, 1)
  assert.ok(one.grace > 1)
  assert.equal(passRider(p, two, 1.03).launch, false)
  for (let i = 0; i < 101; i++) follow(p, one, 1 / 120, 0.71, 1.492)
  const result = passRider(p, one, -1.163)
  assert.equal(result.launch, true)
  assert.equal(result.close, true)
  assert.equal(passRider(p, one, 0.69).launch, false)
  const award = completePass(p, result)
  assert.ok(award.value > 900)
  assert.equal(award.count, 1)
  assert.ok(p.v > 37 && p.burst > 1)
  chase()
  for (let j = 0; j < 144; j++) follow(p, one, 1 / 120, 2, 1.493)
  assert.equal(passRider(p, one, 1.221).launch, false)
  chase()
  p.charged = false
  assert.equal(passRider(p, one, 0.79).launch, false)
  chase()
  p.damage = 0.73
  follow(p, one, 1 / 120, 0, 1.43)
  assert.equal(one.wheel, 0)
  assert.equal(one.grace, 0)
})
test('Fast successive passes count different racers. Repeat passes and a late fourth wheel start over', () => {
  const s = race(archive()).state
  s.v = ceiling
  const sequence = [
    [1, 1, 0.68],
    [2, 2, 3],
    [1, 1, 0.811],
    [3, 2, 1],
    [2, 3, 0.313],
    [1, 1, 4.17],
  ]
  for (const [who, n, t] of sequence) {
    s.clock += t
    const prize = completePass(s, { launch: true, who, side: 0.8 })
    assert.equal(prize.count, n)
    assert.equal(prize.value, 797 + (n - 1) * 236)
    assert.ok(s.v <= ceiling)
  }
  s.lift = 4.8
  s.air = true
  const crossing = passRider(s, s.pack[0], 0.806)
  assert.ok(crossing.airborne && !crossing.close)
  assert.equal(passRider(s, s.pack[1], 3.4).airborne, false)
})
test('A rolling start can take the lead without adding a second control', () => {
  const passes = []
  const game = race(archive(), (event, s, extra) => {
    if (event === 'pass') passes.push({ ...extra, at: s.d, time: s.clock })
  })
  for (let k = 0; k < 600; k++) game.update(1 / 60, { boost: true })
  assert.ok(passes.length >= 3)
  assert.ok(passes.some((x) => x.count > 1))
  assert.ok(passes.every((x) => Number.isFinite(x.side) && x.points >= 330))
  const copy = passes.slice()
  game.restart()
  assert.equal(game.state.rushed, 0)
  passes.length = 0
  for (let k = 0; k < 300; k++) game.update(1 / 30, { boost: true })
  assert.deepEqual(passes, copy)
  console.log(passes.map((x) => [x.who, x.at.toFixed(2), x.time.toFixed(3), x.count]))
})
