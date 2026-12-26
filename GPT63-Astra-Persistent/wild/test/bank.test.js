import test from 'node:test'
import assert from 'node:assert/strict'
import { V, seed } from '../lib/space.js'
import { sectionLength } from '../coast/asphalt.js'
import { centre } from '../coast/track.js'
import { bedrock, terrainContact } from '../coast/terrain.js'

test('Root sockets land on the same slope triangles as the rendered erosion mesh', () => {
  const rng = seed(6447)
  let count = 0,
    worst = 0
  for (const k of [0, 2, 5, 398, 1234, 3653, 8301]) {
    const d0 = k * sectionLength
    for (const side of [-1, 1]) {
      const origin = centre(d0),
        geo = bedrock(d0, side, origin)
      const { strata, position } = geo.attributes
      for (let q = 0; q < 31; q++) {
        const s = d0 + sectionLength * rng(),
          distance = 0.048 + (side > 0 ? 54.32 : 12.37) * rng()
        const at = s - d0 + strata.getX(0),
          z = (distance + 0.062) * side
        const actual = terrainContact(s, distance, side).sub(origin)
        let found = false
        for (let j = 0; j < geo.index.count; j += 3) {
          const a = geo.index.getX(j),
            b = geo.index.getX(j + 1),
            c = geo.index.getX(j + 2)
          const x1 = strata.getX(a),
            z1 = strata.getY(a)
          if (Math.abs(x1 - at) > 0.45) continue
          const x2 = strata.getX(b) - x1,
            z2 = strata.getY(b) - z1
          const x3 = strata.getX(c) - x1,
            z3 = strata.getY(c) - z1
          const den = x2 * z3 - x3 * z2
          const u = ((at - x1) * z3 - (z - z1) * x3) / den
          const v = ((z - z1) * x2 - (at - x1) * z2) / den
          if (u < 0 || v < 0 || u + v > 1) continue
          const sample = V()
            .fromBufferAttribute(position, a)
            .multiplyScalar(1 - u - v)
            .addScaledVector(V().fromBufferAttribute(position, b), u)
            .addScaledVector(V().fromBufferAttribute(position, c), v)
          const error = actual.distanceTo(sample)
          worst = Math.max(worst, error)
          assert.ok(error < 0.000147)
          count++
          found = true
          break
        }
        assert.ok(found)
      }
      geo.dispose()
    }
  }
  console.log('Contacts', count, 'max error mm', worst * 1000)
})
