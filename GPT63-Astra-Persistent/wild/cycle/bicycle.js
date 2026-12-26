import { mailBags } from './panniers.js'
import { group } from '../lib/space.js'
import { workshop } from './finish.js'
import { crankAngle } from './fit.js'
import { wheel, axleHardware } from './wheels.js'
import { drive } from './drive.js'
import { frame, frontFork, steering } from './frame.js'
import { saddle } from './saddle.js'
import { brake, guards } from './guards.js'
import { handlebar } from './controls.js'
import { lamp, rearLamp } from './light.js'

export function bicycle(parent, { carrier = mailBags } = {}) {
  const root = group(parent, 'Astra touring bicycle')
  const m = workshop()
  frame(root, m)
  const steer = steering(root)
  frontFork(steer.assembly, m)
  const back = wheel(root, m, true)
  const front = wheel(steer.assembly, m, false)
  axleHardware(root, m, true)
  axleHardware(steer.assembly, m, false)
  const engine = drive(root, m)
  const seat = saddle(root, m)
  guards(root, m, true)
  guards(steer.assembly, m, false)
  const brakeRear = brake(root, m, true)
  const brakeFront = brake(steer.assembly, m, false)
  const handle = handlebar(steer.assembly, m, brakeFront, brakeRear)
  const headlight = lamp(steer.assembly, m)
  const tail = rearLamp(root, m)
  const bags = carrier(root, m)
  function ride(
    distance,
    {
      speed = 0,
      steering: angle = 0,
      braking = 0,
      lamps = 0,
      bellTime = -1,
      t = 0,
      dispatch = false,
      driveDistance = distance,
    } = {},
  ) {
    const phase = crankAngle(driveDistance)
    back.roll(distance, speed)
    front.roll(distance, speed)
    steer.turn(angle)
    engine.move(driveDistance, phase)
    handle.actuate(braking, bellTime)
    headlight(lamps)
    tail(lamps, braking)
    bags.update(t, speed, braking, dispatch)
    return phase
  }
  ride(0)
  return { root, m, seat, steer, ride, engine, bags }
}
