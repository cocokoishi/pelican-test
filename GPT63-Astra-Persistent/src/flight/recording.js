// Record only the two flight control axes at each physics tick. No input
// events, screen images, device identifiers or timestamps leave the browser.
const hz = 120
const value = (x) => Math.max(0, Math.min(254, 127 + Math.round(127 * (Number.isFinite(x) ? x : 0))))
function encode(data) {
  const runs = []
  for (let a = 0; a < data.length; ) {
    const z = data[a],
      y = data[a + 1]
    let next = a + 2
    while (next < data.length && next - a < 510 && data[next] === z && data[next + 1] === y) next += 2
    runs.push((next - a) / 2, z, y)
    a = next
  }
  const packed = runs.length < data.length
  return (packed ? 'R' : 'P') + btoa(String.fromCharCode(...(packed ? runs : data)))
}
export function unpack(text, seconds) {
  if (typeof text !== 'string' || text.length > 33000 || !/^[RP][a-zA-Z0-9+/]+=*$/.test(text)) return null
  try {
    const raw = atob(text.slice(1))
    const size = 2 * Math.ceil(seconds * hz)
    const controls = new Uint8Array(size)
    const packed = text[0] === 'R'
    let n = 0
    if (raw.length % (packed ? 3 : 2) !== 0) return null
    for (let j = 0; j < raw.length; ) {
      const count = packed ? raw.charCodeAt(j++) : 1
      const z = raw.charCodeAt(j++),
        y = raw.charCodeAt(j++)
      if (!count || z === 255 || y === 255 || n + count * 2 > size) return null
      for (let i = 0; i < count; i++) {
        controls[n++] = z
        controls[n++] = y
      }
    }
    return n === size ? controls : null
  } catch {
    return null
  }
}
export function controls(seconds, recording) {
  const ticks = Math.ceil(seconds * hz)
  const replay = recording != null
  const data = replay ? unpack(recording, seconds) : new Uint8Array(2 * ticks)
  if (!data) throw new Error('Invalid flight recording')
  let cursor = 0,
    elapsed = 0
  const axes = {}
  function step(dt, input, tick) {
    elapsed = Math.min(seconds, elapsed + Math.max(0, dt))
    const end = elapsed >= seconds - 1e-9 ? ticks : Math.floor(elapsed * hz + 1e-8)
    while (cursor < end) {
      const pos = cursor * 2
      if (!replay) {
        data[pos] = value(input.z)
        data[pos + 1] = value(input.y)
      }
      axes.z = (data[pos] - 127) / 127
      axes.y = (data[pos + 1] - 127) / 127
      tick(cursor === ticks - 1 ? seconds - (ticks - 1) / hz : 1 / hz, axes)
      cursor++
    }
  }
  return { step, export: () => (cursor === ticks ? encode(data) : null) }
}
