import test from 'node:test'
import { strict as assert } from 'node:assert'
import { take, frames, fps, shots } from '../src/encounters/timeline.js'

test('The complete in-engine short visits all 24 roadside stories and ends with the last physical delivery', () => {
  assert.equal(frames / fps, 60)
  const counts = shots.map(() => 0)
  for (let n = 0; n < frames; n++) {
    const { state, id, key, chirp } = take(n)
    counts[id]++
    assert.equal(state.route.i, Math.min(id, 23))
    if (id === 24) assert.ok(state.local > 2820)
    else assert.equal(state.encounter.id, id)
    assert.ok(key.every(Number.isFinite))
    assert.ok(chirp >= 0 && chirp <= 1)
  }
  assert.deepEqual(
    counts,
    shots.map((s) => s[0]),
  )
  assert.equal(take(frames + 3).id, 24)
  assert.equal(take(-1).id, 0)
  for (const shot of shots) {
    assert.deepEqual(take(shot.offset).key, shot[2])
    take(shot.offset + shot[0] - 1).key.forEach((x, i) => assert.ok(Math.abs(shot[3][i] - x) < 1e-9))
  }
})
