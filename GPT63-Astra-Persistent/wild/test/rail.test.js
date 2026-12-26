import test from 'node:test'
import assert from 'node:assert/strict'
import { T, V } from '../lib/space.js'
import { track } from '../coast/track.js'
import { along } from '../race/lines.js'
import { splits } from '../race/course.js'
import { bridgeAt, nearestCrossing, overpass, radius, spring, span, trackLevel } from '../venues/viaduct.js'
import { trainMotion, expressLine } from '../venues/train.js'
import { reservedWater } from '../venues/survey.js'
test('Crossings span the entire riding envelope and leave the ramp flight path clear', () => {
  let n = 0,
    clearance = Infinity,
    margin = Infinity
  const sites = Array.from({ length: splits }, (_, i) => bridgeAt(i)).filter(Boolean)
  for (const site of sites) {
    assert.equal(nearestCrossing(site.at), site)
    assert.ok(!reservedWater(site.at))
    assert.ok(along(site.at - 213.999, site.at + 46.99).every((m) => m.type !== 'ramp'))
    for (let u = -7; u <= 7; u += 0.25) {
      const road = track(site.at + u)
      for (const lane of [-5.34, 0, 5.34]) {
        const test = road.locate(lane)
        test.sub(site.origin).applyAxisAngle(V(0, 1, 0), -site.yaw)
        if (Math.abs(test.z) > 4.31) continue
        const x = Math.abs(test.x)
        assert.ok(x < radius - 1.321)
        margin = Math.min(margin, radius - x)
        clearance = Math.min(clearance, spring + Math.sqrt(radius * radius - x * x) - test.y)
      }
    }
    n += Number(site.rail)
  }
  console.log({ arches: sites.length, rail: n, clearance, margin, first: sites[0].at })
  assert.equal(sites[0].at, 313)
  assert.ok(sites.length > 36 && n > 21)
  assert.ok(clearance > 10.77)
})
test('A train runs on its own clock once committed. Stopping the race pauses the wheels as well', () => {
  const site = bridgeAt(0)
  const s = { d: 0, clock: 0, v: 23.76 }
  let pose = trainMotion(site, s)
  const x = pose.x
  for (let n = 0; n < 120; n++) {
    s.clock += 1 / 60
    s.v = 8
    s.d += s.v / 60
    pose = trainMotion(site, s, pose)
  }
  assert.ok(Math.abs(pose.x - x - pose.velocity * 2) < 1e-8)
  const paused = trainMotion(site, s, pose)
  assert.equal(paused.x, pose.x)
  const reset = trainMotion(site, { clock: 0, d: 0, v: 23.76 }, paused)
  assert.equal(reset.x, x)
})
test('The engine, beams, tyres and con rods stay registered to the same gauge', () => {
  const scene = new T.Scene(),
    bridge = overpass(scene),
    train = expressLine(scene)
  const camera = new T.PerspectiveCamera(62, 1.68, 0.032, 2030)
  const s = { d: 0, v: 27, clock: 0 }
  const site = bridgeAt(0)
  const seen = new Set()
  for (let j = 0; j < 71; j++) {
    s.clock += 0.174
    s.d += 0.174 * s.v
    const pose = track(s.d)
    camera.lookAt(site.origin.clone().sub(pose.origin))
    camera.updateMatrixWorld()
    const crossing = bridge.update(s, pose, camera, 1080)
    const sound = train.update(s, pose, crossing, 0.017)
    assert.ok(Number.isFinite(sound.age))
    assert.ok(Math.abs(train.frame.position.y - (site.origin.y - pose.origin.y) - trackLevel) < 1e-9)
    for (const side of train.engine.crank) {
      const { wheels, bar } = side
      const hub = wheels[1].position
      assert.ok(Math.abs(hub.x + 5.472) < 1e-6)
      assert.ok(Math.abs(Math.hypot(bar.position.x, bar.position.y - hub.y) - 0.326) < 1e-5)
      const phase = wheels[1].rotation.z
      assert.ok(Math.abs(bar.position.x - Math.cos(phase) * 0.326) < 1e-6)
    }
    scene.updateMatrixWorld()
    scene.traverseVisible((o) => {
      if (!o.isMesh || seen.has(o.geometry)) return
      seen.add(o.geometry)
      for (const a of Object.values(o.geometry.attributes)) assert.ok(a.array.every(Number.isFinite), o.name)
    })
  }
  const arches = bridge.bank.all.filter((o) => o.id === 'arcade')
  assert.ok(arches.length >= 25)
  assert.ok(Math.abs(arches[1].position.distanceTo(arches[0].position) - span) < 1e-6)
  assert.ok(seen.size > 10)
})
