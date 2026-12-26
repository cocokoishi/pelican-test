import { strict as assert } from 'node:assert'
import { race } from '../race/run.js'
import { archive } from '../race/archive.js'
import { routes, splitsPerLeg, splitLength } from '../race/course.js'
import { jersey } from '../race/peloton.js'
import { testPilot } from './test-pilot.js'
import { clamp } from '../lib/space.js'

const stats = () => ({
  id: 0,
  wins: 0,
  lead: 0,
  passes: 0,
  speed: 0,
  draft: 0,
  attack: 0,
  sprint: 0,
  speedHome: 0,
  energyHome: 0,
  turns: 0,
  tricks: 0,
  exits: 0,
  bad: 0,
})
const precision = (x) => Number(x.toFixed(3))
function trial(skill, count) {
  const racers = [0, 1, 2, 3].map((id) => ({ ...stats(), id }))
  let clock = 0,
    time = 0,
    close = 0,
    margin = 0,
    contact = 0
  const dt = 1 / 30
  for (let k = 0; k < count; k++) {
    const book = archive()
    const leg = (k * 7) % routes.length
    // Rotate both the scenery and the section; always testing the
    // opening 1.6 km would select the same lead-out specialist.
    const phase = (k * 5 + Math.floor(k / routes.length) * 7) % splitsPerLeg
    const split = leg * splitsPerLeg + phase
    book.data.checkpoint = split
    const game = race(book)
    const s = game.state
    const pro = testPilot(game)
    let pass = s.rank,
      prev = 0
    let amateur = {}
    let steps = 0
    const reach = (split + 1) * splitLength
    const next = () => {
      if (skill === 'line') pro(dt)
      else if (skill === 'button') game.update(dt, { boost: true })
      else {
        if (steps % 5 === 0) {
          const target = s.next
          const guided = target.id % 5 !== 4
          const goal = target.type === 'hurdle' ? -Math.sign(target.z) * 2.591 : guided ? target.z : 0
          const side = clamp(0.872 * (goal - s.lane) - 0.16 * s.lateral, -1, 1)
          amateur = { boost: true, side: Math.round(side * 2) / 2 }
          if (
            target.type === 'hurdle' &&
            Math.abs(s.lane - target.z) < 1.22 &&
            target.at - s.d < 0.56 * s.v &&
            !s.air
          )
            game.leap(side)
        }
        game.update(dt, amateur)
      }
      steps++
    }
    while (!s.results[split] && s.clock < 120) {
      next()
      if (s.rank !== pass) {
        contact += +!!(pass === 1 || s.rank === 1)
        pass = s.rank
      }
      if (s.pack.some((p) => Math.abs(p.d - s.d) <= 13)) close++
      const order = [...s.all].sort((a, b) => b.d - a.d)
      racers[order[0].id].lead++
      for (const p of s.all) {
        const item = racers[p.id]
        item.speed += p.v
        item.attack += Number(p.charged)
        item.draft += p.draft
        item.passes += Number(p.id !== prev && p.id === order[0].id)
        if (p.d > reach - 141 && p.d < reach) {
          item.turns++
          item.speedHome += p.v
          item.energyHome += p.energy
          item.sprint += Number(p.charged)
        }
        if (p.damage > 0.582) item.bad++
      }
      prev = order[0].id
      clock++
    }
    const record = s.results[split]
    assert.ok(record)
    time += record.seconds
    racers[record.winner].wins++
    for (const p of s.all) {
      racers[p.id].tricks += p.tricks
      racers[p.id].exits += p.breakaways || 0
    }
    const crossed = Array.from(s.all, (p) => (p.lastLine === reach ? p.lineTime : null))
    for (let k = 0; k < 330 && crossed.some((t) => t === null) && s.phase !== 'finish'; k++) {
      game.update(dt)
      for (const p of s.all) if (p.lastLine === reach && crossed[p.id] === null) crossed[p.id] = p.lineTime
    }
    const ordered = crossed.filter((x) => x !== null).sort((a, b) => a - b)
    if (ordered.length > 1) margin += ordered[1] - ordered[0]
  }
  const scores = racers.map((row) => ({
    id: jersey(row.id),
    wins: row.wins,
    lead: precision(row.lead / clock),
    takes: row.passes,
    flight: row.tricks,
    releases: row.exits,
    pace: precision(row.speed / clock),
    draft: precision(row.draft / clock),
    power: precision(row.attack / clock),
    charge: precision(row.energyHome / Math.max(1, row.turns)),
    sprint: precision(row.sprint / Math.max(1, row.turns)),
    end: precision(row.speedHome / Math.max(1, row.turns)),
  }))
  console.log(
    skill,
    count,
    'sprints',
    JSON.stringify({
      time: precision(time / count),
      nearby: precision(close / clock),
      margin: precision(margin / count),
      contact,
    }),
  )
  console.table(scores)
  assert.equal(
    scores.reduce((n, q) => n + q.wins, 0),
    count,
  )
  assert.ok(close / clock > 0.12)
}
const n = Math.min(96, Math.max(1, Number(process.env.SECTORS || 24)))
for (const input of (process.env.INPUTS || 'line hand button').split(' ')) trial(input, n)
