import { validResult } from './ridge/score.js'
import { reelStart, reelLength } from './encounters/schedule.js'
import { MAX_SCORE, pilot } from './flight/course.js'
import { routes, LEG, SPEED, total, moment } from './routes.js'
const key = 'pelican-coast-v1'
const bounded = (n, max) => (Number.isFinite(n) ? Math.max(0, Math.min(n, max)) : 0)
export const stops = [225, 584, 948, 1286, 1650, 2027, 2365, 2715]
export const visits = [
  '迎风的白鸥',
  '迷路的邮件',
  '空中信使',
  '乘风的小鸟',
  '晚到的信',
  '远行的白鸥',
  '云上的问候',
  '最后一班邮差',
]
export const maxStamps = routes.length * stops.length
export const position = (id) => Math.floor(id / stops.length) * LEG + stops[id % stops.length]
const valid = (id) => Number.isInteger(id) && id >= 0 && id < maxStamps
function restore(a) {
  return new Set(Array.isArray(a) ? a.filter(valid) : [])
}
// Three routes share a flight duration. A length check alone cannot show
// that a tape will reproduce the score printed next to its replay button.
function verifiedTape(i, score, tape) {
  if (typeof tape !== 'string' || !tape) return null
  try {
    const run = pilot(i, false, tape)
    return run.advance(run.state.path.duration).score === score ? tape : null
  } catch {
    return null
  }
}
export function journey() {
  let saved = {},
    canSave = true
  try {
    saved = JSON.parse(localStorage.getItem(key) || 'null') || {}
  } catch {
    saved = {}
  }
  const ridges = routes.map(() => 0)
  function mergeRidges(scores) {
    if (!Array.isArray(scores)) return
    for (let i = 0; i < ridges.length; i++)
      if (validResult(scores[i]) && scores[i] > ridges[i]) ridges[i] = scores[i]
  }
  mergeRidges(saved.ridges)
  const records = routes.map(() => 0)
  const reels = routes.map(() => null)
  function mergeFlights(scores, input) {
    if (!Array.isArray(scores)) return
    records.forEach((score, i) => {
      const n = scores[i]
      if (!Number.isInteger(n) || n < score || n > MAX_SCORE || n <= 0) return
      if (n > score) {
        records[i] = n
        reels[i] = null
      }
      if (!reels[i] && Array.isArray(input)) reels[i] = verifiedTape(i, n, input[i])
    })
  }
  mergeFlights(saved.flights, saved.reels)
  const stamps = restore(saved.stamps),
    gold = restore(saved.gold)
  for (const id of gold) stamps.add(id)
  const jpg = (s) =>
    typeof s === 'string' && s.length <= 210000 && /^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(s)
  const portraits = Array(routes.length).fill(null)
  const pendingPhotos = new Set()
  function readShot(i) {
    try {
      const stored = localStorage.getItem(key + '-snap-' + i)
      if (jpg(stored)) {
        portraits[i] = stored
        pendingPhotos.delete(i)
        return true
      }
    } catch {
      canSave = false
    }
    return false
  }
  for (const route of routes) readShot(route.i)
  let replayReturn = null,
    screening = null
  let progress = bounded(saved.distance, total),
    preview = null,
    retry = null
  let lastSaved = progress,
    outfit = Math.floor(bounded(saved.outfit, 8))
  function snapshot() {
    return {
      distance: progress,
      stamps: [...stamps],
      gold: [...gold],
      outfit,
      ridges: [...ridges],
      flights: [...records],
      reels: [...reels],
    }
  }
  function storeShot(i, src) {
    // Another tab may have photographed the same courier since this
    // window opened. Keep the first picture in that station's album.
    if (readShot(i)) return false
    portraits[i] = src
    try {
      localStorage.setItem(key + '-snap-' + i, src)
      pendingPhotos.delete(i)
    } catch {
      pendingPhotos.add(i)
    }
    return true
  }
  function mergedSnapshot() {
    // Both manual backups and automatic checkpoints must preserve the
    // furthest saved position without seeking the active camera to it.
    let disk
    try {
      disk = JSON.parse(localStorage.getItem(key))
    } catch {}
    if (!disk) return snapshot()
    for (const id of restore(disk.stamps)) stamps.add(id)
    for (const id of restore(disk.gold)) {
      gold.add(id)
      stamps.add(id)
    }
    mergeFlights(disk.flights, disk.reels)
    mergeRidges(disk.ridges)
    const merged = snapshot()
    merged.distance = Math.max(progress, bounded(disk.distance, total))
    return merged
  }
  function save() {
    // Throttle retries to normal checkpoints when storage is temporarily
    // unavailable. A failed write never discards an in-memory backup.
    lastSaved = progress
    try {
      localStorage.setItem(key, JSON.stringify(mergedSnapshot()))
      canSave = true
    } catch {
      canSave = false
    }
    for (const i of pendingPhotos) storeShot(i, portraits[i])
  }
  function state() {
    const d = preview ?? progress
    const at = moment(d)
    const stop = stops.findIndex((point) => Math.abs(point - at.local) < 55)
    const id = at.route.i * stops.length + stop
    const offset = at.local - stops[stop]
    const radius = 11 - at.route.region * 0.86
    const event =
      stop < 0
        ? null
        : {
            id,
            offset,
            radius,
            name: visits[stop],
            collected: stamps.has(id),
            perfect: Math.abs(offset) <= radius,
            golden: gold.has(id),
          }
    const show = screening
      ? {
          number: screening.number,
          count: screening.count,
          start: screening.start,
          seconds: (d - reelStart(at.route.i)) / SPEED,
        }
      : null
    return { ...at, d, event, show, finished: d >= total, preview: preview !== null, retry: retry !== null }
  }
  function stopShow() {
    if (!screening) return false
    const last = screening.saved
    screening = null
    preview = last.preview
    retry = last.retry
    replayReturn = last.replayReturn
    return true
  }
  function startShow(i, all = false) {
    if (!Number.isInteger(i) || i < 0 || i >= routes.length) return false
    stopShow()
    screening = {
      start: i,
      number: 1,
      count: all ? routes.length : 1,
      saved: { preview, retry, replayReturn },
    }
    retry = replayReturn = null
    preview = reelStart(i)
    return true
  }
  function advance(dt) {
    const prev = state(),
      step = SPEED * dt
    if (screening) {
      let offset = preview - reelStart(prev.route.i) + step
      while (offset >= reelLength - 1e-8) {
        offset = Math.max(0, offset - reelLength)
        if (screening.number >= screening.count) {
          const ended = {
            i: (screening.start + screening.number - 1) % routes.length,
            count: screening.count,
          }
          stopShow()
          return { ...state(), showEnded: ended }
        }
        screening.number++
      }
      preview = reelStart((screening.start + screening.number - 1) % routes.length) + offset
    } else if (retry !== null) {
      const center = position(retry)
      preview = center - 54 + ((preview - center + 54 + step) % 108)
    } else if (preview !== null) {
      if (replayReturn && prev.local + step >= LEG) {
        preview = replayReturn.preview
        retry = replayReturn.retry
        replayReturn = null
        return { ...state(), replayed: prev.route.i }
      }
      preview = prev.route.i * LEG + ((prev.local + step) % LEG)
    } else {
      progress = Math.min(progress + step, total)
      if (progress - lastSaved >= 30 || prev.route.i !== moment(progress).route.i || progress === total)
        save()
    }
    return state()
  }
  function ring() {
    const { event, preview, retry } = state()
    if ((preview && !retry) || !event || event.golden) return false
    if (event.collected && !event.perfect) return false
    if (event.perfect) gold.add(event.id)
    stamps.add(event.id)
    save()
    return true
  }
  function unlocked(i) {
    return i === 0 || (i === 8 ? gold.size === maxStamps : progress >= i * 3 * LEG || gold.size >= i * 8)
  }
  return {
    state,
    startShow,
    stopShow,
    advance,
    save,
    ring,
    unlocked,
    portraits,
    ridges,
    logTrail(i, score) {
      if (!Number.isInteger(i) || i < 0 || i >= routes.length || !validResult(score) || score <= ridges[i])
        return false
      ridges[i] = score
      save()
      return ridges[i] === score
    },
    records,
    reels,
    logFlight(i, score, recording = null) {
      if (
        !Number.isInteger(i) ||
        i < 0 ||
        i >= routes.length ||
        !Number.isInteger(score) ||
        score > MAX_SCORE ||
        score <= 0 ||
        score < records[i] ||
        (score === records[i] && (reels[i] || !recording))
      )
        return false
      const tape = verifiedTape(i, score, recording)
      if (!tape && score === records[i]) return false
      reels[i] = tape
      records[i] = score
      save()
      // save() may merge a better landing from another tab.
      return score === records[i]
    },
    exportSave() {
      for (const { i } of routes) if (!portraits[i] || pendingPhotos.has(i)) readShot(i)
      return JSON.stringify({ format: key, ...mergedSnapshot(), portraits })
    },
    importSave(text) {
      if (typeof text !== 'string' || text.length > 6200000) return false
      let obj
      try {
        obj = JSON.parse(text)
      } catch {
        return false
      }
      if (
        !obj ||
        obj.format !== key ||
        obj.distance !== bounded(obj.distance, total) ||
        ![obj.gold, obj.stamps].every(
          (list) => Array.isArray(list) && list.length <= maxStamps && list.every(valid),
        ) ||
        !Array.isArray(obj.portraits) ||
        obj.portraits.length !== routes.length ||
        !obj.portraits.every((v) => v === null || jpg(v))
      )
        return false
      mergeRidges(obj.ridges)
      mergeFlights(obj.flights, obj.reels)
      progress = Math.max(progress, obj.distance)
      for (const id of obj.stamps) stamps.add(id)
      for (const id of obj.gold) {
        stamps.add(id)
        gold.add(id)
      }
      if (
        outfit === 0 &&
        Number.isInteger(obj.outfit) &&
        obj.outfit >= 0 &&
        obj.outfit <= 8 &&
        unlocked(obj.outfit)
      )
        outfit = obj.outfit
      obj.portraits.forEach((src, i) => {
        if (src && !portraits[i]) storeShot(i, src)
      })
      screening = replayReturn = retry = preview = null
      save()
      return true
    },
    photograph(i, src) {
      if (i !== state().route.i || state().retry || portraits[i]) return false
      return storeShot(i, src)
    },
    visit(i, replay = false) {
      stopShow()
      if (replay) replayReturn ??= { preview, retry }
      else replayReturn = null
      retry = null
      preview = i === null ? null : i * LEG + (replay ? LEG - 65 : 0)
    },
    retry(id) {
      if (!valid(id) || progress < position(id) - 55) return
      stopShow()
      replayReturn = null
      retry = id
      preview = position(id) - 54
    },
    wear(i) {
      if (Number.isInteger(i) && i >= 0 && i <= 8 && unlocked(i)) {
        outfit = i
        save()
      }
    },
    medal(id) {
      return gold.has(id) ? 2 : stamps.has(id) ? 1 : 0
    },
    get progress() {
      return progress
    },
    get writable() {
      return canSave && pendingPhotos.size === 0
    },
    get outfit() {
      return outfit
    },
    get count() {
      return stamps.size
    },
    get gold() {
      return gold.size
    },
    score(i) {
      return stops.filter((_, j) => stamps.has(i * stops.length + j)).length
    },
  }
}
