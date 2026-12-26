// Offline deterministic end-to-end ride with ordinary player inputs. The
// simulated rider can miss a gate, be passed, and lose a timing sector.
import { strict as assert } from 'node:assert'
import { archive } from '../race/archive.js'
import { race } from '../race/run.js'
import { sprint, verge } from '../race/lines.js'
import { routes, total, splits, splitLength } from '../race/course.js'
import { canPreload, canTrick, ceiling } from '../race/motion.js'
import { clamp, sin } from '../lib/space.js'
import { roadPose } from '../coast/track.js'
const store = new Map()
const browser = { getItem: (k) => store.get(k), setItem: (k, v) => store.set(k, v) }
const book = archive(browser)
const stats = {
  passed: 0,
  landings: 0,
  water: 0,
  tricks: 0,
  impacts: 0,
  perfect: 0,
  flags: 0,
  lines: 0,
  finish: 0,
}
const wins=[0,0,0,0]
const places = [0, 0, 0, 0],
  regions = new Set()
let cumulative = 0,
  gold = 0,
  milliseconds = 0,
  highest = 0,
  peak = 0,
  near = 0
const game = race(book, (type, s, data) => {
  if (type === 'pass') stats.passed++
  if (type === 'trick') stats.tricks++
  if (type === 'channel') stats.water++
  if (type === 'touch') stats.landings++
  if (type === 'impact') stats.impacts++
  if (type === 'gate' || type === 'air') {
    stats.flags++
    if (data.perfect) stats.perfect++
  }
  if (type === 'finish') stats.finish++
  if (type !== 'line') return
  const i = stats.lines++
  assert.equal(data.index, i)
  assert.equal(s.lastLine, splitLength * (i + 1))
  assert.ok(data.rank > 0 && data.rank <= 4)
  assert.ok(Number.isFinite(data.time) && data.time >= splitLength / ceiling && data.time < 101)
  places[data.rank - 1]++
  const fastest = s.all
    .filter(p=>p.lastLine===s.lastLine)
    .sort((a,b)=>a.lineTime-b.lineTime||a.id-b.id)[0]
  wins[fastest.id]++
  assert.equal(data.entry.winner,fastest.id)
  assert.equal(data.entry.seconds,data.time)
  assert.equal(data.entry.rank,data.rank)
  assert.equal(s.cup.count,i+1)
  for(const row of s.cup.table)assert.equal(row.wins,wins[row.id])
  gold += Number(data.rank === 1)
  cumulative += data.round
  milliseconds += data.time * 1000
  assert.equal(cumulative, s.score)
  assert.equal(gold, s.medals)
  assert.ok(Math.abs(milliseconds / 1000 - s.lineTime) < 0.0001)
  const loaded = archive(browser)
  assert.equal(loaded.at, ((i + 1) % splits) * splitLength)
  const sheet=i===splits-1?loaded.data.previous.results:loaded.data.results
  assert.equal(sheet.length,i+1)
  assert.deepEqual(sheet[i],s.results[i])
  assert.equal(loaded.data.places[i], data.rank)
  assert.equal(loaded.data.times[i], data.time)
  assert.equal(loaded.data.points[i], data.round)
  if (i < splits - 1) {
    assert.equal(loaded.data.score, cumulative)
    assert.equal(loaded.data.medals, gold)
  } else {
    assert.equal(loaded.data.score, 0)
    assert.equal(loaded.data.best, cumulative)
    assert.equal(loaded.data.runs, 1)
    assert.equal(loaded.data.fastest,s.cup.seconds)
    assert.equal(loaded.data.titles,Number(s.cup.rider.place===1))
  }
  if ((i + 1) % 12 === 0) {
    const count = 1 + Math.floor(i / 12)
    console.log(
      count,
      routes[count - 1].name,
      Number((((i + 1) * splitLength) / 1000).toFixed(1)) + 'km',
      s.clock.toFixed(1) + 's',
      cumulative,
      'points',
      gold,
      'wins',
    )
  }
})
const s = game.state
const dt = 1 / 30
let frame = 0,
  last = 0,
  previousJump = -3
while (s.phase === 'run' && frame < 30 * 3600 * 8) {
  const next = s.next
  assert.ok(next && next.at > s.d - 1e-6)
  const length = next.at - s.d
  const hurdle = next.type === 'hurdle'
  const planned = next.id % 13 !== 6
  const inside = hurdle ? (next.z >= 0 ? -2.313 : 2.313) : next.z
  const target = (planned ? inside : 0) + 0.31 * sin(s.clock * 2.311)
  const side = clamp((target - s.lane) * 0.82 - 0.118 * s.lateral, -1, 1)
  const boost = s.charged || s.energy > 18 || game.left < 144
  const jumpInput = s.air && s.airTime < 0.92 && !s.flips
  const tap =
    (canPreload(s) && !s.pump && length < 0.35 * s.v) ||
    (canTrick(s) && s.rampFlight && s.airTime > 0.244) ||
    (hurdle && !s.air && Math.abs(s.lane - next.z) < 1.557 && length < 0.593 * s.v)
  if (tap && s.clock - previousJump > 0.247 && game.leap(next.id % 2 ? side : 0)) previousJump = s.clock
  game.update(dt, { boost, jump: jumpInput, side })
  frame++
  regions.add(s.route.i)
  if (s.pack.some((p) => Math.abs(p.d - s.d) < 15)) near++
  if (frame % 6 === 0) {
    const pose = roadPose(s.d, s.lane)
    assert.ok(pose.rotation.toArray().every(Number.isFinite))
    for (const p of s.all) {
      assert.ok(Number.isFinite(p.d + p.v + p.lift + p.lane + p.lateral + p.odometer + p.y + p.energy + p.vy))
      assert.ok(Math.abs(p.lane) <= verge + 0.011)
      assert.ok(p.v <= ceiling + 0.00001 && p.v >= 7.768)
      assert.ok(p.lift >= -0.0001 && p.lift < 33)
      assert.ok(p.energy >= 0 && p.energy <= 100)
    }
  }
  highest = Math.max(highest, s.lift)
  peak = Math.max(peak, s.v)
  assert.ok(s.d >= last)
  last = s.d
}
const jumps = Array.from({ length: splits }, (_, i) => sprint(i).filter((m) => m.cut).length).reduce(
  (a, b) => a + b,
)
assert.equal(stats.water, jumps)
assert.equal(s.d, total)
assert.equal(stats.lines, splits)
assert.equal(stats.finish, 1)
assert.equal(s.phase, 'finish')
assert.equal(regions.size, routes.length)
assert.ok(s.clock >= 10800)
assert.equal(gold, places[0])
assert.equal(wins[0],gold)
assert.ok(s.cup.complete&&Math.abs(s.cup.seconds-milliseconds*.001)<1e-6)
assert.equal(book.data.previous.score,s.score)
assert.ok(places[0] > 0 && places[0] < splits)
assert.ok(s.highSpeed <= ceiling + 0.00001)
console.log(
  JSON.stringify({
    stats,
    places,
    wins,
    standing:s.cup.rider.place,
    nearby: near / frame,
    seconds: s.clock,
    km: total / 1000,
    routeCount: regions.size,
    maxLift: highest,
    fastest: peak * 3.6,
    points: cumulative,
    frames: frame,
  }),
)
game.restart(true)
assert.equal(game.state.d, 0)
assert.equal(game.state.phase, 'run')
assert.equal(book.data.best, cumulative)
assert.equal(book.data.results.length,0)
assert.equal(book.data.previous.results.length,splits)
assert.ok(book.data.fastest>=10800)
assert.ok(book.data.times.every((t) => t > 0))
console.log('Restarted with all personal records intact.')
