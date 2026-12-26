// A sum of 6000 increments of 1/120 can be a few picoseconds short
// of 50. Only trim numerical drift for the display and its update key.
// A real physics tick (1/120 s) before a second still belongs to that second's predecessor.
export const wholeSeconds = (t) => Math.floor(t + 1e-9)
export function clock(t) {
  const seconds = wholeSeconds(t)
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}
