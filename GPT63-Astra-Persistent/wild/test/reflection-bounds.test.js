import { test } from 'node:test'
import assert from 'node:assert/strict'
import { T, V } from '../lib/space.js'
import { roadMirror } from '../coast/reflection.js'
import { pavingRing } from '../coast/asphalt.js'
import { roadPose } from '../coast/track.js'
import { race } from '../race/run.js'
import { LEG } from '../race/course.js'
import { archive } from '../race/archive.js'
import { chase } from '../film/chase.js'
test('Moving mirror band covers every visible road sample, roughest wet mip and maximum distortion', () => {
  let bound = null,
    ratio = 0,
    tested = 0,
    shots = 0
  const gl = {
    shadowMap: {},
    domElement: { width: 1920, height: 1080 },
    render() {},
    getRenderTarget() {
      return null
    },
    setRenderTarget(t) {
      if (t) bound = t
    },
  }
  const scene = new T.Scene()
  const road = pavingRing(scene, new T.MeshBasicMaterial(), 9)
  const mirror = roadMirror(gl, scene),
    rig = chase()
  const mat = new T.Matrix4(),
    p = V(),
    v = V(),
    origin = V(),
    q = new T.Vector4()
  const s = race(archive()).state
  for (const d of [
    0,
    89,
    3 * LEG + 1287,
    7 * LEG + 731,
    10 * LEG + 3,
    14 * LEG + 442,
    20 * LEG + 1712,
    24 * LEG - 113,
  ]) {
    s.clock = s.since = d / 34
    s.d = d
    s.lane = 3.462 * Math.sin(d)
    s.lift = d === 89 ? 4.6 : 0
    const roadFrame = roadPose(d, s.lane)
    road.place(d, roadFrame.origin)
    for (let i = 0; i < 7; i++) {
      rig.preset(i % 5)
      if (i === 5) rig.back(true)
      if (i === 6) rig.drag(141, -59)
      const camera = rig.pose(s, roadFrame, 1920, 1080).camera
      mat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      const k = (100 - 5 * (i % 6)) / 100
      mirror.capture(camera, roadFrame.up, true, 1920 * k, 1080 * k, road)
      if (!mirror.uniforms.hasFilm.value) continue
      const { scissor, viewport } = bound
      const low = scissor.y,
        high = low + scissor.w,
        h = viewport.w
      assert.ok(low >= 0 && high <= h && high > low)
      assert.equal(scissor.z, viewport.z)
      if (low > 0 || high < h) assert.ok(bound.scissorTest)
      ratio += scissor.w / h
      shots++
      for (const tile of road.pieces.values()) {
        const g = tile.geometry
        origin.addVectors(tile.position, road.root.position)
        const indices = new Set(g.index.array)
        for (const j of indices) {
          p.fromBufferAttribute(g.attributes.position, j).add(origin)
          q.set(p.x, p.y, p.z, 1).applyMatrix4(mat)
          if (q.w < 0 || Math.abs(q.x) > q.w || Math.abs(q.y) > q.w || Math.abs(q.z) > q.w) continue
          q.set(p.x, p.y, p.z, 1).applyMatrix4(mirror.uniforms.wetCamera.value)
          if (q.w <= 0 || Math.abs(q.x) > q.w || Math.abs(q.y) > q.w) continue
          const y = 0.5 * (1 + q.y / q.w) * h
          const pad = h * 0.067 + 34
          assert.ok(low <= Math.max(0, y - pad) && high >= Math.min(h, y + pad))
          tested++
        }
      }
      v.copy(camera.position)
      mirror.capture(camera, roadFrame.up, true, 1920, 1080)
      assert.deepEqual(bound.scissor, bound.viewport)
      assert.ok(camera.position.equals(v))
    }
  }
  console.log({ shots, tested, mirrorAreaSaved: (100 * (1 - ratio / shots)).toFixed(2) + '%' })
  assert.ok(shots >= 48 && tested > 40000 && ratio / shots < 0.91)
  mirror.dispose()
})
