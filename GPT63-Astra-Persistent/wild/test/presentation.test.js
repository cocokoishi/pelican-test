import assert from 'node:assert/strict'
import { test } from 'node:test'
import { presentation } from '../film/presentation.js'
import { archive } from '../race/archive.js'
import { race } from '../race/run.js'

function setup() {
  const book = archive(null),
    output = presentation(book),
    changes = []
  const stage = {
    resolution(scale) {
      changes.push(scale)
    },
    metrics: { w: 3440, h: 1440 },
  }
  output.ready(stage)
  function frames(n, ms) {
    for (let i = 0; i < n; i++) {
      output.begin(ms)
      output.end(3.14)
    }
  }
  return { book, output, changes, frames }
}
test('The draw size is driven by actual intervals and held fixed during paused or photographic time', () => {
  const { output, book, changes, frames } = setup()
  assert.equal(output.metrics.w, 3440)
  frames(33, 1000 / 60)
  assert.deepEqual(changes, [100])
  for (let i = 0; i < 9; i++) {
    output.idle()
    frames(1, 143)
  }
  assert.equal(changes.length, 1)
  frames(43, 49)
  assert.equal(changes.at(-1), 65)
  assert.ok(output.control.stats.fps < 21)
  const before = changes.length
  output.idle()
  output.idle()
  frames(1, 801)
  assert.equal(changes.length, before)
  output.configure({ auto: false, ceiling: 100, meter: true }, false)
  assert.equal(changes.at(-1), 100)
  assert.equal(book.preferences.graphics.meter, false)
  output.configure(output.control.settings)
  assert.equal(book.preferences.graphics.meter, true)
  frames(37, 74)
  assert.equal(changes.length, before + 1)
  output.dispose()
})
test('A presentation-rate change cannot affect standings, steering or physics', () => {
  const { output } = setup(),
    a = race(archive()),
    b = race(archive())
  const input = { boost: true }
  const scales = new Set()
  for (let i = 0; i < 673; i++) {
    const t = i < 190 ? 1 / 31 : 1 / 90
    output.begin(t * 1000)
    a.update(t, input)
    output.end(2.917)
    b.update(t, input)
    scales.add(output.control.scale)
  }
  assert.ok(scales.size >= 4)
  const pose = (s) => [
    s.d,
    s.score,
    s.v,
    s.clock,
    s.rank,
    s.lane,
    s.tricks,
    s.flight,
    s.driveDistance,
    s.pack.map((x) => [x.d, x.v, x.steer]),
  ]
  assert.deepEqual(pose(a.state), pose(b.state))
})
test('Raw stutter timing cannot be mistaken for the clamped race delta or a pause sample', () => {
  const { output, frames } = setup()
  frames(4, 17)
  output.invalidate()
  frames(1, 1590)
  frames(88, 16.67)
  assert.ok(Math.abs(output.control.stats.fps - 60) < 0.02)
  assert.equal(output.control.scale, 100)
  output.configure({ target: 30 })
  frames(133, 33.33)
  assert.equal(output.control.scale, 100)
  output.configure({ target: 60 })
  frames(27, 33.33)
  assert.equal(output.control.scale, 65)
})
