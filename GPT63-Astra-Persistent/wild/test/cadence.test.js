import test from 'node:test'
import assert from 'node:assert/strict'
import { TAU, V, T, cos, sin } from '../lib/space.js'
import { legFrame, tibia, tarsus, femur, heel } from '../animal/legs.js'
import {
  axle,
  bottom,
  center,
  crank,
  links,
  pitch,
  ratio,
  big,
  small,
  radius,
  crankAngle,
  stay,
  circuit,
  spindle,
  pedalPitch,
  pedalZ,
} from '../cycle/fit.js'

const precise = (a, b, e = 1e-10) => assert.ok(Math.abs(a - b) < e, a + ' vs ' + b)
test('Both pedals and the rear hub agree on every chain pitch', () => {
  precise(circuit(stay), pitch * links)
  precise(Math.hypot(center + axle, bottom - radius), stay)
  precise(ratio * big, small)
  for (let j = 0; j < 128; j++) {
    const phi = crankAngle(j * 23.5)
    const a = spindle(phi, 1),
      b = spindle(phi, -1)
    precise(a.x + b.x, 2 * center)
    precise(a.y + b.y, 2 * bottom)
    precise(a.z, -b.z)
    precise(a.distanceTo(V(center, bottom, pedalZ)), crank)
    precise(b.distanceTo(V(center, bottom, -pedalZ)), crank)
  }
})
test('Bone lengths, joint orientation and clearance remain stable over a complete loaded turn', () => {
  const frame = new T.Group()
  const right = V(0, 0, 1)
  let excursion = 0
  for (let j = 0; j <= 2048; j++) {
    const a = (j * TAU) / 2048
    frame.position.set(0.003 * sin(a), 0.0074 * cos(a * 2 - 0.6), 0.0073 * sin(a))
    frame.rotation.x = 0.009 * sin(a + 0.43)
    for (const side of [1, -1]) {
      const { foot, hock, knee, hip, pedal, pitch: slope } = legFrame(a, side, frame)
      precise(foot.distanceTo(hock), tarsus)
      precise(hock.distanceTo(knee), tibia)
      precise(knee.distanceTo(hip), femur)
      assert.ok(hock.x < knee.x)
      assert.ok(hock.y < knee.y && hock.y > foot.y)
      assert.ok(Math.abs(hock.z) > 0.14 && Math.abs(foot.z) > 0.14)
      assert.ok(hock.x > -0.398)
      const base = heel.clone().applyAxisAngle(right, pedalPitch(a, side)).add(spindle(a, side))
      precise(foot.distanceTo(base), 0)
      precise(Math.abs(pedal.z), pedalZ)
      assert.ok(Math.abs(slope) < 0.15)
      excursion = Math.max(excursion, foot.distanceTo(knee))
    }
  }
  assert.ok(excursion < tibia + tarsus - 0.032)
})
