import { sin, cos, smooth } from '../lib/space.js'

// Common timebase for the humerus, the flexible tips, and the air displaced
// by a downstroke. Each bird enters the race on a different wingbeat.
export const birdTime = (t, id) => t + 0.337 * id
export const strokeEffort = (t) => 0.128 + 0.872 * smooth(-0.661, 0.294, sin(t * 0.884 + 0.681))
export const strokePhase = (t, s) => 7.24 * t + 0.41 * sin(t * 0.57) + s * 0.019
export const rotationBeat = (phase) => sin(phase) + 0.137 * sin(2 * phase - 0.671)
export const beatSlope = (phase) => cos(phase) + 0.274 * cos(2 * phase - 0.671)
