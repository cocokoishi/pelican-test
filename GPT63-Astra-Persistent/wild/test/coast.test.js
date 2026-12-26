import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { V } from '../lib/space.js'
import { centre, track, roadPose, zoneAt } from '../coast/track.js'
import { axle } from '../cycle/fit.js'
import { total } from '../../src/routes.js'
import { stripGeometry, sectionLength } from '../coast/asphalt.js'
import { unpack } from '../lib/scan.js'

test('Positions on the survey stay in metres and attached to both tyres over the full trip', () => {
  assert.equal(zoneAt(-11), 0)
  assert.equal(zoneAt(total), 7)
  for (let x = 0; x < total; x += 7.91) {
    const a = centre(x),
      b = centre(x + 1)
    assert.ok(Math.abs(a.distanceTo(b) - 1) < 0.000057)
    const { forward, up, right, origin, front, rear, rotation } = roadPose(x)
    assert.ok(origin.y > 1)
    assert.ok(Math.abs(forward.dot(up)) < 1e-9)
    assert.ok(Math.abs(right.dot(up)) < 1e-9)
    assert.ok(Math.abs(right.dot(forward)) < 1e-9)
    assert.ok(Math.abs(rotation.length() - 1) < 1e-9)
    assert.ok(front.distanceTo(forward.clone().multiplyScalar(axle)) < 0.00021)
    assert.ok(rear.distanceTo(forward.clone().multiplyScalar(-axle)) < 0.00021)
  }
})
test('No cracks at section borders or where the longitudinal texture wraps', () => {
  for (const distance of [-48, 0, 2400, 8640, 69120]) {
    const start = distance - sectionLength
    const a = stripGeometry(start, centre(start))
    const b = stripGeometry(distance, centre(distance))
    const p = a.attributes.position
    for (let k = 0; k < 13; k++) {
      const u = V()
        .fromBufferAttribute(p, p.count - 13 + k)
        .add(centre(start))
      const v = V().fromBufferAttribute(b.attributes.position, k).add(centre(distance))
      assert.ok(u.distanceTo(v) < 0.00001)
      const lane = track(distance).right
      assert.ok(Number.isFinite(u.dot(lane)))
    }
    a.dispose()
    b.dispose()
  }
})
test('Every embedded scan decodes into complete triangles and a normalised UV set', async () => {
  for (const dir of ['geology', 'botany']) {
    const files = readdirSync('wild/assets/' + dir).filter((k) => k.endsWith('.bin'))
    assert.ok(files.length >= 3)
    for (const f of files) {
      const bytes = readFileSync('wild/assets/' + dir + '/' + f)
      const group = await unpack(bytes)
      let ceiling = Infinity
      if (dir === 'geology') assert.equal(group.length, 3)
      for (const g of group) {
        assert.equal(g.index.count % 3, 0)
        assert.ok(g.boundingSphere.radius > 0)
        assert.equal(g.getAttribute('normal').count, g.getAttribute('position').count)
        assert.equal(g.getAttribute('uv').normalized, true)
        assert.ok(g.index.array.every((index) => index < g.attributes.position.count))
        if (dir === 'geology') {
          assert.ok(g.index.count < ceiling, f)
          ceiling = g.index.count
        }
      }
    }
  }
})
