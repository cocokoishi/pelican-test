import test from 'node:test'
import assert from 'node:assert/strict'
import { T, V } from '../lib/space.js'
import { LEG, total } from '../race/course.js'
import { along, coveAt } from '../race/lines.js'
import { track, roadPose } from '../coast/track.js'
import { lanterns, bunting, step, festivalSite, flutter, paper, stringPoint } from '../venues/lanterns.js'
import { nightLights, lampCapacity } from '../lib/lantern-light.js'

test('Lantern strings clear the launch zones and their cords meet the same catenary', () => {
  let lamps = 0,
    over = 0,
    hasLight = 0,
    strings = 0,
    closest = Infinity
  for (let i = 0; i < total / step; i++) {
    const item = festivalSite(i)
    if (!item) continue
    const pose = track(item.at)
    lamps += item.items.length
    if (item.route.kind === 'lantern') hasLight += item.items.length
    assert.ok(!coveAt(item.at))
    const sideLines = bunting(i)
    if (sideLines) {
      const end = festivalSite(i + 1)
      assert.equal(item.route.kind, 'lantern')
      assert.equal(end.route.kind, 'lantern')
      for (const line of sideLines) {
        strings++
        const { from, turn, to, scale, side, items } = line
        const edge = V(step, 0, 0).multiply(scale).applyQuaternion(turn).add(from)
        assert.ok(edge.distanceTo(to) < 1e-6)
        lamps += items.length
        hasLight += items.length
        for (const [j, light] of items.entries()) {
          const u = (j + 1) / (items.length + 1)
          const support = track(item.at + step * u)
          const v = light.mount.clone().sub(support.origin)
          const distance = v.dot(support.right) * side
          closest = Math.min(closest, distance)
          assert.ok(distance > 5.86, 'edge ' + distance)
          assert.ok(v.dot(support.up) - 1.15 * light.size > 2.29)
          const projected = from
            .clone()
            .lerp(to, u)
            .addScaledVector(V(0, 1, 0).applyQuaternion(turn), -0.453 * Math.sin(Math.PI * u))
          assert.ok(projected.distanceTo(light.mount) < 0.0001)
        }
      }
    }
    if (item.overhead) {
      over++
      assert.ok(!along(item.at - 231, item.at + 55).some((x) => x.type === 'ramp'))
      assert.ok(!along(item.at - 56, item.at + 56).some((x) => x.type === 'line'))
      const inv = pose.angle.clone().invert()
      for (let j = 0; j < 11; j++) {
        const lamp = item.items[j + 4]
        const anchor = lamp.mount.clone().sub(pose.origin).applyQuaternion(inv)
        assert.ok(anchor.distanceTo(stringPoint((j + 1) / 12)) < 1e-6)
        assert.ok(anchor.y - 1.15 * lamp.size > 5.31)
      }
    }
    for (const lamp of item.items.slice(0, 4)) {
      const offset = lamp.mount.clone().sub(item.root).dot(pose.right)
      assert.ok(Math.abs(offset) > 5.52)
      const [x, , z] = flutter(lamp, 9887.271)
      assert.ok(Math.abs(x) < 0.11 && Math.abs(z) < 0.2)
    }
  }
  console.log(
    lamps,
    'lamps',
    over,
    'catenaries',
    hasLight,
    'harbour lights',
    strings,
    'side cables, narrowest margin',
    closest,
  )
  assert.ok(lamps > 12000 && hasLight > 10000 && over > 100 && strings > 700)
})
test('Painted lantern lobes keep the upper and lower collars aligned at every projected size', () => {
  for (let i = 0; i < 3; i++) {
    const g = paper(i)
    assert.ok(g.attributes.position.array.every(Number.isFinite))
    assert.ok(g.attributes.normal.array.every(Number.isFinite))
    const box = g.boundingBox
    assert.ok(box.min.y < -0.81 && box.max.y > -0.17)
    assert.ok(box.max.z > 0.261)
  }
})
test('A moving light set follows the race origin, retains nearby sources and never leaks an old rack', () => {
  const rig = nightLights()
  const pose = roadPose(22 * LEG + 0.7)
  rig.begin(pose)
  const anchor = pose.origin.clone()
  for (let j = 0; j < 25; j++) rig.emit(anchor.clone().add(V(j * 2, 2, -1)), 0xff5e16, 21, 13)
  rig.finish()
  assert.equal(rig.uniforms.litSpans.value, lampCapacity)
  assert.ok(rig.uniforms.lampFalloff.value.every((v) => v.x < 24 && v.z === -1 && v.w > 0))
  const show = lanterns(new T.Scene(), rig)
  const lens = new T.PerspectiveCamera(67, 1.66, 0.13, 971)
  lens.lookAt(pose.forward)
  lens.updateMatrixWorld()
  let visible = 0
  for (let k = 0; k < 48; k++) {
    const d = 22 * LEG + 4.167 * k
    const station = roadPose(d)
    rig.begin(station)
    show.update({ clock: 9.441 + k * 0.17, d }, station, lens, 1080, { strength: 0.571 })
    rig.finish()
    if (rig.uniforms.litSpans.value) visible++
    assert.ok(rig.uniforms.litSpans.value <= lampCapacity)
  }
  assert.ok(show.bank.root.visible && visible > 20)
  rig.begin(pose)
  show.update({ clock: 0, d: 0 }, roadPose(0), lens, 1080)
  rig.finish()
  assert.equal(rig.uniforms.litSpans.value, 0)
  assert.ok(!show.bank.root.visible)
})
