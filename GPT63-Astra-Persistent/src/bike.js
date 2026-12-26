import { halfWheelbase, radius, crank } from './dimensions.js'
import { transmission } from './drive.js'
import { postbag } from './postbag.js'
import { T, group, egg, box, rod, ring, tube } from './shape.js'
const teal = 0x009e94,
  ink = 0x142739,
  ivory = 0xffe7b4,
  rubber = 0x253344,
  leather = 0x993d22
const metal = (color, metalness = 0.45) => new T.MeshStandardMaterial({ color, metalness, roughness: 0.28 })
const chrome = metal(0xd4e4ec),
  brass = metal(0xffb750, 0.32)
export { radius, crank }
export function bicycle(p) {
  const wheels = [],
    arms = []
  const bag = postbag(p),
    chain = transmission(p)
  for (const s of [-1, 1]) {
    const wheel = group(p, s * halfWheelbase, radius)
    wheels.push(wheel)
    ring(wheel, rubber, 0, 0, 0, 0.726, 0.074)
    ring(wheel, ivory, 0, 0, 0, 0.698, 0.074)
    ring(wheel, ink, 0, 0, 0, 0.643, 0.04)
    ring(wheel, chrome, 0, 0, 0, 0.622, 0.014)
    rod(wheel, chrome, [0, 0, -0.132], [0, 0, 0.132], 0.077)
    for (let i = 0; i < 28; i++) {
      const a = (i * Math.PI) / 14,
        d = i % 2 ? 1 : -1
      rod(
        wheel,
        chrome,
        [0.064 * Math.cos(a + d * 0.65), 0.064 * Math.sin(a + d * 0.65), d * 0.047],
        [0.616 * Math.cos(a), 0.616 * Math.sin(a), 0],
        0.006,
      )
    }
    for (const d of [-1, 1]) {
      ring(wheel, brass, 0, 0, d * 0.067, 0.721, 0.006)
      egg(wheel, ink, 0, 0, d * 0.14, 0.048, 0.048, 0.018)
    }
    rod(wheel, ink, [0, 0.615, 0], [0, 0.56, 0], 0.012)
  }
  const bb = [-0.26, 0.76, 0],
    seat = [-0.604, 1.72, 0],
    head = [1.005, 1.69, 0]
  for (const s of [-1, 1]) {
    const axle = [-halfWheelbase, radius, 0.11 * s]
    rod(p, teal, axle, [-0.26, 0.76, 0.07 * s], 0.034)
    rod(p, teal, axle, [-0.604, 1.72, 0.03 * s], 0.034)
    tube(
      p,
      teal,
      [
        [halfWheelbase, radius, 0.11 * s],
        [1.26, 0.96, 0.11 * s],
        [1.08, 1.48, 0.1 * s],
        [1.05, 1.56, 0.03 * s],
      ],
      0.043,
    )
  }
  rod(p, teal, bb, seat, 0.059)
  rod(p, teal, bb, [1.06, 1.52, 0], 0.069)
  rod(p, teal, seat, head, 0.052)
  rod(p, teal, [1.083, 1.46, 0], [0.966, 1.82, 0], 0.074)
  rod(p, brass, [1.084, 1.45, 0], [1.064, 1.51, 0], 0.078)
  rod(p, chrome, [0.96, 1.82, 0], [0.91, 2, 0], 0.044)
  rod(p, brass, [0.98, 1.78, 0], [0.96, 1.84, 0], 0.079)
  for (let i = 0; i < 3; i++)
    rod(p, ivory, [0.64 + 0.086 * i, 1.697, 0], [0.67 + 0.086 * i, 1.696, 0], 0.054)
  rod(p, chrome, seat, [-0.686, 1.95, 0], 0.046)
  egg(p, ink, -0.625, 1.92, 0, 0.34, 0.075, 0.18)
  egg(p, leather, -0.68, 1.97, 0, 0.36, 0.082, 0.215, -0.07)
  egg(p, leather, -0.45, 1.96, 0, 0.21, 0.055, 0.106)
  rod(p, chrome, [0.91, 2, 0], [1.105, 2.05, 0], 0.043)
  for (const s of [-1, 1]) {
    tube(
      p,
      chrome,
      [
        [1.105, 2.05, 0],
        [1.105, 2.07, 0.29 * s],
        [1.01, 2.13, 0.43 * s],
        [0.79, 2.13, 0.48 * s],
      ],
      0.037,
    )
    rod(p, leather, [1.015, 2.13, 0.43 * s], [0.775, 2.13, 0.49 * s], 0.061)
    egg(p, brass, 0.77, 2.13, 0.49 * s, 0.037, 0.062, 0.062)
    tube(
      p,
      ink,
      [
        [1.045, 2.11, 0.4 * s],
        [1.27, 1.89, 0.29 * s],
        [1.23, 1.63, 0.13 * s],
        [1.07, 1.52, 0.07 * s],
      ],
      0.009,
    )
  }
  // Thumb bell and brass striker on the handlebar
  rod(p, ink, [1.092, 2.086, 0.281], [1.092, 2.172, 0.281], 0.033)
  egg(p, brass, 1.092, 2.181, 0.281, 0.093, 0.061, 0.091)
  egg(p, ink, 1.092, 2.238, 0.281, 0.016, 0.014, 0.016)
  rod(p, ink, [1.02, 2.133, 0.327], [0.96, 2.183, 0.316], 0.01)
  const lamp = group(p, 1.21, 1.77)
  egg(lamp, ink, -0.022, 0, 0, 0.148, 0.134, 0.134)
  ring(lamp, brass, 0.085, 0, 0, 0.11, 0.018).rotation.y = Math.PI / 2
  egg(
    lamp,
    new T.MeshStandardMaterial({ color: 0xfff5ce, emissive: 0xffde8a, emissiveIntensity: 0.45 }),
    0.107,
    0,
    0,
    0.061,
    0.107,
    0.107,
  )
  rod(p, chrome, [-0.26, 0.76, -0.203], [-0.26, 0.76, 0.203], 0.079)
  const drive = group(p, -0.26, 0.76, 0.166)
  ring(drive, ink, 0, 0, 0, 0.218, 0.028)
  ring(drive, chrome, 0, 0, 0.021, 0.21, 0.009)
  for (let i = 0; i < 5; i++) {
    let a = (i * 2 * Math.PI) / 5
    rod(drive, ink, [0, 0, 0], [0.21 * Math.cos(a), 0.21 * Math.sin(a), 0], 0.025)
  }
  ring(p, ink, -halfWheelbase, radius, 0.165, 0.105, 0.021)
  for (const s of [-1, 1]) {
    const arm = group(p, -0.26, 0.76, s * 0.207)
    arms.push(arm)
    rod(arm, chrome, [0, 0, 0], [crank, 0, 0], 0.036)
    egg(arm, brass, 0, 0, s * 0.014, 0.055, 0.055, 0.021)
    rod(arm, chrome, [crank, 0, 0], [crank, 0, 0.23 * s], 0.025)
    const pedal = group(arm, crank, 0, 0.139 * s)
    box(pedal, ink, 0, 0, 0, 0.215, 0.056, 0.195)
    box(pedal, 0xff9a21, 0, 0, 0.1 * s, 0.14, 0.029, 0.009)
    arm.userData.pedal = pedal
  }
  return (distance, phase, tilt = 0, frontDistance = distance) => {
    bag(distance / 6)
    chain(distance + radius * tilt)
    wheels[0].rotation.z = -distance / radius - tilt
    wheels[1].rotation.z = -frontDistance / radius - tilt
    drive.rotation.z = phase
    arms.forEach((a, i) => {
      a.rotation.z = phase + (1 - i) * Math.PI
      a.userData.pedal.rotation.z = -a.rotation.z
    })
  }
}
