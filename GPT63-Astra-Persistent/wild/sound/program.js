import { clamp, smooth } from '../lib/space.js'
export const bar = (4 * 60) / 160
export const transition = 2 * bar
export const length = 64 * bar
export const interval = length - transition
// Each district has a lead colour. A new regional theme enters on the next
// musical overlap, never interrupting a cue at a timing line.
const themes = [0, 1, 2, 4, 2, 5, 6, 3]
export const regionTheme = (leg) => themes[Math.floor(leg / 3)]
const sheets = [
  [0, 1, 4, 2, 5, 6, 3],
  [0, 5, 2, 6, 1, 4, 3],
  [0, 3, 6, 1, 5, 4, 2],
  [0, 4, 6, 2, 3, 5, 1],
  [0, 6, 2, 1, 4, 3, 5],
  [0, 2, 5, 3, 4, 1, 6],
]
export function playOrder(leg, turn, last = -1, recent = []) {
  const first = regionTheme(leg)
  const sheet = sheets[(leg + turn) % sheets.length].slice()
  // Swap, rather than prepend, so every reel still carries all seven.
  const slot = sheet.indexOf(first)
  sheet[slot] = sheet[0]
  sheet[0] = first
  const avoid = new Set([last, ...recent])
  let cursor = 0
  for (let j = 0; j < sheet.length && cursor < 2; j++) {
    if (avoid.has(sheet[j])) continue
    const [next] = sheet.splice(j, 1)
    sheet.splice(cursor++, 0, next)
  }
  if (sheet[0] === last) sheet.push(sheet.shift())
  return sheet
}
// Both the timing and pan are evaluated in the road frame. Operate from
// relative velocity, so a faster opponent approaching from behind is audible.
export function flyby(state, other) {
  const delta = other.d - state.d
  const speed = state.v - other.v
  if (Math.abs(speed) < 3.55) return null
  const t = delta / speed
  if (t < 0 || t > 0.511) return null
  const lane = other.lane - state.lane + t * (other.lateral - state.lateral)
  const vertical = other.lift - state.lift + t * (other.vy - state.vy)
  const distance = Math.hypot(lane, vertical)
  if (distance > 4.2) return null
  return {
    time: t,
    pan: clamp(lane * 0.47, -0.922, 0.922),
    gain: (0.244 + 0.561 * smooth(3.55, 15.7, Math.abs(speed))) * (1 - 0.79 * smooth(0.4, 4.2, distance)),
    rate: clamp(0.903 + 0.01 * Math.abs(speed), 0.9, 1.153),
  }
}
const half = Math.PI * 0.5
export const arc = (fadeIn) =>
  Float32Array.from({ length: 65 }, (_, i) => Math.sin(((fadeIn ? i : 64 - i) * half) / 64))
// Use the audio clock, not requestAnimationFrame, for bar alignment.
// A small codec delay is removed if a decoder kept MP3 padding.
export function schedule(ctx, buffer, output, when, level, first = false) {
  const node = ctx.createBufferSource(),
    gain = ctx.createGain()
  const pad = Math.max(0, buffer.duration - length)
  const offset = pad > 0.005 && pad < 0.09 ? Math.min(0.023, pad * 0.69) : 0
  const sec = Math.min(buffer.duration - offset, length)
  const intro = first ? 0.062 : transition
  node.buffer = buffer
  const up = arc(true),
    down = arc(false)
  for (let i = 0; i < up.length; i++) {
    up[i] *= level
    down[i] *= level
  }
  gain.gain.setValueCurveAtTime(up, when, intro)
  gain.gain.setValueCurveAtTime(down, when + sec - transition, transition)
  node.connect(gain).connect(output)
  node.onended = () => {
    node.disconnect()
    gain.disconnect()
  }
  node.start(when, offset, sec)
  return { node, gain, ends: when + sec, next: when + interval }
}
