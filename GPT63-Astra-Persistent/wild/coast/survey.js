/* global __ASTRA_SURVEY__ */
import { T, V } from '../lib/space.js'
import { sectionLength } from './asphalt.js'

export const asphaltReach = 9
export const landReach = 10
function restore({ index, attributes, bounds }) {
  const geometry = new T.BufferGeometry()
  geometry.setIndex(new T.BufferAttribute(index, 1))
  for (const [name, array, size, normalized] of attributes)
    geometry.setAttribute(name, new T.BufferAttribute(array, size, normalized))
  geometry.boundingSphere = new T.Sphere(V().fromArray(bounds), bounds[3])
  return geometry
}

// Keep at most two upcoming 48 m rows per strip after the initial load.
// A late result is discarded. A restart, blocked worker or background tab
// must never leave a hole or hold the next simulation step waiting for I/O.
export function surveyQueue(worker, distance) {
  const rows = new Map()
  let ticket = 0,
    last = NaN,
    active = true
  const stats = { used: 0, missed: 0, stale: 0 }
  function close() {
    if (!active) return
    active = false
    rows.clear()
    worker.terminate()
  }
  worker.onerror = (event) => {
    event.preventDefault?.()
    close()
  }
  worker.onmessageerror = close
  worker.onmessage = ({ data }) => {
    const { tile, side, ticket } = data
    const pending = rows.get(tile * 3 + side)
    if (!pending || pending.ticket !== ticket) {
      stats.stale++
      return
    }
    pending.data = data
  }
  function request(tile, side) {
    const key = tile * 3 + side
    if (!active || rows.has(key)) return
    const order = { tile, side, ticket: ++ticket }
    rows.set(key, order)
    try {
      worker.postMessage(order)
    } catch {
      close()
    }
  }
  function take(tile, side) {
    if (!active) return
    const key = tile * 3 + side
    const packet = rows.get(key)?.data
    rows.delete(key)
    if (!packet) {
      stats.missed++
      return
    }
    stats.used++
    return restore(packet)
  }
  function advance(d) {
    if (!active) return
    const tile = Math.floor(d / sectionLength)
    if (last === tile) return
    last = tile
    for (const [key, item] of rows) {
      const ahead = item.tile - tile - (item.side ? landReach : asphaltReach)
      if (ahead < 1 || ahead > 2) rows.delete(key)
    }
    for (let j = 1; j <= 2; j++) {
      request(tile + j + asphaltReach, 0)
      request(tile + j + landReach, -1)
      request(tile + j + landReach, 1)
    }
  }
  const first = Math.floor(distance / sectionLength)
  for (let delta = -landReach; delta <= landReach; delta++) {
    if (Math.abs(delta) <= asphaltReach) request(first + delta, 0)
    request(first + delta, -1)
    request(first + delta, 1)
  }
  return {
    take,
    advance,
    close,
    stats,
    get size() {
      return rows.size
    },
    get ready() {
      let n = 0
      for (const row of rows.values()) if (row.data) n++
      return n
    },
  }
}

export function backgroundSurvey(distance) {
  if (typeof __ASTRA_SURVEY__ !== 'string' || !__ASTRA_SURVEY__ || typeof Worker === 'undefined') return
  let url
  try {
    url = URL.createObjectURL(new Blob([__ASTRA_SURVEY__], { type: 'text/javascript' }))
    const worker = new Worker(url, { name: 'Astra coast' })
    return surveyQueue(worker, distance)
  } catch {
    // Browsers may forbid workers in a locally opened HTML document.
    return undefined
  } finally {
    if (url) URL.revokeObjectURL(url)
  }
}
