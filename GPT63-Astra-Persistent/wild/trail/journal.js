import { addresses, perRoute, routes, LEG, routeAt } from './atlas.js'
import { validResult } from '../../src/ridge/score.js'
import { MAX_SCORE, pilot } from '../../src/flight/course.js'

export const saveKey = 'astra-tide-mail-v2'
const type = 'Astra / Coastal Mail'
const version = 2
const legacy = 'pelican-coast-v1'
const isIndex = (n, max) => Number.isInteger(n) && n >= 0 && n < max
const ids = (a, n) => (Array.isArray(a) ? a.filter((i) => isIndex(i, n)) : [])
const marks = () => routes.map(() => 0)
const cleanOffset = (n) => (Number.isFinite(n) && n >= 0 && n <= LEG ? n : 0)
const order = (set) => Array.from(set).sort((a, b) => a - b)
const receipt = (i) => i * perRoute + (i === routes.length - 1 ? perRoute - 1 : 0)
function readStore(db, key) {
  if (!db) return null
  try {
    const text = db.getItem(key)
    return text ? JSON.parse(text) : null
  } catch {
    return null
  }
}
function validFlight(i, n, track) {
  if (
    !Number.isInteger(n) ||
    n <= 0 ||
    n > MAX_SCORE ||
    typeof track !== 'string' ||
    track.length > 150000 ||
    !track
  )
    return false
  try {
    const run = pilot(i, false, track)
    return run.advance(run.state.path.duration).score === n
  } catch {
    return false
  }
}
export function journal(db) {
  const sent = new Set(),
    express = new Set(),
    opened = new Set(),
    seen = new Set()
  const flight = marks(),
    ridge = marks(),
    reels = routes.map(() => null)
  const km = marks()
  const preferences = { muted: false, auto: false, metric: true }
  let active = 0,
    canSave = Boolean(db),
    last = 0,
    revision = 0

  function take(data, keepPlace = false) {
    if (!data || typeof data !== 'object') return false
    const modern = data.type === type && data.version === version
    const previous = Array.isArray(data.stamps) && Number.isFinite(data.distance)
    if (!modern && !previous) return false
    for (const id of ids(modern ? data.sent : data.stamps, addresses.length)) sent.add(id)
    for (const id of ids(modern ? data.express : data.gold, addresses.length)) {
      express.add(id)
      sent.add(id)
    }
    for (const i of ids(data.read, routes.length)) if (sent.has(receipt(i))) opened.add(i)
    for (const i of ids(data.sights, routes.length)) seen.add(i)
    if (!keepPlace) {
      if (modern && isIndex(data.active, routes.length)) active = data.active
      if (previous) active = routeAt(data.distance).i
    }
    const bestFlights = modern ? data.flight : data.flights
    const bestRides = modern ? data.ridge : data.ridges
    for (const route of routes) {
      const i = route.i
      const k = modern ? data.km?.[i] : data.distance - route.start
      km[i] = Math.max(km[i], cleanOffset(k))
      const score = bestRides?.[i]
      if (validResult(score)) ridge[i] = Math.max(score, ridge[i])
      const points = bestFlights?.[i]
      if (Number.isInteger(points) && points > 0 && points <= MAX_SCORE && points >= flight[i]) {
        if (points > flight[i]) {
          flight[i] = points
          reels[i] = null
        }
        if (!reels[i] && data.reels?.[i] && validFlight(i, points, data.reels[i])) reels[i] = data.reels[i]
      }
    }
    if (!keepPlace && modern)
      for (const key of Object.keys(preferences)) {
        if (typeof data.preferences?.[key] === 'boolean') preferences[key] = data.preferences[key]
      }
    return true
  }
  if (!take(readStore(db, saveKey))) take(readStore(db, legacy))
  function snapshot() {
    return {
      type,
      version,
      active,
      km: [...km],
      sent: order(sent),
      express: order(express),
      read: order(opened),
      sights: order(seen),
      flight: [...flight],
      ridge: [...ridge],
      reels: [...reels],
      preferences: { ...preferences },
    }
  }
  function persist() {
    revision++
    if (!db) return false
    try {
      take(readStore(db, saveKey), true)
      db.setItem(saveKey, JSON.stringify(snapshot()))
      canSave = true
    } catch {
      canSave = false
    }
    return canSave
  }
  function importData(value) {
    const data = typeof value === 'string' ? JSON.parse(value) : value
    if (!take(data)) throw Error('文件里没有可用的邮路进度')
    persist()
    return resume()
  }
  function exportData() {
    take(readStore(db, saveKey), true)
    return JSON.stringify(snapshot(), null, 2)
  }
  function checkpoint(d, now = false) {
    if (!Number.isFinite(d)) return
    const route = routeAt(d)
    active = route.i
    km[active] = Math.max(km[active], cleanOffset(d - route.start))
    if (now || Math.abs(last - d) >= 36) {
      last = d
      persist()
    }
  }
  function deliver(job, timed = false) {
    const first = !sent.has(job.id)
    sent.add(job.id)
    if (timed) express.add(job.id)
    checkpoint(job.at, true)
    return first
  }
  function stampCount(i) {
    let n = 0
    for (let j = 0; j < perRoute; j++) if (sent.has(i * perRoute + j)) n++
    return n
  }
  const letterAvailable = (i) => sent.has(receipt(i))
  const letterCount = () => routes.reduce((sum, route) => sum + Number(letterAvailable(route.i)), 0)
  function read(i) {
    if (!letterAvailable(i)) return false
    if (!opened.has(i)) {
      opened.add(i)
      persist()
    }
    return true
  }
  function next(id = 0, revisit = false) {
    for (let i = id; i < addresses.length; i++) {
      if (revisit || !sent.has(i)) return addresses[i]
    }
    return null
  }
  function startAt(i = active, revisit = false) {
    const route = routes[i] || routes[0]
    const start = route.i * perRoute
    const job = next(start, revisit)
    if (revisit || !job || job.route !== route.i) return route.start
    return Math.max(route.start, Math.min(route.start + km[route.i], job.at))
  }
  function resume() {
    if (sent.size === addresses.length) return 0
    const a = routes[active]
    const at = next(active * perRoute)
    // Preserve the short ride after the final mailbox of a completed
    // chapter. Elsewhere, return to the earliest unfinished stop.
    if (
      stampCount(active) === perRoute &&
      km[active] >= LEG - 81 &&
      km[active] < LEG &&
      at &&
      at.route === active + 1
    ) {
      return a.start + km[active]
    }
    return startAt((at || next()).route)
  }
  function record(mode, i, points, playback) {
    if (!isIndex(i, routes.length)) return false
    if (mode === 'ridge') {
      if (!validResult(points) || points <= ridge[i]) return false
      ridge[i] = points
    } else if (mode === 'flight') {
      if (points <= flight[i] || !validFlight(i, points, playback)) return false
      flight[i] = points
      reels[i] = playback
    } else return false
    persist()
    return true
  }
  function setPreference(name, value) {
    if (typeof value !== 'boolean' || !Object.hasOwn(preferences, name)) return
    preferences[name] = value
    persist()
  }
  function sight(i) {
    if (isIndex(i, routes.length) && !seen.has(i)) {
      seen.add(i)
      persist()
    }
  }
  function sync() {
    take(readStore(db, saveKey), true)
    revision++
  }
  return {
    sent,
    express,
    opened,
    seen,
    flight,
    ridge,
    reels,
    km,
    preferences,
    stampCount,
    letterAvailable,
    letterCount,
    checkpoint,
    deliver,
    resume,
    startAt,
    read,
    sight,
    next,
    record,
    persist,
    importData,
    exportData,
    setPreference,
    sync,
    get canSave() {
      return canSave
    },
    get revision() {
      return revision
    },
    get active() {
      return active
    },
    get hasProgress() {
      return sent.size > 0 || km.some((n) => n > 0)
    },
    get complete() {
      return sent.size === addresses.length
    },
  }
}
export function browserJournal() {
  let db = null
  try {
    db = window.localStorage
  } catch {
    /* session-only persistence */
  }
  return journal(db)
}
