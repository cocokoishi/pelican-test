import { group, clamp, sin } from '../lib/space.js'
import { pelican } from '../animal/pelican.js'
import { bicycle } from '../cycle/bicycle.js'

export function courier(parent, options) {
  const root = group(parent, 'Racing pelican')
  const bike = bicycle(root, options)
  const animal = pelican(root)
  function animate(t, distance, state = {}) {
    const {
      speed = 0,
      flight = 0,
      attitude = 0,
      bank = 0,
      look,
      nod,
      tuck = 0,
      squint = 0,
      steering = 0.0057 * sin(t * 1.92),
    } = state
    const effort = state.effort ?? clamp(speed * 0.24)
    const phase = bike.ride(distance, { ...state, t, steering: steering * effort })
    animal.pose(t, phase, {
      look,
      nod,
      effort,
      bank,
      flight,
      leftLimit: state.leftLimit,
      rightLimit: state.rightLimit,
      tuck,
      squint,
      attitude,
      steering: steering * effort,
      braking: state.braking || 0,
    })
    return phase
  }
  animate(0, 0)
  return { root, bike, animal, animate }
}
