import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { jump, racer, stepRider } from '../race/motion.js'
import { race } from '../race/run.js'
import { archive } from '../race/archive.js'
import { sprint } from '../race/lines.js'
import {
  foamContact,
  pieceMotion,
  unitHeight,
  padCount,
  partCentre,
  frontEdge,
  rebound,
} from '../race/foam.js'
import { V, T } from '../lib/space.js'
import { markers } from '../race/markers.js'
import { track } from '../coast/track.js'

const mark = sprint(0).find((x) => x.type === 'hurdle')
test('The rolling front tyre ejects a barrier before the axle crosses its foot', () => {
  for (const speed of [8, 17, 26, 34, 42]) {
    for (const delta of [0, 0.193, -0.743, 0.616, -1.26]) {
      const p = racer(0, mark.at - 3, mark.z + delta)
      p.v = speed
      const seen = []
      while (p.d < mark.at + 1)
        stepRider(p, 1 / 120, { boost: true }, (type, r, details) =>
          seen.push({ type, r: r.d, after: r.v, ...details }),
        )
      assert.equal(seen.length, 1)
      const hit = seen[0]
      assert.equal(hit.type, 'impact')
      assert.ok(hit.r <= mark.at - 0.697 && hit.r >= mark.at - frontEdge)
      assert.ok(hit.damage.speed > hit.after)
      assert.equal(hit.after, Math.max(7.77, hit.damage.speed * 0.718))
      assert.equal(hit.damage.side, delta >= 0 ? 1 : -1)
      assert.ok(hit.damage.clock < p.clock)
      assert.equal(hit.damage.along, mark.at - frontEdge)
      assert.equal(p.wrecks.get(mark.id), hit.damage)
    }
  }
})
test('A trailing rider can pass through an opened lane and a restart clears debris', () => {
  const game = race(archive()),
    s = game.state
  const run = racer(2, mark.at - 4, mark.z)
  run.wrecks = s.wrecks
  for (let i = 0; i < 23; i++) stepRider(run, 1 / 120)
  assert.equal(run.wrecks.get(mark.id).who, 2)
  const tail = racer(0, mark.at - 13, mark.z)
  tail.wrecks = run.wrecks
  while (tail.d < mark.at + 3) stepRider(tail, 1 / 120)
  assert.ok(tail.v > 19 && tail.damage === 0)
  assert.ok(s.pack.every((x) => x.wrecks === s.wrecks))
  game.restart()
  assert.ok(s.pack.every((x) => x.wrecks === s.wrecks))
  assert.equal(s.wrecks.size, 0)
  const jumper = racer(0, mark.at - 13, mark.z)
  jump(jumper)
  const log = []
  while (jumper.d < mark.at) stepRider(jumper, 1 / 120, {}, (t, r, d) => log.push({ t, d }))
  assert.ok(log.some((e) => e.t === 'clear' && e.d.above))
  assert.equal(jumper.wrecks.size, 0)
})
test('Six modules split away from the wheel, rebound, and settle on the road surface', () => {
  for (const v of [11, 20, 38, 42.11]) {
    const p = racer(0, mark.at - frontEdge, mark.z)
    p.v = v
    const hit = foamContact(p, mark, p.d, p.clock)
    for (let k = 0; k < padCount; k++) {
      const start = pieceMotion(hit, k, 0)
      assert.ok(Math.abs(start.z - partCentre(mark.width, k)) < 0.00001)
      assert.equal(start.y, unitHeight)
      assert.equal(start.x, 0)
      const finish = pieceMotion(hit, k, 3)
      assert.ok(finish.x > 0 && finish.x < 20)
      assert.ok(Math.abs(finish.y - unitHeight) < 0.001)
      assert.ok(Math.abs(finish.z) > 3)
      let prev = start
      for (let n = 1; n <= 336; n++) {
        const t = n / 120
        const state = pieceMotion(hit, k, t)
        assert.ok(state.y > 0.163)
        assert.ok(state.x >= prev.x)
        assert.ok(Math.abs(state.z) >= Math.abs(prev.z))
        assert.ok(Math.abs(state.x - prev.x) < 0.344)
        assert.ok(Math.abs(state.y - prev.y) < 0.121)
        assert.ok(Math.abs(state.rx - prev.rx) < 0.517)
        assert.ok(Math.abs(state.rz - prev.rz) < 0.517)
        prev = state
      }
    }
  }
  const peaks = []
  for (let t = 0; t < 2; t += 0.002) {
    const [y, n] = rebound(t, 5)
    peaks[n] = Math.max(peaks[n] || 0, y)
  }
  assert.ok(peaks[0] > 1 && peaks[1] < 0.2 && peaks[1] > 0.1 && peaks[2] < 0.04)
})
test('Marker transforms follow the shared crash and rewind back to the intact tape', () => {
  const root = new T.Scene()
  const game = race(archive())
  const s = game.state
  s.d = mark.at - 2
  s.lane = mark.z
  const hit = foamContact(s, mark, mark.at - frontEdge, s.clock)
  const events = markers(root)
  const origin = track(s.d).origin
  events.update(s, origin)
  const obstacle = events.active.get(mark.id).movable
  assert.ok(obstacle.whole.visible && !obstacle.loose.visible)
  s.wrecks.set(mark.id, hit)
  events.update(s, origin)
  assert.equal(obstacle.units.length, padCount)
  assert.ok(obstacle.loose.visible && !obstacle.whole.visible)
  for (const [i, unit] of obstacle.units.entries()) {
    assert.ok(unit.position.distanceTo(V(0, unitHeight, partCentre(mark.width, i))) < 0.007)
  }
  for (let j = 0; j < 144; j++) {
    s.clock += 1 / 60
    events.update(s, origin)
    root.updateMatrixWorld()
    for (const obj of obstacle.units) assert.ok(obj.matrixWorld.elements.every(Number.isFinite))
  }
  s.wrecks.clear()
  events.update(s, origin)
  assert.ok(obstacle.whole.visible && !obstacle.loose.visible)
  const geo = obstacle.units[0].children[0].geometry
  let freed = false
  geo.addEventListener('dispose', () => {
    freed = true
  })
  s.d += 1027
  events.update(s, track(s.d).origin)
  s.d = mark.at - 3
  events.update(s, origin)
  assert.ok(!freed)
  assert.equal(events.active.get(mark.id).movable.units[0].children[0].geometry, geo)
})
