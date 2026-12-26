// The post road is a great circle about the Z axis. A clockwise heading
// from the north of the screen runs along +X, the bicycle's forward axis.
import { routes } from '../routes.js'
import { radius, halfWheelbase } from '../dimensions.js'

export const count = routes.length
export const tau = 2 * Math.PI
export const arc = tau / count
export const seaLevel = 9.72
export const deck = 10.73
export const halfAxle = halfWheelbase
export const stepTime = 3
export const wrap = (v, n = count) => ((v % n) + n) % n
export const nearest = (v) => wrap(Math.floor(v + 0.5))
export const delta = (v) => wrap(v + count / 2) - count / 2
export const lon = (theta, latitude, r = seaLevel) => [
  r * Math.sin(theta) * Math.cos(latitude),
  r * Math.cos(theta) * Math.cos(latitude),
  r * Math.sin(latitude),
]
export function place(object, theta, latitude, r = seaLevel) {
  object.position.set(...lon(theta, latitude, r))
  object.rotation.set(latitude, 0, -theta, 'ZXY')
  return object
}

// The wheel centres lie on a chord, not on the tangent at its midpoint.
// Both tyres must touch the curved deck and roll without slipping as it turns.
export const seatHeight = Math.sqrt((deck + radius) ** 2 - halfAxle ** 2) - radius
export function transit(position) {
  const angle = position * arc
  const distance = angle * deck
  return { angle, distance, phase: -distance * 0.625 - 0.9, i: nearest(position) }
}

export function orbitClock(start = 0, play = true) {
  let position = start,
    target = start,
    running = play
  let elapsed = 0
  return {
    get position() {
      return position
    },
    get stop() {
      return nearest(running ? position : target)
    },
    get time() {
      return elapsed
    },
    get running() {
      return running
    },
    get moving() {
      return running || Math.abs(position - target) > 1e-5
    },
    spin(dx) {
      running = false
      if (!Number.isFinite(dx)) return
      position += dx
      target = position
    },
    seek(i) {
      if (!Number.isInteger(i)) return
      running = false
      target = position + delta(i - position)
    },
    play(on) {
      running = !!on
      target = position
    },
    advance(dt, rate = 1) {
      if (!(dt > 0) || !Number.isFinite(dt)) return
      if (running) {
        elapsed += dt
        target = position += (dt * rate) / stepTime
      } else {
        position += (target - position) * (1 - Math.exp(-dt * 6.4))
        if (Math.abs(target - position) < 1e-5) position = target
      }
    },
  }
}
