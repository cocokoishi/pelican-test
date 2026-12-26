import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { sprint, along } from '../race/lines.js'
import { routes, splits, splitLength, splitsPerLeg, total } from '../race/course.js'
import { sectorPlan, features } from '../race/sectors.js'
import { curvePaint, sweep } from '../race/bends.js'
import { curvature } from '../coast/track.js'
import { podAt } from '../venues/pod.js'

test('All 24 coast signatures recur at different positions without overriding the rolling start', () => {
  const sets = new Set()
  assert.ok(sprint(0).every((m) => !m.theme))
  let count = 0,
    turns = 0
  for (const leg of routes) {
    const theme = features[leg.kind]
    sets.add(JSON.stringify(theme))
    const used = new Set()
    for (let n = 0; n < splitsPerLeg; n++) {
      const index = leg.i * splitsPerLeg + n
      const list = sprint(index)
      for (let i = 0; i < 4; i++) {
        const any = sectorPlan(index, i, false)
        assert.equal(sectorPlan(index, i, true), null)
        if (!any) continue
        const way = list.filter((p) => Math.floor((p.at - index * splitLength) / 400) === i)
        if (!way.some((p) => p.theme)) continue
        assert.ok(way.every((p) => p.theme === any.kind))
        assert.equal(way.length, any.plan.length)
        let prev = 0
        if (any.kind === leg.kind) {
          count++
          used.add(n)
          assert.equal(theme.length, any.plan.length)
        } else turns++
        for (const [j, m] of way.entries()) {
          assert.equal(m.type, any.plan[j][1])
          assert.ok(m.at - index * splitLength - i * 400 > prev + 24)
          if (any.kind === 'curvature') {
            const lean = curvature(m.at + 7.991)
            if (Math.abs(lean) > 0.0048) assert.equal(lean > 0, m.z > 0)
            if (j) assert.ok(Math.abs(m.z - way[j - 1].z) < 2.76)
          }
          if (m.type === 'air') assert.equal(way[j - 1].type, 'ramp')
          prev = m.at - index * splitLength - i * 400
        }
      }
    }
    assert.ok(used.size >= 8)
  }
  assert.equal(sets.size, routes.length)
  assert.ok(count >= 209 && turns >= 100)
  console.log(count, 'signature sections +', turns, 'curvature-led sections')
})
test('After the streaming cache has rolled over, racing lines, airborne cues and inside markings agree', () => {
  const keyframes = [0, 15, 28, 69, 86, 93, 109, 174, 194, 252, 277, splits - 1]
  const first = keyframes.map((i) => JSON.stringify(sprint(i)))
  const all = along(0, total)
  let last = 0
  for (const item of all) {
    assert.ok(item.at - last >= 21)
    assert.ok(Math.abs(item.z) + 0.5 * item.width <= 5.12)
    last = item.at
  }
  for (const [j, i] of keyframes.entries()) {
    assert.equal(first[j], JSON.stringify(sprint(i)))
    for (const turn of sweep(i)) assert.equal(curvePaint(turn.at), turn.side)
    const pod = podAt(i)
    if (pod) assert.ok(pod.at > i * splitLength && pod.at < (i + 1) * splitLength)
  }
  assert.equal(last, total)
})
