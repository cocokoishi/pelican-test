import test from 'node:test'
import assert from 'node:assert/strict'
import { T } from '../lib/space.js'
import { track, centre } from '../coast/track.js'
import { sunlightView, receiveSun, landshade } from '../lib/landshade.js'
import { dayKeys, daylightSpec } from '../lib/daylight.js'
import { grove } from '../coast/instances.js'

test('Sun projection is stable to sub-texel accuracy between origin shifts and after tile changes', () => {
  const projector = sunlightView(4096)
  const matrix = new T.Matrix4()
  for (const sky of dayKeys) {
    const dir = daylightSpec(sky).sun
    for (const at of [0, 3214.17, 278231.5, 460789.892]) {
      const from = track(at).locate(-4.44)
      const obstacle = track(at + 58.531).locate(5.85, 3.882)
      const dest = track(at + 4.37).locate(2.71)
      projector.focus(at + 41, dir, from)
      const p = obstacle.clone().sub(from).applyMatrix4(projector.retarget(from, matrix))
      const q = obstacle.clone().sub(dest).applyMatrix4(projector.retarget(dest, matrix))
      assert.ok(p.distanceTo(q) < 1e-8)
      projector.focus(at + 49.5, dir, dest)
      const z = obstacle.clone().sub(dest).applyMatrix4(projector.retarget(dest, matrix))
      for (const val of [(z.x - q.x) * 4096, (z.y - q.y) * 3072])
        assert.ok(Math.abs(val - Math.round(val)) < 1e-6)
      const v = centre(at).sub(from).applyMatrix4(projector.retarget(from, matrix))
      assert.ok(v.x > 0.01 && v.x < 0.99 && v.y > 0.01 && v.y < 0.99 && v.z > 0.01 && v.z < 0.99)
    }
  }
})
test('Receiver keeps existing shader specializations and injects the directional term once', () => {
  const m = new T.MeshStandardMaterial()
  m.onBeforeCompile = (shader) => {
    shader.uniforms.old = { value: 0.7734 }
  }
  assert.equal(receiveSun(m, { custom: { value: 42 } }), true)
  const shader = {
    vertexShader: T.ShaderLib.standard.vertexShader,
    fragmentShader: T.ShaderLib.standard.fragmentShader,
    uniforms: {},
  }
  m.onBeforeCompile(shader)
  assert.equal(shader.uniforms.old.value, 0.7734)
  assert.equal(shader.uniforms.custom.value, 42)
  assert.ok(shader.vertexShader.includes('countryMatrix*vec4'))
  assert.equal(shader.fragmentShader.split('directLight.color*=sceneryLight').length, 2)
  assert.ok(shader.fragmentShader.includes('indirectDiffuse*=.791'))
})
test('Independent depth view includes off-camera silhouettes and restores all target state', () => {
  const screen = {},
    main = new T.Scene()
  let dest = screen,
    draws = 0
  const renderer = {
    capabilities: { maxTextureSize: 4096 },
    shadowMap: { autoUpdate: true, needsUpdate: false },
    getRenderTarget: () => dest,
    setRenderTarget: (f) => (dest = f),
    render(scene, camera) {
      assert.ok(camera.isOrthographicCamera)
      assert.ok(dest.depthTexture.isDepthTexture)
      assert.ok(scene.children.some((m) => m.isInstancedMesh && m.count === 1))
      draws++
    },
  }
  const group = grove(main, 'roadside', {
    post: { material: new T.MeshStandardMaterial(), geometry: [new T.BoxGeometry(1, 5, 1)] },
  })
  group.add('post', track(42).locate(-6), [0, 0, 0], 1)
  const sun = landshade(renderer, main)
  const frame = (d, clock) => sun.update({ d, clock }, track(d), daylightSpec('morning'), [group], [])
  frame(0, 0)
  frame(1, 0.025)
  frame(2, 0.08)
  frame(9, 0.3)
  assert.equal(draws, 2)
  assert.equal(dest, screen)
  assert.equal(renderer.shadowMap.autoUpdate, true)
  assert.ok(sun.uniforms.countryMatrix.value.elements.every(Number.isFinite))
  sun.dispose()
  group.dispose()
})
