import test from 'node:test'
import assert from 'node:assert/strict'
import { T, V } from '../lib/space.js'
import { terrainContact, coastline, terrainPoint } from '../coast/terrain.js'
import { track } from '../coast/track.js'
import { landform } from '../coast/headlands.js'
import { anchorage, lightSites } from '../venues/survey.js'
import { routes, total, LEG, locationAt } from '../race/course.js'
import { coveAt } from '../race/lines.js'
import { harvest, cropFrame, ears } from '../venues/harvest.js'
import { geometryStats } from '../lib/batch.js'

test('Inland sweeps clear every harbour and lighthouse, leaving a shipping channel', () => {
  for (const lamp of lightSites) assert.equal(landform(lamp.at).shelf, 0)
  for (let k = 0; k < 1440; k++) {
    const site = anchorage(k)
    if (site.kind !== 'clear') assert.equal(landform(site.at).shelf, 0)
  }
  for (let s = 0; s < total; s += 288.621) assert.ok(terrainPoint(s, 123, -1).y < 0)
  const open = []
  for (const i of [6, 7, 8, 9, 10, 11, 13, 14, 15, 16, 17, 18]) {
    let count = 0
    for (let d = routes[i].start; d < routes[i].end; d += 8.29) {
      if (coveAt(d)) continue
      if (terrainPoint(d, 32, -1).y > 1) count++
    }
    open.push(count)
    assert.ok(count > 360)
  }
  console.log('Inland samples by district', open)
})
test('Streamed ground and unloaded points agree across a survey tile at full distance', () => {
  const scene = new T.Scene(),
    land = coastline(scene, 1)
  for (const i of [0, 3, 6, 7, 9, 15, 18, 22]) {
    const d = i * LEG + 82.166
    const before = []
    for (let j = 0; j < 27; j++) before.push(terrainContact(d + j, j * 2, j % 2 ? 1 : -1))
    land.place(d, track(d), locationAt(d))
    for (let j = 0; j < before.length; j++) {
      const point = terrainContact(d + j, j * 2, j % 2 ? 1 : -1)
      assert.ok(before[j].distanceTo(point) < 0.000016)
      const frame = cropFrame(d + j, 3.72 + j * 0.76, -1)
      assert.ok(frame.turn.toArray().every(Number.isFinite))
    }
  }
})
test('Grain is articulated in three levels and streams with the field', () => {
  const g = [0, 1, 2].map(ears)
  for (let i = 0; i < 3; i++) {
    assert.ok(g[i].attributes.position.array.every(Number.isFinite))
    assert.ok(g[i].index.array.every((j) => j < g[i].attributes.position.count))
    if (i > 0) assert.ok(g[i].index.count < g[i - 1].index.count)
  }
  const scene = new T.Scene(),
    plots = harvest(scene)
  const land = coastline(scene, 5)
  const camera = new T.PerspectiveCamera(54, 1.73, 0.031, 1500)
  let peak = 0
  for (const d of [6 * LEG + 683, 6 * LEG + 698, 7 * LEG + 212, 8 * LEG + 854]) {
    const pose = track(d)
    camera.position.set(0, 2.2, 0)
    camera.lookAt(V(19, 0.116, -4))
    camera.updateMatrixWorld(true)
    land.place(d, pose, locationAt(d))
    plots.update({ d, clock: d / 33 }, pose, camera, 1080)
    assert.ok(plots.bank.all.length > 40)
    const stats = geometryStats(plots.bank.root)
    peak = Math.max(peak, stats.triangles)
  }
  console.log('Visible crop triangles', peak)
  assert.ok(peak > 1000 && peak < 1300000)
  plots.update({ d: 0, clock: 0 }, track(0), camera, 1080)
  assert.equal(plots.bank.root.visible, false)
})
