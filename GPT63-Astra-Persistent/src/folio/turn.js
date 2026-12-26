export const width = 4.8,
  height = 6,
  segments = 64,
  lastFace = 49
export const spread = (face) => Math.ceil(face / 2)
export const left = (i) => (i > 0 ? i * 2 - 1 : null)
export const right = (i) => (i < 25 ? i * 2 : null)
export const focalX = (face, portrait) =>
  face === 0
    ? width * 0.5
    : face === lastFace
      ? -width * 0.5
      : portrait
        ? (face % 2 ? -1 : 1) * width * 0.5
        : 0
export function step(face, delta, portrait) {
  if (portrait) return Math.max(0, Math.min(lastFace, face + delta))
  const s = Math.min(25, Math.max(0, spread(face) + delta))
  return s === 0 ? 0 : 2 * s - 1
}
export function leaves(from, to) {
  const a = spread(from),
    b = spread(to),
    low = Math.min(a, b),
    high = Math.max(a, b)
  return {
    left: left(low),
    right: right(high),
    front: a === b ? null : right(low),
    back: a === b ? null : left(high),
    reverse: b < a,
  }
}
// Inextensible strip parameterized by arclength from the spine. Integrating
// the local tangent angle keeps every segment the same width through a turn.
// The boards stay rigid, the paper bends most when lifted off the table.
export function strip(f, board = false) {
  const turn = Math.min(1, Math.max(0, f)) * Math.PI
  const flex = board ? 0 : Math.sin(turn) * 0.958
  const sample = (u) => turn + flex * (2 * u - 1)
  const line = []
  let x = 0,
    z = 0
  for (let j = 0; j <= segments; j++) {
    const a = sample(j / segments)
    line.push({ x, z, nx: -Math.sin(a), nz: Math.cos(a) })
    const mid = sample((j + 0.5) / segments)
    x += (width / segments) * Math.cos(mid)
    z += (width / segments) * Math.sin(mid)
  }
  return line
}
