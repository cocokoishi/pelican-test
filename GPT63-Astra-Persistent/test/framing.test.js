import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'
import { frame, gate, magnify, reframe } from '../src/framing.js'
const aspects = [16 / 9, 9 / 16, 1, 390 / 844, 21 / 9, 16 / 10, 4 / 3, 32 / 9]
const tiny = 1e-9

test('Off-centre crops are clamped, keep their selected shape and fill the long edge at 3840 pixels', () => {
  for (const aspect of aspects)
    for (const ratio of [...aspects, aspect]) {
      for (const scale of [0.4, 1, 2.25, 4, 8])
        for (const p of [-0.1, 0, 0.23, 0.57, 0.9, 1, 1.4]) {
          const b = frame(aspect, ratio, scale, p, 1 - p)
          const g = gate(b)
          assert.ok(b.width > 0 && b.height > 0)
          assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.width <= 1 + tiny && b.y + b.height <= 1 + tiny)
          assert.ok(b.scale >= 1 && b.scale <= 4)
          assert.ok(Math.abs((aspect * b.width) / b.height - ratio) < tiny)
          assert.equal(Math.max(g.width, g.height), 3840)
          assert.ok(g.left + g.width <= g.fullWidth + tiny && g.top + g.height <= g.fullHeight + tiny)
          assert.ok(Math.abs(g.fullWidth / g.fullHeight - aspect) < 0.001)
        }
    }
  for (const aspect of aspects) {
    const native = gate(frame(aspect))
    assert.equal(native.left, 0)
    assert.equal(native.top, 0)
    assert.equal(native.width, native.fullWidth)
    assert.equal(native.height, native.fullHeight)
  }
})

test('Drag, pointer-centred zoom and format changes preserve the requested focal point', () => {
  const b = frame(16 / 9, 9 / 16, 1.7, 0.3, 0.4)
  const px = b.x + 0.71 * b.width,
    py = b.y + 0.13 * b.height
  const zoom = magnify(16 / 9, b, 3.5, px, py)
  assert.ok(Math.abs((px - zoom.x) / zoom.width - 0.71) < tiny)
  assert.ok(Math.abs((py - zoom.y) / zoom.height - 0.13) < tiny)
  const move = reframe(16 / 9, zoom, 1, 3, 0.1, 0.12)
  assert.ok(Math.abs(move.x + move.width * 0.5 - (zoom.x + zoom.width * 0.5) - 0.1) < tiny)
  assert.ok(Math.abs(move.y + move.height * 0.5 - (zoom.y + zoom.height * 0.5) - 0.12) < tiny)
  const clamped = reframe(16 / 9, move, 1, 2, -1, 1)
  assert.equal(clamped.x, 0)
  assert.equal(clamped.y, 0.5)
})

test('Every padded print tile maps back to the original camera rays, even when composed for a phone', () => {
  const ray = (c, x, y) => new Vector3(2 * x - 1, 1 - 2 * y, 0.35).unproject(c).sub(c.position).normalize()
  for (const aspect of aspects)
    for (const ratio of [16 / 9, 9 / 16, 1, 21 / 9]) {
      const source = new PerspectiveCamera(31.75, aspect, 0.1, 220)
      source.zoom = 1.11
      source.position.set(2.21, 9.14, -7.2)
      source.lookAt(0.32, 1.78, 1.19)
      source.updateProjectionMatrix()
      source.updateMatrixWorld(true)
      const box = frame(aspect, ratio, 2.19, 0.68, 0.27)
      const g = gate(box)
      const tw = Math.ceil(g.width / Math.ceil(g.width / 1280))
      const th = Math.ceil(g.height / Math.ceil(g.height / 1280))
      const pad = 18,
        rw = tw + 2 * pad,
        rh = th + 2 * pad
      const camera = source.clone()
      for (let x = 0; x < g.width; x += tw)
        for (let y = 0; y < g.height; y += th) {
          camera.setViewOffset(g.fullWidth, g.fullHeight, g.left + x - pad, g.top + y - pad, rw, rh)
          for (const u of [0, tw / 2, tw])
            for (const v of [0, th / 2, th]) {
              const a = ray(camera, (u + pad) / rw, (v + pad) / rh)
              const b = ray(
                source,
                box.x + (box.width * (x + u)) / g.width,
                box.y + (box.height * (y + v)) / g.height,
              )
              assert.ok(a.distanceTo(b) < 0.00012)
            }
        }
      assert.equal(source.view, null)
    }
})
