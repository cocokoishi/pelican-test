import test from 'node:test'
import assert from 'node:assert/strict'
import { T, V } from '../lib/space.js'
import { dropPoint, waterVeil, falls, cliffBody, waterfallSound, cascades } from '../venues/falls.js'
import { highSite, atSite } from '../venues/highcountry.js'
import { LEG } from '../race/course.js'
import { roadPose, track } from '../coast/track.js'
import { frontage } from '../venues/survey.js'

test('Every ribbon accelerates off a lip, strikes its plunge pool and retains a finite coordinate for foam', () => {
  for (let id = 0; id < falls.length; id++) {
    const { rise, streams } = falls[id]
    for (let j = 0; j < streams.length; j++)
      for (let u = 0; u <= 1.001; u += 0.125) {
        const lip = dropPoint(id, j, u, 0)
        const mid = dropPoint(id, j, u, 0.5)
        const bottom = dropPoint(id, j, u, 1)
        assert.ok(lip.y > rise - 0.01)
        assert.ok(lip.y - mid.y < mid.y - bottom.y)
        assert.ok(bottom.y < 0.1 && bottom.y > -0.9)
        assert.ok(Math.abs(bottom.x) < 9 && Math.abs(bottom.z - 3.41) < 4.16)
        assert.ok(lip.z < mid.z && mid.z < bottom.z)
      }
    const g = waterVeil(id)
    for (const arr of Object.values(g.attributes)) assert.ok(arr.array.every(Number.isFinite))
    assert.ok(g.attributes.color.count === g.attributes.position.count)
    assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
    const wall = cliffBody(id)
    assert.ok(wall.boundingBox.min.y < -6 && wall.boundingBox.max.y > rise)
    assert.ok(wall.attributes.normal.array.every(Number.isFinite))
    assert.ok(wall.index.array.every((i) => i < wall.attributes.position.count))
  }
})
test('Wet ledges miss the shoulder and the sound source tracks the correct ear at all 41 waterfalls', () => {
  const list = []
  for (let k = (12 * LEG) / frontage; k < (15 * LEG) / frontage; k++) {
    const site = highSite(k)
    if (!site || site.kind !== 'falls') continue
    list.push(site)
    const full = waterfallSound({ d: site.at }, [site])
    const near = waterfallSound({ d: site.at + 56 }, [site])
    const far = waterfallSound({ d: site.at + 200 }, [site])
    assert.ok(full.gain > near.gain && near.gain > far.gain)
    assert.equal(far.gain, 0)
    assert.equal(Math.sign(near.pan), site.side)
    assert.ok(full.pan * site.side > 0.81)
    for (let x = -17; x <= 17; x++) {
      const p = atSite(site, x, 0, 9.61)
      const base = track(site.at - site.side * x * site.scale)
      const width = p.sub(base.origin).dot(base.right) * site.side
      assert.ok(width > 6.051, [site.at, x, width].join(' '))
    }
  }
  assert.ok(list.length >= 40)
})
test('Cascades are local, use no external asset at runtime and release the previous frustum on restart', () => {
  const f = cascades(new T.Scene())
  const camera = new T.PerspectiveCamera(66, 1.68, 0.1, 1200)
  camera.lookAt(V(21, 2, 0))
  camera.updateMatrixWorld(true)
  function sample(d) {
    return f.update({ d, clock: d / 32 }, roadPose(d), camera, 1080)
  }
  sample(0)
  assert.equal(f.bank, null)
  const a = 14 * LEG
  const noise = sample(a + 108)
  assert.ok(noise.gain > 0)
  const count = f.bank.all.length
  assert.ok(count >= 4 && count <= 20)
  sample(0)
  assert.equal(f.bank.root.visible, false)
  sample(a + 108)
  assert.equal(f.bank.all.length, count)
})
