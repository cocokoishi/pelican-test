import test from 'node:test'
import assert from 'node:assert/strict'
import { T, V } from '../lib/space.js'
import {
  arcPoint,
  observatoryPose,
  observatories,
  dome,
  pedestal,
  refractor,
  mouth,
  tubeRadius,
  zenithLimit,
  vaultRadius,
} from '../venues/observatory.js'
import { highSite } from '../venues/highcountry.js'
import { LEG } from '../race/course.js'
import { frontage } from '../venues/survey.js'
import { roadPose } from '../coast/track.js'

test('The split dome encloses a real slot, with an unobstructed transparent aperture and articulated yoke', () => {
  const { shell } = dome()
  const { barrel, objective, relays } = refractor()
  assert.ok(mouth > tubeRadius + 0.451)
  const position = shell.attributes.position
  for (let k = 0; k < position.count; k++) {
    const x = position.getX(k),
      y = position.getY(k),
      z = position.getZ(k)
    const angle = Math.atan2(y, z)
    if (Math.abs(x) < mouth - 0.006 && angle > 0.121) assert.ok(angle > zenithLimit - 0.004)
  }
  for (let i = 0; i <= 50; i++)
    assert.ok(Math.abs(arcPoint(mouth, (Math.PI * i) / 50).length() - vaultRadius) < 1e-6)
  for (const g of [shell, barrel, relays, objective, ...Object.values(pedestal())]) {
    assert.ok(g.index?.array.every((i) => i < g.attributes.position.count))
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite))
  }
  assert.ok(objective.boundingBox.min.z > vaultRadius)
  assert.ok(Math.max(Math.abs(relays.boundingBox.min.x), relays.boundingBox.max.x) < mouth - 0.141)
})
test('Changing azimuth and elevation keep the instrument inside its slit all night', () => {
  let samples = 0
  for (let i = (17 * LEG) / frontage; i < (21 * LEG) / frontage; i++) {
    const site = highSite(i)
    if (site?.kind !== 'scope') continue
    for (let k = 0; k <= 120; k++) {
      const { pitch, roof, lens, axis, spring } = observatoryPose(site, k * 134.683)
      const inverse = roof.clone().invert()
      for (let j = 0; j < 8; j++) {
        const t = (j * Math.PI) / 4
        const v = V(tubeRadius * Math.sin(t), tubeRadius * Math.cos(t), vaultRadius)
          .multiplyScalar(site.scale)
          .applyQuaternion(axis)
          .add(lens)
        v.sub(spring).applyQuaternion(inverse).divideScalar(site.scale)
        assert.ok(Math.abs(v.x) < mouth - 0.411)
        const a = Math.atan2(v.y, v.z)
        assert.ok(a > 0.168 && a < zenithLimit - 0.1)
        assert.ok(Math.abs(a - pitch) < 0.201)
      }
      samples++
    }
  }
  console.log(samples, 'instrument poses')
  assert.ok(samples > 1300)
})
test('A telescope can be approached from the first mountain bend, then vanishes outside the district', () => {
  const sky = observatories(new T.Scene())
  const camera = new T.PerspectiveCamera(66, 1.777, 0.1, 1440)
  const d = 17 * LEG + 53
  const pose = roadPose(d)
  camera.lookAt(pose.forward.clone().multiplyScalar(71))
  camera.updateMatrixWorld(true)
  sky.update({ d, clock: 10 }, pose, camera, 1080)
  const visible = sky.bank.root.children.filter((n) => n.visible).map((n) => n.name)
  assert.ok(visible.some((k) => k.startsWith('telescope')))
  sky.update({ d: 1, clock: 0 }, roadPose(1), camera, 1080)
  assert.ok(!sky.bank.root.visible)
})
