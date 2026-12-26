import { clamp } from '../lib/space.js'

// At a narrow ramp the wider shoulder can carry a level sprint plate.
// Both routes have the same timing plane, so a rider cannot collect the
// rewards on both sides of one split.
const shoulder = 4.784,
  clearance = 0.373
export function sidePlate(piece, following) {
  if (piece.type !== 'ramp' || piece.cut || piece.width > 7.2) return null
  if (following.type === 'hurdle' && following.at - piece.at < 57) return null
  const side = piece.z < 0 ? 1 : -1
  const wall = piece.z * side + 0.5 * piece.width
  const space = shoulder - wall - clearance
  if (space < 1.916) return null
  const width = Math.min(3.11, space - 0.086)
  const center = wall + clearance + 0.5 * space
  return {
    type: 'pad',
    at: piece.at,
    z: side * center,
    width,
    length: 7.91,
    split: piece.split,
    airGate: following.type === 'air' ? following.id : -1,
  }
}
export const insidePlate = (mark, z) =>
  !!mark?.alternate && Math.abs(mark.alternate.z - z) < mark.alternate.width * 0.5
// A wheel can roll across the low toe of the ramp. When the deck is
// above the tyre it must follow the side wall to the end of the ramp.
export function railGuide(p, previous, on) {
  const next = p.next
  if (!next || next.type !== 'ramp' || next.cut || p.air) return
  const lip = next.at - p.d
  if (lip > next.length * 0.653 || lip < 0) return
  const half = next.width * 0.5
  const was = previous - next.z
  const dz = p.lane - next.z
  const outside = Math.abs(was) >= half
  const arm = Math.sign(was) || 1
  if (outside) {
    if (dz * arm >= half + 0.047) return
    p.lane = clamp(next.z + arm * (half + 0.048), -4.44, 4.44)
    p.pump = 0
  } else {
    if (Math.abs(dz) <= half - 0.047) return
    p.lane = next.z + (Math.sign(dz) || 1) * (half - 0.048)
  }
  if (Math.abs(p.lateral) > 4.11) {
    p.v *= 0.971
    on('grind', p, { side: arm })
  }
  p.lateral *= 0.092
}
