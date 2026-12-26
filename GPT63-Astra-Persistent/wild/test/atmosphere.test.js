import { test } from 'node:test'
import assert from 'node:assert/strict'
import { T, V } from '../lib/space.js'
import { routes, locationAt, skyStretch } from '../race/course.js'
import { daylightSpec, passage, environmentMixer } from '../lib/daylight.js'

test('Every timing line preserves wetness, incoming swell, atmospheric light and solar bearing', () => {
  for (const route of routes.slice(0, -1)) {
    const next = routes[route.i + 1]
    const start = locationAt(route.end - skyStretch)
    const end = locationAt(route.end)
    const incoming = locationAt(route.end - 1e-6)
    assert.equal(start.change, 0)
    assert.equal(end.change, 0)
    assert.equal(incoming.nextSky, end.sky)
    assert.equal(incoming.deepAfter, end.deep)
    assert.equal(incoming.shallowAfter, end.shallow)
    for (const key of ['wet', 'energy', 'dark', 'ice', 'desert'])
      assert.ok(Math.abs(incoming[key] - end[key]) < 1e-7)
    const from = daylightSpec(route.sky)
    const to = daylightSpec(next.sky)
    let last = from.sun
    for (let i = 0; i <= 120; i++) {
      const frame = passage(from, to, i / 120)
      assert.ok(Math.abs(1 - frame.sun.length()) < 1e-9)
      assert.ok(frame.sun.y > 0)
      assert.ok(frame.sun.distanceTo(last) < 0.028)
      assert.ok(frame.exposure >= 0.98 && frame.density > 0.001)
      last = frame.sun
    }
    assert.ok(to.sun.distanceTo(last) < 1e-7)
    assert.ok(
      passage(from, to, 1).fog.equals(new T.Color(to.fog)) ||
        V(...passage(from, to, 1).fog).distanceTo(V(...new T.Color(to.fog))) < 1e-7,
    )
  }
})
test('The radiance atlas blends in floating point and preserves the active cube face and mip level', () => {
  const canvas = {}
  let target = canvas,
    draws = 0,
    face = 3,
    mip = 1
  const renderer = {
    getRenderTarget: () => target,
    getActiveCubeFace: () => face,
    getActiveMipmapLevel: () => mip,
    setRenderTarget(next, f = 0, m = 0) {
      target = next
      face = f
      mip = m
    },
    render(scene) {
      assert.ok(scene.children[0].material.uniforms.factor.value > 0)
      assert.ok(!target.depthBuffer && target.texture.type === T.HalfFloatType)
      draws++
    },
  }
  const studio = environmentMixer(renderer)
  const start = new T.WebGLRenderTarget(768, 1024)
  const end = new T.WebGLRenderTarget(768, 1024)
  assert.equal(studio.mix(start, end, 0), start.texture)
  assert.equal(studio.mix(start, end, 1), end.texture)
  assert.equal(draws, 0)
  const output = studio.mix(start, end, 0.32)
  assert.equal(studio.mix(start, end, 0.32), output)
  assert.equal(draws, 1)
  assert.equal(studio.mix(start, end, 0.47), output)
  assert.equal(studio.mix(start, end, 0.61), output)
  assert.equal(draws, 3)
  assert.equal(output.mapping, T.CubeUVReflectionMapping)
  assert.equal(target, canvas)
  assert.equal(face, 3)
  assert.equal(mip, 1)
  studio.release()
})
