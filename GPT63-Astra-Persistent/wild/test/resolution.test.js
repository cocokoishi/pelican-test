import test from 'node:test'
import assert from 'node:assert/strict'
import { graphicsOptions, standardGraphics, rasterSize, resolutionControl } from '../film/resolution.js'
import { gpuClock } from '../film/gpu-clock.js'
import { archive } from '../race/archive.js'

const frame = 1000 / 60
function visit(control, ms, n, gpu = 0, cpu = 0) {
  const scales = []
  for (let i = 0; i < n; i++) if (control.sample(ms, i % 4 ? 0 : gpu, cpu)) scales.push(control.scale)
  return scales
}
test('The default uses the full drawing buffer, targets 60 and ignores isolated shader stalls', () => {
  const control = resolutionControl()
  assert.deepEqual(control.settings, standardGraphics)
  assert.equal(control.scale, 100)
  assert.deepEqual(visit(control, frame, 161), [])
  for (let j = 0; j < 8; j++) {
    control.sample(380)
    visit(control, frame, 62)
  }
  assert.equal(control.stats.changes, 0)
  assert.ok(control.stats.fps > 59.8)
  assert.deepEqual(rasterSize(3840, 2160, 65), { width: 2496, height: 1404 })
  assert.deepEqual(rasterSize(1327, 827, 100), { width: 1327, height: 827 })
  assert.deepEqual(rasterSize(1, 1, 65), { width: 1, height: 1 })
})
test('React within a few missed frames, hold the floor, then recover slowly once the road clears', () => {
  const c = resolutionControl()
  const pressure = visit(c, 38, 5)
  assert.deepEqual(pressure, [80])
  visit(c, 58, 60)
  assert.equal(c.scale, 65)
  assert.deepEqual(visit(c, frame, 30), [])
  const steady = visit(c, frame, 810)
  assert.deepEqual(steady, [70, 75, 80, 85, 90, 95, 100])
  assert.equal(c.scale, 100)
})
test('Vsync-only fallback can find headroom but backs off from repeated failed probes', () => {
  const c = resolutionControl()
  let low = 0,
    high = 0,
    attempts = 0
  for (let i = 0; i < 3600; i++) {
    const size = c.scale
    if (c.sample(size > 80 ? (i % 3 === 0 ? 2 : 1) * frame : frame) && i > 250 && c.scale > 80) attempts++
    if (i > 250 && c.scale < 80) low++
    if (i > 250 && c.scale > 80) high++
  }
  assert.equal(low, 0)
  assert.ok(high < 341)
  assert.ok(attempts >= 2 && attempts < 13, attempts)
})
test('Long sessions preserve 60 fps across alternating pixel loads without changing the physics clock', () => {
  const c = resolutionControl({ floor: 55 })
  const cases = [8, 21, 32, 46, 11]
  const observations = []
  for (const cost of cases) {
    let within = 0
    for (let j = 0; j < 600; j++) {
      const gpu = 2 + cost * (c.scale / 100) ** 2
      if (j >= 240 && gpu <= frame * 1.035) within++
      c.sample(Math.max(frame, gpu), j % 4 === 0 ? gpu : 0, 3.8)
    }
    observations.push([cost, c.scale, within])
    assert.ok(within >= 336, JSON.stringify(observations))
  }
  assert.equal(observations.at(-1)[1], 100)
  console.log('Synthetic trace [load ms, settled percentage, frames in budget out of 360]', observations)
})
test('Paused, hidden and CPU-limited time cannot be mistaken for GPU load', () => {
  const c = resolutionControl()
  visit(c, 21, 61, 5, 19)
  assert.equal(c.scale, 100)
  const epoch = c.epoch
  c.reset()
  c.sample(6000)
  assert.ok(c.epoch > epoch)
  assert.equal(c.scale, 100)
  visit(c, frame, 70, 14, 4)
  assert.equal(c.scale, 100)
  visit(c, frame, 52, 18, 5)
  assert.ok(c.scale < 100)
})
test('Manual resolution and limited ranges survive the existing save format, including a new run', () => {
  let data = JSON.stringify({ version: 1, checkpoint: 93, score: 91472, times: [48.921] })
  const store = {
    getItem: () => data,
    setItem: (k, v) => {
      data = v
    },
  }
  const book = archive(store)
  assert.deepEqual(book.preferences.graphics, standardGraphics)
  const manual = { auto: false, floor: 55, ceiling: 85, target: 90, meter: true }
  book.setGraphics(manual)
  const restored = archive(store)
  assert.deepEqual(restored.preferences.graphics, manual)
  assert.equal(restored.data.score, 91472)
  assert.equal(restored.data.checkpoint, 93)
  restored.clearRun()
  assert.deepEqual(archive(store).preferences.graphics, manual)
  const c = resolutionControl(manual)
  visit(c, 51, 100)
  visit(c, 6, 900)
  assert.equal(c.scale, 85)
  c.configure({ ...manual, auto: true })
  visit(c, 51, 70)
  assert.equal(c.scale, 55)
  c.configure({ ...manual, auto: true, floor: 80 })
  assert.equal(c.scale, 80)
  const active = c.epoch
  c.configure({ ...c.settings, meter: false })
  assert.equal(c.epoch, active)
  c.configure({ ...manual, auto: false })
  assert.equal(c.scale, 85)
  assert.deepEqual(graphicsOptions({ floor: '12', meter: 'yes', target: NaN }), standardGraphics)
  assert.deepEqual(graphicsOptions({ floor: 118, ceiling: 4 }), {
    ...standardGraphics,
    ceiling: 50,
    floor: 50,
  })
  const volatile = archive(null)
  assert.equal(volatile.setGraphics(manual), false)
  assert.deepEqual(volatile.preferences.graphics, manual)
})

test('Timer queries are bounded, disjoint-aware and never read synchronously', () => {
  assert.equal(gpuClock(null), null)
  assert.equal(
    gpuClock({
      getExtension() {
        return null
      },
    }),
    null,
  )
  let available = false,
    open = null,
    lost = false,
    disposed = 0,
    results = 0,
    slots = 0
  const fake = {
    QUERY_RESULT_AVAILABLE: 1,
    QUERY_RESULT: 2,
    getExtension: (name) =>
      name === 'EXT_disjoint_timer_query_webgl2' ? { TIME_ELAPSED_EXT: 3, GPU_DISJOINT_EXT: 4 } : null,
    beginQuery(target, key) {
      assert.equal(open, null)
      open = key
    },
    endQuery() {
      assert.ok(open)
      open = null
    },
    getParameter(t) {
      assert.equal(t, 4)
      return lost
    },
    getQueryParameter(key, what) {
      if (what === 1) return available
      assert.equal(what, 2)
      assert.ok(available && !lost)
      results++
      return 8312500
    },
    createQuery() {
      return ++slots
    },
    deleteQuery() {
      disposed++
    },
  }
  const timer = gpuClock(fake)
  const step = (serial) => {
    const value = timer.begin(serial)
    timer.end()
    return value
  }
  for (let i = 0; i < 35; i++) assert.equal(step(0), 0)
  assert.equal(slots, 4)
  assert.equal(results, 0)
  available = true
  assert.equal(step(1), 0)
  lost = true
  assert.equal(step(1), 0)
  lost = false
  const values = Array.from({ length: 21 }, () => step(2))
  assert.ok(values.some((v) => v === 8.3125))
  assert.ok(results > 0)
  timer.dispose()
  assert.equal(disposed, slots)
  assert.equal(open, null)
})
