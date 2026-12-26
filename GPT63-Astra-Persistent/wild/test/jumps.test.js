import test from 'node:test'
import assert from 'node:assert/strict'
import { archive } from '../race/archive.js'
import { race } from '../race/run.js'
import { inChannel, breakwater, sprint, along } from '../race/lines.js'
import { total } from '../race/course.js'
import { racer, stepRider, jump } from '../race/motion.js'
import { centre } from '../coast/track.js'
import { terrainPoint } from '../coast/terrain.js'
import { stripGeometry } from '../coast/asphalt.js'

test('The first flight passes over water with a real cut in both the asphalt and terrain', () => {
  const first = sprint(0).find((m) => m.cut)
  const gap = breakwater(first)
  assert.ok(gap.from > first.at && gap.to - gap.from > 26)
  const k = (gap.from + gap.to) * 0.5
  assert.ok(terrainPoint(k, 2, -1).y < 0 && terrainPoint(k, 2, 1).y < 0)
  for (const d of [48, 96]) {
    const g = stripGeometry(d, centre(d))
    const geometry = g.getAttribute('carriageway')
    for (let i = 0; i < g.index.count; i += 3) {
      const x =
        (geometry.getX(g.index.getX(i)) +
          geometry.getX(g.index.getX(i + 1)) +
          geometry.getX(g.index.getX(i + 2))) /
        3
      assert.ok(!inChannel(x))
    }
    g.dispose()
  }
  const tour = race(archive())
  let airborne = 0
  for (let i = 0; i < 13 * 120; i++) {
    const p = tour.update(1 / 120)
    for (const who of p.all)
      if (inChannel(who.d)) {
        assert.ok(who.air && who.lift > 0.279)
        airborne++
      }
  }
  assert.ok(airborne > 201)
})
test('A diving or braking rider has enough updraft to pass every launch apron', () => {
  const channels = along(0, total).filter((m) => m.cut)
  assert.ok(channels.length >= 50)
  for (let n = 0; n < channels.length; n++) {
    const m = channels[n]
    const split = breakwater(m)
    const s = racer(0, m.at - 31, -3.61)
    s.v = 10
    let crossed = false
    for (let i = 0; i < 949 && s.d < split.to + 4; i++) {
      if (i === 117 && n % 2 === 0) jump(s)
      stepRider(s, 1 / 120, { side: n % 2 ? 1 : -1, brake: true })
      if (inChannel(s.d)) {
        assert.ok(s.lift > 0.27 && s.air, 'Gap ' + m.at + ' at ' + s.d)
        crossed = true
      }
    }
    assert.ok(crossed && s.d >= split.to + 4)
  }
})
