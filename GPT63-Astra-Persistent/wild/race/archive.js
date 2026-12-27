import { splits, splitLength } from './course.js'
import { graphicsOptions } from '../film/resolution.js'
import { classification, readSeries } from './league.js'
export const saveKey = 'astra-breakwater-runner-v1'
const valid = (v, high = 1e12) => (Number.isFinite(v) && v >= 0 && v <= high ? v : 0)
function snapshot(value) {
  let input
  try {
    input = JSON.parse(value)
  } catch {
    input = null
  }
  if (input?.version !== 1) input = null
  const times = Array.from({ length: splits }, (_, i) => valid(input?.times?.[i], 3600))
  const points = Array.from({ length: splits }, (_, i) => Math.trunc(valid(input?.points?.[i])))
  const places = Array.from({ length: splits }, (_, i) => Math.trunc(valid(input?.places?.[i], 4)))
  const checkpoint = Math.floor(valid(input?.checkpoint, splits - 1))
  const previous =
    input?.previous && Array.isArray(input.previous.results)
      ? {
          score: Math.floor(valid(input.previous.score)),
          medals: Math.floor(valid(input.previous.medals, splits)),
          peak: Math.floor(valid(input.previous.peak)),
          results: readSeries(input.previous.results, splits),
        }
      : null
  return {
    version: 1,
    checkpoint,
    results: readSeries(input?.results, checkpoint),
    previous,
    fastest: valid(input?.fastest, 3600 * splits),
    titles: Math.floor(valid(input?.titles)),
    peak: Math.floor(valid(input?.peak)),
    score: Math.floor(valid(input?.score)),
    medals: Math.floor(valid(input?.medals, splits)),
    streak: Math.floor(valid(input?.streak)),
    runs: Math.floor(valid(input?.runs)),
    best: valid(input?.best),
    record: Math.floor(valid(input?.record)),
    graphics: graphicsOptions(input?.graphics),
    muted: input?.muted === true,
    music: input?.music !== false,
    times,
    points,
    places,
  }
}
export function archive(storage) {
  let value = null,
    canSave = !!storage
  try {
    value = storage?.getItem(saveKey)
  } catch {
    canSave = false
  }
  const data = snapshot(value)
  function save() {
    try {
      if (!storage) return false
      storage.setItem(saveKey, JSON.stringify(data))
      canSave = true
    } catch {
      canSave = false
    }
    return canSave
  }
  function record(i, score, points, place, time, medals, chain) {
    if (i < 0 || i >= splits) return false
    const best = (!data.times[i] || time < data.times[i]) && time > 0
    if (best) data.times[i] = time
    data.places[i] = Math.min(place, data.places[i] || 4)
    data.points[i] = Math.max(points, data.points[i])
    data.record = Math.max(data.record, score)
    data.streak = Math.max(chain, data.streak)
    data.peak = Math.max(chain, data.peak)
    data.score = score
    data.checkpoint = i + 1
    data.medals = medals
    if (data.checkpoint === splits) {
      data.runs++
      data.best = Math.max(score, data.best)
      const board = classification(data.results)
      if (board.complete) {
        if (board.rider.place === 1) data.titles++
        if (!data.fastest || board.seconds < data.fastest) data.fastest = board.seconds
      }
      data.previous = { results: data.results, score, medals, peak: data.peak }
      data.results = []
      data.peak = 0
      data.checkpoint = 0
      data.score = 0
      data.medals = 0
    }
    save()
    return best
  }
  function preference(key, value) {
    if (!['muted', 'music'].includes(key)) return
    data[key] = !!value
    save()
  }
  function clearRun() {
    data.peak = 0
    data.results = []
    data.checkpoint = 0
    data.score = 0
    data.medals = 0
    save()
  }
  return {
    data,
    record,
    save,
    clearRun,
    setPreference: preference,
    setGraphics(settings) {
      data.graphics = graphicsOptions(settings)
      return save()
    },
    get preferences() {
      return data
    },
    get canSave() {
      return canSave
    },
    get at() {
      return data.checkpoint * splitLength
    },
  }
}
export function localArchive() {
  try {
    return archive(window.localStorage)
  } catch {
    return archive(null)
  }
}
