// The whole coast is a race for line wins. Style points keep their own
// scoreboard. Count back to the most recent win if the tally is level.
import { splits } from './course.js'
const slots = [0, 1, 2, 3]
export function classification(records) {
  const table = slots.map((id) => ({ id, wins: 0, last: -1, place: 0 }))
  let seconds = 0,
    count = 0
  for (let i = 0; i < records.length; i++) {
    const entry = records[i]
    if (!entry) continue
    const winner = table[entry.winner]
    winner.wins++
    winner.last = i
    seconds += entry.seconds
    count++
  }
  const rider = table[0]
  table.sort((a, b) => b.wins - a.wins || b.last - a.last || a.id - b.id)
  for (const [i, row] of table.entries()) {
    const before = table[i - 1]
    row.place = before && before.wins === row.wins && before.last === row.last ? before.place : i + 1
  }
  return { table, count, seconds, rider, complete: count === splits }
}

function readRecord(x) {
  if (!x || !Number.isInteger(x.winner) || x.winner < 0 || x.winner > 3) return null
  if (!Number.isInteger(x.rank) || x.rank < 1 || x.rank > 4 || (x.winner === 0) !== (x.rank === 1))
    return null
  if (!Number.isFinite(x.seconds) || x.seconds <= 0 || x.seconds > 3600) return null
  if (!Number.isInteger(x.points) || x.points < 0 || x.points > 1e9) return null
  const gap = Number.isFinite(x.gap) && x.gap >= 0 && x.gap <= 1e5 ? x.gap : null
  return { winner: x.winner, rank: x.rank, seconds: x.seconds, points: x.points, gap }
}
export function readSeries(raw, n) {
  // An older save only knows an all-time best and the last checkpoint.
  // Keep those, never invent results for the missing stages.
  return Array.from({ length: n }, (_, i) => readRecord(raw?.[i]))
}

// Store the first transponder time on each approaching line, even when
// an opponent is several timing lines ahead. A chaser's subsequent pass
// gives the true margin. No distance-to-time extrapolation is needed.
export function raceTiming(records) {
  const leaders = new Map()
  let pending = null,
    lastPlayer = 0
  function arrival(at, id, clock) {
    if (pending && at === pending.at) {
      const gap = clock - pending.clock
      if (gap >= 0) {
        pending.entry.gap = gap
        const result = pending
        pending = null
        return result
      }
      return null
    }
    if (at <= lastPlayer) return null
    const best = leaders.get(at)
    if (!best || best.clock > clock || (best.clock === clock && id < best.id)) leaders.set(at, { id, clock })
    return null
  }
  function player(index, at, clock, rank, seconds, points, pack) {
    // In a shared simulation tick the nearest rider may have crossed a
    // fraction later. Use the interpolated instants, not the update order.
    for (const challenger of pack)
      if (challenger.lastLine === at) arrival(at, challenger.id, challenger.lineTime)
    const first = leaders.get(at)
    leaders.delete(at)
    lastPlayer = at
    const winner = rank === 1 ? 0 : first.id
    const gap = first ? Math.abs(first.clock - clock) : null
    const entry = { winner, rank, seconds, points, gap }
    records[index] = entry
    pending = gap === null && rank === 1 ? { index, entry, at, clock } : null
    return entry
  }
  return { arrival, player }
}
