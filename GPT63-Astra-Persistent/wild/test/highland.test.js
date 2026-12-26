import test from 'node:test'
import assert from 'node:assert/strict'
import { V } from '../lib/space.js'
import { span } from '../coast/track.js'
import { highlandPatch, lineLength, peak } from '../venues/highlands.js'

test('Shared mountain boundaries preserve the survey, tangent plane, strata and snow', () => {
  const keys = [-2, 0, 1, 384, 1104, 2003, 2399]
  for (let i = 1; i < 8; i++)
    keys.push((i * span) / lineLength - 1, (i * span) / lineLength, (i * span) / lineLength + 1)
  for (const n of keys)
    for (const side of [-1, 1]) {
      const a = highlandPatch(n, side),
        b = highlandPatch(n + 1, side)
      assert.equal(a.rows, b.rows)
      assert.equal(a.geometry.index.count, 6 * (a.rows - 1) * (a.columns - 1))
      const p = a.geometry.attributes,
        q = b.geometry.attributes
      for (let i = 0; i < a.rows; i++) {
        const last = (a.columns - 1) * a.rows + i
        const x = V().fromBufferAttribute(p.position, last).add(a.anchor)
        const y = V().fromBufferAttribute(q.position, i).add(b.anchor)
        assert.ok(x.distanceTo(y) < 0.000171, 'absolute position ' + n + ' ' + i)
        for (const attr of ['normal', 'color']) {
          const prev = V().fromBufferAttribute(p[attr], last)
          const next = V().fromBufferAttribute(q[attr], i)
          assert.ok(prev.distanceTo(next) < 1e-7)
          if (attr === 'normal') assert.ok(prev.y > 0 && Math.abs(prev.length() - 1) < 1e-6)
        }
        for (const axis of ['getX', 'getY']) {
          const delta = p.uv[axis](last) - q.uv[axis](i)
          assert.ok(Math.abs(delta - Math.round(delta)) < 0.000024)
        }
      }
      a.geometry.dispose()
      b.geometry.dispose()
    }
})
test('Opposite shore stays beyond the active water and foothills stay below the adjacent slope', () => {
  for (let r = 0; r < 8; r++) {
    for (let s = span * r; s < span * (r + 1); s += 239.71) {
      assert.ok(peak(s, 136, -1, r, 12) < -12)
      assert.ok(peak(s, 27, 1, r, 12) < 10)
    }
  }
})
