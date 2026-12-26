import { group, clamp, sin } from '../lib/space.js'
import { pelican } from '../animal/pelican.js'
import { bicycle } from '../cycle/bicycle.js'

export function courier(parent, options) {
  const root = group(parent, 'The postal rider')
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
      steering = 0.0057 * sin(t * 1.92),
    } = state
    const effort = state.effort ?? clamp(speed * 0.24)
    const phase = bike.ride(distance, { ...state, t, steering: steering * effort })
    animal.pose(t, phase, { look, nod, effort, bank, flight, attitude })
    return phase
  }
  animate(0, 0)
  return { root, bike, animal, animate }
}
