import { test } from 'node:test'
import assert from 'node:assert/strict'
import { surveyQueue, asphaltReach, landReach, backgroundSurvey } from '../coast/survey.js'
import { sectionLength } from '../coast/asphalt.js'
function fixture(d = 0) {
  const tasks = []
  const worker = {
    closed: 0,
    postMessage(m) {
      tasks.push({ ...m })
    },
    terminate() {
      this.closed++
    },
  }
  const queue = surveyQueue(worker, d)
  const deliver = (m) =>
    worker.onmessage({
      data: {
        ...m,
        attributes: [['position', new Float32Array(9), 3, false]],
        index: Uint16Array.of(0, 1, 2),
        bounds: [1, 2, 3, 4],
      },
    })
  return { worker, queue, tasks, deliver }
}
test('A coast read never waits, reuses transferred storage, and rejects a late reply after restart', () => {
  const { queue, tasks, deliver, worker } = fixture()
  assert.equal(tasks.length, asphaltReach * 2 + 1 + (landReach * 2 + 1) * 2)
  const first = tasks[0]
  assert.equal(queue.take(first.tile, first.side), undefined)
  deliver(first)
  assert.equal(queue.stats.stale, 1)
  for (const task of tasks.slice(1)) deliver(task)
  assert.equal(queue.ready, tasks.length - 1)
  const g = queue.take(0, 0)
  assert.ok(g.isBufferGeometry)
  assert.equal(g.boundingSphere.center.z, 3)
  assert.equal(g.boundingSphere.radius, 4)
  assert.equal(g.attributes.position.count, 3)
  assert.deepEqual([...g.index.array], [0, 1, 2])
  assert.equal(queue.take(0, 0), undefined)
  queue.advance(1)
  assert.equal(queue.size, 6)
  const old = tasks.at(-1)
  queue.advance(2160)
  queue.advance(0)
  deliver(old)
  assert.equal(queue.ready, 0)
  assert.equal(queue.stats.stale, 2)
  const n = tasks.length
  queue.advance(1)
  assert.equal(tasks.length, n)
  for (const task of tasks.slice(-6)) deliver(task)
  queue.advance(sectionLength)
  assert.equal(queue.size, 6)
  assert.equal(queue.ready, 3)
  queue.close()
  queue.close()
  queue.advance(12384)
  assert.equal(queue.size, 0)
  assert.equal(worker.closed, 1)
})
test('The standalone synchronous survey remains available with workers blocked or denied', () => {
  assert.equal(backgroundSurvey(0), undefined)
  const { queue, worker } = fixture(3200)
  worker.onerror({})
  assert.equal(queue.size, 0)
  assert.equal(queue.take(66, 0), undefined)
  assert.equal(worker.closed, 1)
  const denied = {
    postMessage() {
      throw Error('blocked')
    },
    terminate() {},
  }
  const safe = surveyQueue(denied, 0)
  safe.advance(73001)
  assert.equal(safe.size, 0)
})
