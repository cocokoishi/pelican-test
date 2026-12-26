import { strict as assert } from 'node:assert'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { T } from '../lib/space.js'
import { installAssets } from '../lib/stock.js'
import { warmScan } from '../lib/scan.js'
import { forest } from '../venues/forest.js'
import { locationAt, routes, LEG } from '../race/course.js'
import { roadPose } from '../coast/track.js'
import { geometryStats } from '../lib/batch.js'

test('Every wood and leaf scan has three decodable, finite levels of detail', async () => {
  const names = ['island', 'fir', 'jacaranda', 'shrub'].map((k) => 'forest/' + k + '.bin')
  const catalog = Object.fromEntries(
    names.map((id) => [
      id,
      'data:application/octet-stream;base64,' + readFileSync('wild/assets/' + id).toString('base64'),
    ]),
  )
  installAssets(catalog)
  const scans = await Promise.all(names.map(warmScan))
  installAssets(null)
  for (const levels of scans) {
    assert.equal(levels.length, 9)
    for (let k = 0; k < 9; k++) {
      const g = levels[k]
      assert.ok(g.attributes.position.array.every(Number.isFinite))
      assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
      assert.ok(g.boundingSphere.radius > 0.21)
      if (k % 3 > 0) assert.ok(g.index.count < levels[k - 1].index.count)
      if (k % 3 === 2) assert.ok(g.index.count < 6800)
    }
  }
  const scene = new T.Scene()
  const growth = forest(scene)
  const camera = new T.PerspectiveCamera(48, 16 / 9, 0.05, 2300)
  const peak = []
  for (const r of routes) {
    const s = { d: r.start + 0.14 * LEG, clock: r.i }
    const base = roadPose(s.d, 0)
    const target = base.forward.clone().multiplyScalar(18).addScaledVector(base.right, 8)
    camera.position.copy(base.forward).multiplyScalar(-4).setY(2.6)
    camera.lookAt(target)
    camera.updateMatrixWorld(true)
    growth.place(s, base, locationAt(s.d), camera, 1080)
    const stat = geometryStats(growth.bank.root)
    if (r.region === 3) assert.equal(stat.triangles, 0)
    if (r.region === 4 || r.region === 6) assert.ok(stat.triangles > 0)
    peak.push(Math.round(stat.triangles / 1000))
    scene.traverseVisible((o) => {
      if (!o.isInstancedMesh) return
      assert.ok(o.instanceMatrix.array.every(Number.isFinite))
      assert.ok(o.count > 0)
    })
  }
  console.log('Woodline, thousands of triangles:', peak.join('/'))
  assert.ok(Math.max(...peak) < 5000)
})
