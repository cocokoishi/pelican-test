import test from 'node:test'
import assert from 'node:assert/strict'
import { width, segments, step, leaves, focalX, strip, spread, lastFace } from '../src/folio/turn.js'

test('Each paper strip is inextensible throughout a turn. The hard covers remain flat.', () => {
  for (const board of [true, false])
    for (let i = 0; i <= 100; i++) {
      const p = strip(i / 100, board)
      assert.equal(p.length, segments + 1)
      for (let j = 1; j < p.length; j++) {
        const { x, z, nx, nz } = p[j],
          prev = p[j - 1]
        assert.ok(z >= 0)
        assert.ok(Math.abs(Math.hypot(x - prev.x, z - prev.z) - width / segments) < 1e-10)
        assert.ok(Math.abs(nx * nx + nz * nz - 1) < 1e-10)
        if (board) assert.equal(nx, prev.nx)
      }
      if (i === 0 || i === 100) assert.ok(Math.abs(Math.abs(p.at(-1).x) - width) < 1e-10)
    }
})
test('Desktop spreads and phone pages visit every letter and both covers in order', () => {
  for (const portrait of [false, true]) {
    const visited = []
    let page = 0
    while (page !== lastFace) {
      const next = step(page, 1, portrait)
      visited.push(page)
      assert.ok(next > page)
      assert.equal(step(next, -1, portrait), page)
      const { left, right, front, back } = leaves(page, next)
      if (spread(next) > spread(page)) {
        assert.equal(front, spread(page) * 2)
        assert.equal(back, spread(next) * 2 - 1)
      } else {
        assert.equal(front, null)
        assert.equal(back, null)
        assert.equal(left, page)
        assert.equal(right, next)
      }
      page = next
    }
    assert.equal(visited.length, portrait ? 49 : 25)
    assert.equal(focalX(0, portrait), width / 2)
    assert.equal(focalX(49, portrait), -width / 2)
    assert.equal(step(0, -1, portrait), 0)
    assert.equal(step(49, 1, portrait), 49)
  }
})
