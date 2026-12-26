import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { T, V } from '../lib/space.js'
import { along, verge, sprint } from '../race/lines.js'
import { total } from '../race/course.js'
import { canPreload, jump, racer, stepRider } from '../race/motion.js'
import { insidePlate } from '../race/fork.js'
import { markers } from '../race/markers.js'
import { track } from '../coast/track.js'
import { race } from '../race/run.js'
import { archive } from '../race/archive.js'

const choices = along(0, total).filter((piece) => piece.alternate)
test('The airborne and ground opportunities leave passing room, never across a missing roadway', () => {
  let left = 0,
    right = 0,
    flags = 0
  assert.equal(choices[0].at, 529)
  for (const m of choices) {
    const deck = m.alternate
    assert.equal(m.type, 'ramp')
    assert.ok(!m.cut)
    assert.equal(deck.type, 'pad')
    assert.equal(deck.at, m.at)
    assert.ok(Math.abs(deck.z) < verge && Math.abs(deck.z) + 0.5 * deck.width < 4.802)
    assert.ok(Math.abs(deck.z - m.z) - 0.5 * (deck.width + m.width) > 0.364)
    assert.ok(deck.width > 1.79)
    if (deck.z < 0) left++
    else right++
    assert.equal(insidePlate(m, m.z), false)
    assert.equal(insidePlate(m, deck.z), true)
    if (deck.airGate !== -1) {
      const gate = sprint(m.split).find((x) => x.id === deck.airGate)
      assert.equal(gate.type, 'air')
      assert.ok(gate.at > m.at)
      flags++
    }
  }
  assert.ok(left > 170 && right > 170 && flags > 77)
  console.log(choices.length, 'forks', left, 'left', right, 'right', flags, 'airborne exits')
})
test('Same incoming speed, distinct choices and one payout on all surveyed split ramps', () => {
  for (const m of choices) {
    for (const low of [true, false]) {
      const start = m.at - 13
      const p = racer(0, start, low ? m.alternate.z : m.z)
      const calls = []
      assert.equal(p.next.id, m.id)
      p.v = 31
      assert.equal(canPreload(p), !low)
      if (!low) jump(p)
      const end =
        low && m.alternate.airGate >= 0
          ? sprint(m.split).find((q) => q.id === m.alternate.airGate).at + 1
          : m.at + 1
      while (p.d < end) stepRider(p, 1 / 120, { boost: true }, (kind, who, d) => calls.push({ kind, ...d }))
      assert.equal(p.highLines + p.lowLines, 1)
      assert.equal(p.lowLines, +low)
      assert.equal(p.air, !low)
      assert.equal(p.rampFlight, !low)
      assert.equal(calls.filter((t) => t.kind === 'pad' || t.kind === 'lift').length, 1)
      assert.ok(!calls.some((c) => c.kind === 'wide'))
      if (low) assert.ok(calls.some((x) => x.level && x.perfect) && p.bypassed === -1)
    }
  }
})
test('Once the rising side is above the tyre, a late turn follows the wall instead of teleporting up it', () => {
  const m = choices[0]
  const edge = m.z - 0.5 * m.width
  for (const sign of [-1, 1]) {
    const p = racer(0, m.at - 7.56, edge + sign * 0.0048)
    p.lateral = -sign * 4.27
    p.v = 27
    const calls = []
    for (let i = 0; i < 50 && p.d < m.at; i++) {
      stepRider(p, 1 / 120, { side: -sign }, (t) => calls.push(t))
      assert.ok((p.lane - edge) * sign > 0)
      if (sign < 0) assert.ok(p.lift < 0.1)
    }
    assert.ok(calls.includes('grind'))
    assert.equal(p.air, sign > 0)
  }
})
test('The alternate plate in the geometry uses the same lane and height as the physics', () => {
  const course = markers(new T.Scene())
  const s = race(archive()).state
  const piece = choices[0]
  s.d = piece.at - 19
  const pose = track(s.d)
  course.update(s, pose.origin)
  course.host.updateMatrixWorld(true)
  const mark = course.active.get(piece.id)
  let have = false
  mark.root.traverse((node) => {
    if (node.material?.name !== 'Amber sprint plates') return
    have = true
    const line = track(piece.at)
    const points = node.geometry.attributes.position
    for (let i = 0; i < points.count; i++) {
      const p = V()
        .fromBufferAttribute(points, i)
        .applyMatrix4(node.matrixWorld)
        .add(pose.origin)
        .sub(line.origin)
      const dz = p.dot(line.right)
      assert.ok(Math.abs(dz - piece.alternate.z) < piece.alternate.width * 0.5 + 0.326)
      assert.ok(Math.abs(p.dot(line.up)) < 0.26)
    }
  })
  assert.ok(have)
})
