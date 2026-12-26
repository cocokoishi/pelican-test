// Touring frame in SI units. A half-inch roller chain with an even link
// count fixes the chainstay length and the positions of both pedal spindles.
import { TAU, PI, sqrt, sin, cos, V } from '../lib/space.js'
export const headLow = V(0.395, 0.722)
export const headTop = V(0.354, 0.861)
export const steerAxis = headTop.clone().sub(headLow).normalize()
export function handleAxis(s) {
  return { start: V(0.222, 1.0028, s * 0.204), axis: V(-0.155, 0.0054, -s * 0.017).normalize() }
}
// The folded carpus rests on the top of the leather wrap, 79 mm aft of
// the brake collar. Compression includes a small allowance for the down.
export function contactPatch(s, angle, brake = 0) {
  const { start, axis } = handleAxis(s)
  return start
    .addScaledVector(axis, 0.079)
    .add(V(-0.004 * brake, 0.01577 - 0.00237 * brake, s * 0.0047 * brake))
    .sub(headLow)
    .applyAxisAngle(steerAxis, angle)
    .add(headLow)
}
export const radius = 0.343,
  axle = 0.564,
  crank = 0.139
export const ringTeeth = 50,
  rearTeeth = 22,
  links = 110,
  pitch = 0.0127
export const big = (pitch * ringTeeth) / TAU,
  small = (pitch * rearTeeth) / TAU
export const ratio = rearTeeth / ringTeeth
const delta = big - small
export function circuit(stay) {
  return 2 * sqrt(stay ** 2 - delta ** 2) + PI * (big + small) + 2 * delta * Math.asin(delta / stay)
}
function selectStay() {
  let a = 0.36,
    b = 0.55
  for (let i = 0; i < 42; i++) {
    const mid = (a + b) * 0.5
    if (circuit(mid) < links * pitch) a = mid
    else b = mid
  }
  return (a + b) * 0.5
}
export const stay = selectStay()
export const bottom = 0.344
export const center = -axle + sqrt(stay * stay - (bottom - radius) ** 2)
export const driveZ = 0.0815,
  pedalZ = 0.158
export const restingPhase = -0.753
export function crankAngle(distance) {
  return restingPhase - (distance * ratio) / radius
}
export function spindle(angle, side) {
  return V(center + side * crank * cos(angle), bottom + side * crank * sin(angle), side * pedalZ)
}
export function pedalPitch(angle, side) {
  return 0.087 * side * cos(angle - 0.34) - 0.061
}
