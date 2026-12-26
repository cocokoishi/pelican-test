import { strict as assert } from 'node:assert'
import test from 'node:test'
import { journey } from '../src/journey.js'
import { SPEED, LEG, total, routes, moment } from '../src/routes.js'
import { visitors, flightAt } from '../src/pilots.js'
import { T } from '../src/shape.js'
const store = new Map()
globalThis.localStorage = { getItem: (k) => store.get(k), setItem: (k, v) => store.set(k, v) }
test('Every leg has four filmable courier flights in the starting camera, in landscape and portrait', () => {
  const scene = new T.Scene(),
    fly = visitors(scene)
  for (const aspect of [16 / 9, 4 / 3, 1, 0.7, 390 / 844]) {
    const camera = new T.PerspectiveCamera(30, aspect, 0.1, 220)
    const dist = 11.93 * Math.max(1, 0.917 / aspect)
    camera.position.set(
      Math.sin(0.375) * Math.cos(0.08) * dist,
      2.11 + Math.sin(0.08) * dist,
      Math.cos(0.375) * Math.cos(0.08) * dist,
    )
    camera.lookAt(0, 2.11, 0)
    for (const a of routes) {
      const seen = new Set()
      for (let local = 0; local < LEG; local += 6) {
        const d = a.i * LEG + local,
          s = moment(d),
          f = flightAt(s)
        if (f && fly(s, d / SPEED, camera)) seen.add(f.k)
      }
      assert.equal(seen.size, 4, a.name + ' ' + aspect)
    }
  }
})
test('Frame-by-frame clock simulation of 3h12 at 60 Hz with events and periodic restarts', () => {
  store.clear()
  let game = journey()
  let ticks = 0,
    shots = 0
  const frames = (total / SPEED) * 60
  while (!game.state().finished && ticks < frames + 5) {
    const state = game.advance(1 / 60)
    ticks++
    if (state.event?.perfect && !state.event.golden) assert.ok(game.ring())
    if (flightAt(state) && !game.portraits[state.route.i]) {
      assert.equal(state.event, null)
      shots++
      assert.ok(game.photograph(state.route.i, 'data:image/jpeg;base64,YWJj'))
    }
    if (ticks % 27000 === 0) {
      game.save()
      game = journey()
    }
  }
  assert.ok(Math.abs(ticks - frames) <= 1, JSON.stringify([game.progress, total, ticks, frames, shots]))
  assert.equal(game.progress, total)
  assert.equal(shots, 24)
  assert.equal(game.gold, 192)
  assert.equal(game.count, 192)
  assert.ok(game.unlocked(8))
  assert.equal(journey().portraits.filter(Boolean).length, 24)
})
test('Travel backups merge without rolling back progress, clearing pictures or trusting malformed data', () => {
  store.clear()
  const a = journey(),
    b = journey()
  a.advance(136)
  assert.ok(a.photograph(0, 'data:image/jpeg;base64,YWJj'))
  b.advance(78)
  b.save()
  assert.equal(journey().progress, a.progress)
  assert.equal(b.importSave(a.exportSave()), true)
  assert.equal(b.progress, a.progress)
  assert.equal(b.portraits[0], a.portraits[0])
  const old = b.exportSave()
  for (const invalid of [
    '{}',
    'null',
    '<markup>',
    old.replace('image/jpeg', 'image/html'),
    old.replace('"stamps":[]', '"stamps":[900]'),
  ]) {
    assert.equal(b.importSave(invalid), false)
    assert.equal(old, b.exportSave())
  }
})
