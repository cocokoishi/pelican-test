import { sin, cos, group } from '../lib/space.js'
import { trunk } from './body.js'
import { wings } from './wings.js'
import { legs } from './legs.js'

// The pelvis moves slightly with cadence. Both toe pads stay pinned to
// their own pedals during a head turn, lean, wing stroke or braking action.
export function pelican(parent) {
  const root = group(parent, 'White pelican')
  const bird = trunk(root)
  const spread = wings(bird.torso, bird.m)
  const feet = legs(root, bird.m)
  function pose(
    t,
    phase,
    {
      look,
      nod = 0,
      flight = 0,
      leftLimit = 1,
      rightLimit = 1,
      bank = 0,
      effort = 1,
      attitude = 0,
      steering = 0,
      braking = 0,
      tuck = 0,
      squint = 0,
    } = {},
  ) {
    const yaw = look ?? 0.037 + 0.049 * sin(t * 0.877) + 0.018 * cos(2.053 * t)
    bird.pose(t, phase, { look: yaw, nod, flight, effort, attitude, tuck, squint })
    spread(t, flight, bank, effort, steering, braking, leftLimit, rightLimit)
    feet.step(phase, bird.torso)
  }
  pose(0, -0.753)
  return { root, bird, feet, pose }
}
