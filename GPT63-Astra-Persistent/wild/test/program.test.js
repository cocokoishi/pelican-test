import test from 'node:test'
import assert from 'node:assert/strict'
import {
  flyby,
  playOrder,
  regionTheme,
  schedule,
  arc,
  interval,
  length,
  bar,
  transition,
} from '../sound/program.js'
import { archive } from '../race/archive.js'
import { audioBytes } from '../sound/decode.js'
test('Base64 and the preference migration work without network requests', () => {
  assert.deepEqual([...audioBytes('data:audio/mpeg;base64,AG+Atv8=')], [0, 111, 128, 182, 255])
  let stored = JSON.stringify({ version: 1, muted: true, times: [64.23], checkpoint: 1 })
  const storage = {
    getItem: () => stored,
    setItem: (k, string) => {
      stored = string
    },
  }
  const old = archive(storage)
  assert.equal(old.preferences.music, true)
  assert.equal(old.preferences.muted, true)
  old.setPreference('music', false)
  old.setPreference('muted', false)
  const after = archive(storage)
  assert.equal(after.preferences.music, false)
  assert.equal(after.preferences.muted, false)
  assert.equal(after.data.times[0], 64.23)
  assert.equal(after.at, 1600)
})
test('Every reel contains the full score and avoids repeating the previous ending', () => {
  let last = -1
  for (let turn = 0; turn < 36; turn++)
    for (let leg = 0; leg < 24; leg++) {
      const line = playOrder(leg, turn, last)
      assert.notEqual(line[0], last)
      assert.deepEqual([...line].sort(), [0, 1, 2, 3, 4, 5, 6])
      last = line.at(-1)
    }
})
test('Regional changes cue the local score without replaying either of the previous two tracks', () => {
  const recent = [-1, -1]
  const themes = new Set()
  for (let leg = 0; leg < 24; leg++) {
    const theme = regionTheme(leg)
    themes.add(theme)
    const line = playOrder(leg, Math.floor(leg / 3), recent[1], recent)
    if (!recent.includes(theme)) assert.equal(line[0], theme)
    assert.ok(!recent.includes(line[0]) && !recent.includes(line[1]))
    recent.splice(0, 2, ...line.slice(-2))
  }
  assert.equal(themes.size, 7)
  assert.equal(0, playOrder(0, 0)[0])
  assert.equal(4, playOrder(10, 0)[0])
  assert.equal(5, playOrder(16, 0)[0])
  assert.equal(6, playOrder(20, 0)[0])
})
test('Playback is bar-aligned and holds constant average power through the overlap', () => {
  const a = arc(true),
    b = arc(false)
  for (let i = 0; i < a.length; i++) assert.ok(Math.abs(a[i] ** 2 + b[i] ** 2 - 1) < 1e-6)
  const events = [],
    curves = []
  const node = {
    connect(target) {
      return target
    },
    start(...args) {
      events.push(args)
    },
  }
  const ctx = {
    createGain: () => ({ ...node, gain: { setValueCurveAtTime: (...args) => curves.push(args) } }),
    createBufferSource: () => ({ ...node }),
  }
  const at = 31.025
  const first = schedule(ctx, { duration: 96.024 }, node, at, 0.5, true)
  const second = schedule(ctx, { duration: 96 }, node, first.next, 0.491)
  assert.ok(Math.abs(events[0][1] - 0.01656) < 1e-4)
  assert.equal((second.next - at) / bar, 124)
  assert.equal(interval, 62 * bar)
  assert.equal(curves[1][1], curves[2][1])
  assert.equal(curves[1][2], transition)
  assert.equal(curves[2][2], transition)
  assert.equal(first.ends, at + length)
})
test('Passing sounds are synchronized to the near crossing on either side', () => {
  const rider = { d: 47, lane: 0, lateral: 0, vy: 0, v: 37, lift: 0 }
  const ahead = { ...rider, d: 52, v: 27, lane: 1.1 }
  const behind = { ...rider, d: 45, v: 43, lane: -1.4 }
  assert.ok(flyby(rider, ahead).pan > 0)
  assert.equal(flyby(rider, ahead).time, 0.5)
  assert.ok(flyby(rider, behind).pan < 0)
  for (const p of [
    { ...ahead, d: 39 },
    { ...ahead, d: 54 },
    { ...ahead, lift: 9 },
    { ...ahead, v: 36 },
  ]) {
    assert.equal(flyby(rider, p), null)
  }
})
