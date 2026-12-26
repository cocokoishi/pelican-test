import test from 'node:test'
import assert from 'node:assert/strict'
import { T, V } from '../lib/space.js'
import { geometryStats } from '../lib/batch.js'
import { track, centre } from '../coast/track.js'
import { lighthouse } from '../coast/beacon.js'
import { ocean } from '../coast/ocean.js'
import { frontage, anchorage, nearestLight, lightSites, cell, reservedWater } from '../venues/survey.js'
import { blocksFor, harbour } from '../venues/harbour.js'
import { routes, total, locationAt } from '../race/course.js'
test('Navigation lights change only behind the horizon and carry their reflections with them', () => {
  const scene = new T.Scene(),
    tower = lighthouse(scene, lightSites[0])
  const camera = new T.PerspectiveCamera()
  assert.ok(lightSites.length > 30)
  let previous = -3000
  for (const light of lightSites) {
    const d = light.at
    assert.ok(d - previous > 1540)
    previous = d
    assert.equal(nearestLight(d), light)
    assert.ok(reservedWater(d))
    const anchor = track(d)
    tower.update(2, camera, anchor, 1, light)
    assert.ok(tower.root.visible)
    const pos = tower.root.localToWorld(V(0, 15.84, 0)).add(anchor.origin)
    assert.ok(pos.distanceTo(V(tower.echo.x, tower.echo.y, tower.echo.z)) < 1e-6)
  }
})
test('Harbour plans are deterministic and stay clear of the racing road', () => {
  let homes = 0,
    ports = 0,
    fishing = 0,
    minimum = Infinity
  const hist = new Set()
  for (let i = 0; i < cell(total); i++) {
    const site = anchorage(i)
    if (site.kind === 'clear') continue
    const layout = blocksFor(site)
    assert.ok(reservedWater(site.at))
    hist.add(site.kind)
    homes += layout.stack
    fishing += layout.vessels.length
    ports++
    assert.ok(Math.abs(site.at - nearestLight(site.at).at) > 140)
    assert.ok(site.at > i * frontage && site.at < (i + 1) * frontage)
    if (i % 37 === 0) assert.deepEqual(layout, blocksFor(anchorage(i)))
    const points = layout.pieces.filter((o) => o.name === 'platform' || o.name === 'walk').map((o) => o.at)
    points.push(...layout.vessels.map((o) => o.at))
    for (let d = -80; d <= 80; d += 4) {
      const road = centre(site.at + d)
      for (const a of points) {
        minimum = Math.min(minimum, Math.hypot(a.x - road.x, a.z - road.z))
      }
    }
  }
  console.log({ lights: lightSites.length, ports, homes, fishing, minimum })
  assert.ok(minimum > 12.01)
  assert.ok(ports > 300 && homes > 900 && fishing > 175)
  assert.ok(hist.has('quay') && hist.has('shed') && hist.has('village') && hist.has('boat'))
})
test('Daylight and lantern harbours share finite, correctly indexed buildings and bounded physical instances', () => {
  const scene = new T.Scene()
  const water = ocean(scene, { sky: {}, current: { fog: 0xd8e7ee } })
  const city = harbour(scene, water)
  for (const model of city.houses.templates) {
    for (const geometry of Object.values(model)) {
      const n = geometry.attributes.position.count
      assert.ok(geometry.index?.array.every((i) => i < n) ?? true)
      for (const channel of Object.values(geometry.attributes))
        assert.ok(channel.array.every(Number.isFinite))
    }
  }
  const camera = new T.PerspectiveCamera(64, 1.8, 0.046, 2700)
  let max = 0
  for (const route of [...routes, routes[0]]) {
    const d = route.start + 587
    const pose = track(d)
    camera.lookAt(V(56, -6, -46))
    camera.updateMatrixWorld(true)
    const cfg = locationAt(d)
    const s = { clock: d / 34, d }
    city.update(s, pose, cfg, camera, 1080)
    assert.ok(city.cached.size <= 5)
    assert.ok(water.uniforms.quayCount.value <= 4)
    for (const group of [city.bank, city.moored])
      group.root.traverseVisible((o) => {
        if (o.isInstancedMesh) assert.ok(o.instanceMatrix.array.every(Number.isFinite))
      })
    max = Math.max(max, geometryStats(city.bank.root).triangles)
  }
  console.log('Peak port triangles', max)
  assert.ok(max > 4000 && max < 1100000)
})
