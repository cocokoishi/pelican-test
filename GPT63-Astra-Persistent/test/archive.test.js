// A late backup should include deliveries from a different tab without
// forcing this camera to skip forward in an unfinished ride.
import test from 'node:test'
import assert from 'node:assert/strict'
import { journey, stops } from '../src/journey.js'
import { LEG, SPEED, total, routes } from '../src/routes.js'
import { pilot, gateAt, MAX_SCORE } from '../src/flight/course.js'
import { stage, runTrail } from '../src/ridge/rider.js'
import { hz, maxPoints } from '../src/ridge/road.js'

const disk = new Map()
let writable = true
globalThis.localStorage = {
  getItem: (key) => disk.get(key) ?? null,
  setItem: (key, value) => {
    if (!writable) throw Error('Full')
    disk.set(key, value)
  },
}
test('A backup sees the best trip and the first photo in any open tab without moving this rider', () => {
  disk.clear()
  const first = journey(),
    second = journey()
  const a = 'data:image/jpeg;base64,YWJj',
    b = 'data:image/jpeg;base64,ZGVm'
  second.advance(5)
  first.advance(stops[0] / SPEED)
  assert.ok(first.ring())
  assert.ok(first.photograph(0, a))
  assert.ok(first.logTrail(1, 2220))
  assert.ok(first.logFlight(3, 900))
  first.advance(LEG / SPEED)
  first.save()
  assert.equal(second.photograph(0, b), false)
  const photo = 'data:image/jpeg;base64,Z2hp'
  assert.ok(first.photograph(1, photo))
  const archive = JSON.parse(second.exportSave())
  assert.equal(archive.distance, first.progress)
  assert.equal(archive.ridges[1], 2220)
  assert.equal(archive.flights[3], 900)
  assert.deepEqual(archive.gold, [0])
  assert.equal(archive.portraits[0], a)
  assert.equal(archive.portraits[1], photo)
  assert.equal(second.progress, 30)
  assert.equal(second.state().route.i, 0)
  assert.equal(journey().portraits[0], a)
})

test('A temporary storage failure leaves a usable backup and the next checkpoint can recover', () => {
  disk.clear()
  const rider = journey()
  writable = false
  rider.advance(stops[0] / SPEED)
  assert.ok(rider.ring())
  assert.ok(rider.photograph(0, 'data:image/jpeg;base64,YWJj'))
  assert.equal(rider.writable, false)
  const file = rider.exportSave()
  assert.equal(JSON.parse(file).distance, stops[0])
  assert.deepEqual(JSON.parse(file).gold, [0])
  writable = true
  rider.advance(60 / SPEED)
  assert.ok(rider.writable)
  const loaded = journey()
  assert.equal(loaded.portraits[0], rider.portraits[0])
  assert.equal(loaded.gold, 1)
  assert.equal(loaded.progress, stops[0] + 60)
  assert.ok(loaded.importSave(file))
  assert.equal(loaded.progress, stops[0] + 60)
})

function flyStation(i) {
  const run = pilot(i)
  const s = run.state
  const axis = (d) => (Math.abs(d) < 0.17 ? 0 : Math.sign(d))
  while (!s.done) {
    const next = s.path.gates[s.index]
    const target = next ? gateAt(next, next.at) : { y: 9, z: 0 }
    run.advance(1 / 30, { y: axis(target.y - s.alt - s.vy / 8), z: axis(target.z - s.side - s.vz / 8) })
  }
  assert.equal(s.score, MAX_SCORE)
  return { score: s.score, tape: run.recording(), duration: s.path.duration, events: s.results }
}
function crossHills(i) {
  const course = stage(i)
  const race = runTrail(course)
  let cursor = 0
  for (const b of course.beats) {
    if (b.kind === 'T') continue
    const release = b.kind === 'J' ? b.start + 14 : b.aim + 5
    race.advance((b.start - cursor) / hz)
    race.input(true)
    race.advance((release - b.start) / hz)
    race.input(false)
    cursor = release
  }
  const s = race.advance(course.duration)
  assert.equal(s.score, maxPoints)
  return { score: s.score, duration: course.duration }
}
test('A four-hour tour survives a full backup and all 24 recorded flights still replay after a clean import', () => {
  disk.clear()
  const trip = journey()
  let seconds = total / SPEED
  const flights = []
  for (const { i } of routes) {
    const leg = i * LEG
    for (const point of stops) {
      trip.advance((leg + point - trip.progress) / SPEED)
      assert.ok(trip.ring())
    }
    assert.ok(trip.photograph(i, 'data:image/jpeg;base64,' + btoa(String(i))))
    trip.advance((leg + LEG - trip.progress) / SPEED)
    const hill = crossHills(i)
    const flight = flyStation(i)
    assert.ok(trip.logTrail(i, hill.score))
    assert.ok(trip.logFlight(i, flight.score, flight.tape))
    flights.push(flight)
    seconds += hill.duration + flight.duration
    assert.equal(trip.progress, leg + LEG)
  }
  trip.wear(8)
  assert.equal(Math.round(seconds / 60), 267)
  const archive = trip.exportSave()
  assert.ok(archive.length < 6200000)
  disk.clear()
  const device = journey()
  assert.ok(device.importSave(archive))
  const restored = journey()
  assert.equal(restored.outfit, 8)
  assert.equal(restored.progress, total)
  assert.equal(restored.count, 192)
  assert.equal(restored.gold, 192)
  assert.deepEqual(restored.portraits, trip.portraits)
  for (const { i } of routes) {
    assert.equal(restored.records[i], MAX_SCORE)
    assert.equal(restored.ridges[i], maxPoints)
    assert.equal(restored.reels[i], flights[i].tape)
    const playback = pilot(i, false, restored.reels[i])
    assert.deepEqual(playback.advance(flights[i].duration).results, flights[i].events)
  }
  console.log('Total seconds of riding and challenges', seconds.toFixed(3))
})
