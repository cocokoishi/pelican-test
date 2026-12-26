import test from 'node:test'
import { strict as assert } from 'node:assert'
import { T } from '../src/shape.js'
import { radius } from '../src/bike.js'
import {
  arc,
  count,
  deck,
  halfAxle,
  place,
  seatHeight,
  stepTime,
  tau,
  transit,
  orbitClock,
} from '../src/planet/orbit.js'
const close = (a, b, eps = 1e-8) => assert.ok(Math.abs(a - b) < eps, a + ' != ' + b)

test('The bicycle rolls on both contact patches and visits a continuous Z-axis ring', () => {
  for (let s = -2; s < 24; s += 0.025) {
    const k = transit(s)
    close(k.angle, arc * s)
    close(transit(s + count).distance - k.distance, tau * deck)
    for (const side of [-1, 1]) close(Math.hypot(side * halfAxle, seatHeight + radius) - radius, deck)
    const axis = new T.Vector3(0, 0, 1)
    for (const latitude of [-0.25, 0, 0.6, 1.28]) {
      const obj = place(new T.Group(), k.angle, latitude, deck)
      const up = new T.Vector3(0, 1, 0).applyQuaternion(obj.quaternion)
      const forward = new T.Vector3(1, 0, 0).applyQuaternion(obj.quaternion)
      close(obj.position.clone().normalize().distanceTo(up), 0)
      close(forward.dot(up), 0)
      close(forward.applyAxisAngle(axis, k.angle).distanceTo(new T.Vector3(1, 0, 0)), 0)
    }
  }
})
test('An entire miniature tour circles the planet in 72 seconds at any frame rate', () => {
  for (const hz of [12, 30, 60, 120]) {
    const clock = orbitClock(0),
      stops = new Set()
    for (let f = 0; f < count * stepTime * hz; f++) {
      clock.advance(1 / hz)
      stops.add(clock.stop)
    }
    assert.equal(stops.size, count)
    close(clock.position, count)
    close(clock.time, 72)
    assert.equal(clock.stop, 0)
  }
})
test('Turning to a specific station takes the short route and pauses until resumed', () => {
  const clock = orbitClock()
  clock.seek(23)
  assert.equal(clock.running, false)
  assert.equal(clock.stop, 23)
  assert.ok(clock.moving)
  clock.advance(4)
  close(clock.position, -1)
  assert.ok(!clock.moving)
  clock.seek(0)
  clock.advance(0.016)
  assert.ok(clock.position > -1 && clock.position < 0)
  clock.spin(2.6)
  assert.ok(!clock.moving)
  clock.seek(clock.stop)
  clock.advance(4)
  close(clock.position, 2)
  clock.play(true)
  clock.advance(3, 2)
  close(clock.position, 4)
  clock.play(false)
  clock.advance(3)
  close(clock.position, 4)
})
