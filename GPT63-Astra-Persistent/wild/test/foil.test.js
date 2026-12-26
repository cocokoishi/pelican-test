import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { T, V } from '../lib/space.js'
import { LEG, total, splits, splitLength, routeAt } from '../race/course.js'
import { markers, openSkyLine } from '../race/markers.js'
import { sprint } from '../race/lines.js'
import { finishParty, podiumOffsets } from '../effects/foil.js'
import { track } from '../coast/track.js'
import { race } from '../race/run.js'
import { archive } from '../race/archive.js'

test('Jump exits have an unobstructed aerial line and paint follows the surveyed camber', () => {
  const pairs = new Map()
  let clear = 0
  for (let i = 0; i < splits; i++) {
    const list = sprint(i)
    const end = list.at(-1)
    const high = openSkyLine(end)
    if (high) clear++
    assert.equal(
      high,
      list.some((q) => q.type === 'ramp' && q.at >= end.at - 243),
    )
    pairs.set(high, end)
  }
  assert.ok(clear > 80 && clear < splits - 19)
  const posts = markers(new T.Scene())
  const offset = V()
  for (const [high, end] of pairs) {
    const s = race(archive()).state
    s.d = end.at - 27
    const frame = track(s.d)
    posts.update(s, frame.origin)
    posts.host.updateMatrixWorld(true)
    const marker = posts.active.get(end.id)
    assert.equal(marker.root.userData.openAir, high)
    let checks = 0,
      minDistance = 1000
    marker.root.traverseVisible((node) => {
      if (!node.isMesh) return
      const p = node.geometry.attributes.position
      const target = track(end.at)
      for (let k = 0; k < p.count; k++) {
        const site = offset.fromBufferAttribute(p, k).applyMatrix4(node.matrixWorld).add(frame.origin)
        if (node.name === 'Finish paint') {
          const coord = site.sub(target.origin)
          const z = coord.dot(target.right)
          const vertical = coord.dot(target.up) + 0.00128 * z * z
          assert.ok(vertical > 0.004 && vertical < 0.042)
          checks++
        } else {
          const side = site.sub(target.origin).dot(target.right)
          minDistance = Math.min(minDistance, Math.abs(side))
        }
      }
    })
    assert.ok(checks >= 42)
    if (high) assert.ok(minDistance > 5.89)
  }
  assert.ok(!openSkyLine(sprint(splits - 1).at(-1)))
})
test('Finish volleys anchor to three different curves of the runout and rewind cleanly', () => {
  const scene = new T.Scene()
  const party = finishParty(scene)
  let s = { d: total - 86, clock: 2, route: routeAt(total - 86) }
  const start = track(s.d)
  party.update(s, start)
  assert.equal(party.lines.length, 3)
  assert.ok(party.lines.every((line) => !line.effect.foil.visible))
  s.salvo = { at: total, start: 1.73, line: 2.19 }
  s.clock = 2.813
  s.d = total + 14.026
  const frame = track(s.d)
  party.update(s, frame)
  let foilCount = 0
  for (let i = 0; i < party.lines.length; i++) {
    const line = party.lines[i]
    const anchor = track(total + podiumOffsets[i])
    assert.ok(line.base.position.distanceTo(anchor.origin.clone().sub(frame.origin)) < 0.0001)
    assert.ok(line.effect.foil.visible)
    const geo = line.effect.foil.geometry
    assert.ok(geo.isInstancedBufferGeometry)
    for (const name of ['toss', 'curl', 'stripInk']) {
      const data = geo.attributes[name]
      assert.equal(data.count, geo.instanceCount)
      assert.ok(data.isInstancedBufferAttribute && data.array.every(Number.isFinite))
    }
    foilCount += geo.instanceCount
  }
  assert.equal(foilCount, 3250)
  s.d = 113
  s.route = routeAt(s.d)
  s.salvo = null
  party.update(s, track(s.d))
  assert.ok(!party.root.visible)
  s.d = LEG - 8
  s.salvo = { at: LEG, start: s.clock - 0.37, line: null }
  party.update(s, track(s.d))
  assert.equal(party.lines.filter((q) => q.base.visible).length, 1)
  assert.ok(party.lines[0].effect.foil.visible)
})
test('A coast salute is timed from the rider and never repeats on a regular timing line', () => {
  const saved = archive()
  const log = []
  const game = race(saved, (kind, s) => {
    if (kind === 'salvo') log.push(s.d)
  })
  game.update(73, { boost: true })
  assert.equal(log.length, 0)
  saved.data.checkpoint = 11
  game.restart()
  assert.equal(game.state.d, LEG - splitLength)
  game.update(69, { boost: true })
  assert.equal(log.length, 1)
  assert.ok(LEG - log[0] > 6 && LEG - log[0] < 34)
  assert.equal(game.state.salvo, null)
})
