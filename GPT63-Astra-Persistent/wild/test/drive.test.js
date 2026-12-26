import test from 'node:test'
import assert from 'node:assert/strict'
import { TAU, V, T, wrap, atan2 } from '../lib/space.js'
import {
  positionOnChain,
  smallArc,
  largeArc,
  straight,
  travel,
  sprocketClock,
  drivetrainChain,
} from '../cycle/chain.js'
import { count, lace, step, hubPlate } from '../cycle/spokes.js'
import {
  axle,
  center,
  radius,
  bottom,
  restingPhase,
  crankAngle,
  driveZ,
  pitch,
  links,
  big,
  small,
  ringTeeth,
  rearTeeth,
} from '../cycle/fit.js'
import { workshop } from '../cycle/finish.js'

test('The chain is periodic with C1 tangency at all four junctions', () => {
  assert.ok(Math.abs(2 * straight + largeArc + smallArc - travel) < 1e-12)
  const h = 1e-7
  for (const t of [0, straight, straight + largeArc, 2 * straight + largeArc, travel]) {
    const q = positionOnChain(t),
      a = positionOnChain(t - h),
      b = positionOnChain(t + h)
    const approach = q.clone().sub(a).divideScalar(h)
    const leave = b.clone().sub(q).divideScalar(h)
    assert.ok(approach.distanceTo(leave) < 3e-6)
    assert.ok(Math.abs(leave.length() - 1) < 1e-7)
    assert.ok(q.distanceTo(positionOnChain(t + travel)) < 1e-9)
    assert.ok(q.distanceTo(positionOnChain(t - travel)) < 1e-9)
    assert.equal(q.z, driveZ)
  }
})
test('Roller centres sit in tooth valleys on both sprockets at every distance', () => {
  const verify = (p, x, y, R, n, offset) => {
    const a = atan2(p.y - y, p.x - x)
    const teeth = wrap(((a - offset) * n) / TAU)
    assert.ok(Math.abs(teeth - 0.5) < 1e-7)
    assert.ok(Math.abs(Math.hypot(p.x - x, p.y - y) - R) < 1e-9)
  }
  for (const distance of [0, 0.00451, 0.0271, 0.434, 1.42, 6.34, 51.81, 2880, 69120]) {
    const theta = crankAngle(distance)
    const advance = (restingPhase - theta) * big
    for (let j = 0; j < links; j++) {
      const a = advance + j * pitch,
        u = wrap(a, travel)
      const p = positionOnChain(a)
      const next = positionOnChain(a + pitch)
      const chord = next.distanceTo(p)
      assert.ok(chord < pitch + 1e-9 && chord > pitch * 0.9965)
      if (u >= straight && u <= straight + largeArc)
        verify(p, center, bottom, big, ringTeeth, theta + sprocketClock.ring)
      if (u >= 2 * straight + largeArc)
        verify(p, -axle, radius, small, rearTeeth, sprocketClock.rear - distance / radius)
    }
  }
})
test('The 36 spoke holes are used once each and directions alternate around both flanges', () => {
  const seat = new Set()
  for (let i = 0; i < count; i++) {
    const { elbow, nipple, side, trailing, index, pin } = lace(i, 0.04, 0)
    const end = atan2(nipple.y, nipple.x)
    seat.add(index)
    assert.equal(index % 2, i % 2)
    assert.equal(Math.sign(elbow.z), side)
    assert.ok(Math.abs(Math.hypot(elbow.x, elbow.y) - hubPlate) < 1e-12)
    assert.ok(Math.abs(wrap(end - pin - step * 6 * trailing + Math.PI, TAU) - Math.PI) < 1e-11)
    assert.equal(lace((i + 2) % count, 0.04, 0).trailing, -trailing)
  }
  assert.equal(seat.size, count)
})
test('Every moving side plate uses a local matrix ending on its next pin', () => {
  const moving = drivetrainChain(new T.Group(), workshop())
  for (const distance of [0, 0.513, 1.03, 69119.992]) {
    moving.move(crankAngle(distance))
    moving.root.traverse((obj) => {
      if (!obj.isInstancedMesh) return
      const mat = new T.Matrix4()
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, mat)
        const j = i * 2 + (obj.name.endsWith('outer') ? 1 : 0)
        assert.ok(V().applyMatrix4(mat).distanceTo(moving.pins[j]) < 1e-7)
        assert.ok(
          V(pitch, 0, 0)
            .applyMatrix4(mat)
            .distanceTo(moving.pins[j + 1]) < 1e-7,
        )
        assert.ok(mat.determinant() > 0.9965)
      }
    })
  }
})
