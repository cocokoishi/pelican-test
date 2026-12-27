import { test } from 'node:test'
import assert from 'node:assert/strict'
import { T, V } from '../lib/space.js'
import { lens } from '../lib/lens.js'
import { roadMirror } from '../coast/reflection.js'
import { renderWindow } from '../film/resample.js'
import { rasterSize } from '../film/resolution.js'

test('Active viewport moves through the allocation without repeatedly recreating the color or depth targets', () => {
  const target = new T.WebGLRenderTarget(128, 72)
  let discarded = 0
  target.addEventListener('dispose', () => discarded++)
  const region = new T.Vector4()
  for (let p = 50; p <= 100; p += 5) {
    const { width, height } = rasterSize(128, 72, p)
    renderWindow(target, 128, 72, width, height, region)
    assert.deepEqual(target.viewport.toArray(), [0, 0, width, height])
    assert.deepEqual(target.scissor.toArray(), [0, 0, width, height])
    assert.equal(target.scissorTest, p < 100)
    assert.deepEqual(region.toArray(), [width / 128, height / 72, 1 / 128, 1 / 72])
  }
  assert.equal(discarded, 0)
  renderWindow(target, 256, 144, 128, 72, region)
  assert.equal(discarded, 1)
  target.dispose()
})
test('Only scene and post buffers scale, MSAA, camera and optical kernels retain their native settings', () => {
  const screen = { width: 2047, height: 1261 }
  const frames = []
  let bound = null
  const fake = {
    domElement: screen,
    capabilities: { maxSamples: 8 },
    shadowMap: {},
    info: { reset() {} },
    render(scene, camera) {
      frames.push({ screen: !bound, instance: bound, rect: bound?.viewport.clone().toArray(), camera })
    },
    setRenderTarget(dst) {
      bound = dst
    },
    getRenderTarget() {
      return bound
    },
  }
  const stage = new T.Scene(),
    camera = new T.PerspectiveCamera(31.45, 16 / 9, 0.123, 2691)
  camera.position.set(0, 2.13, 3)
  camera.setViewOffset(1600, 900, -25, 21, 1600, 900)
  camera.updateMatrixWorld(true)
  const projection = camera.projectionMatrix.clone()
  const film = lens(fake)
  const mirror = roadMirror(fake, stage)
  const buffers = new Set()
  let discarded = 0
  for (const p of [100, 90, 85, 90, 65, 55, 50, 65, 100]) {
    frames.length = 0
    const { width, height } = rasterSize(screen.width, screen.height, p)
    mirror.capture(camera, V(0, 1, 0), true, width, height)
    film.expose(stage, camera, {
      pixelWidth: width,
      pixelHeight: height,
      pressure: 0.78,
      aperture: 0.0021,
      focus: 4.91,
    })
    for (const { instance: t } of frames)
      if (t && !buffers.has(t)) {
        buffers.add(t)
        t.addEventListener('dispose', () => discarded++)
      }
    assert.deepEqual(camera.projectionMatrix.elements, projection.elements)
    assert.deepEqual(frames[0].rect, [0, 0, Math.ceil(width * 0.728), Math.ceil(height * 0.728)])
    assert.equal(frames[1].instance.samples, 4)
    assert.equal(frames[1].instance.width, 2047)
    assert.equal(frames[1].instance.height, 1261)
    assert.deepEqual(frames[1].rect, [0, 0, width, height])
    for (let i = 2; i <= 4; i++)
      assert.deepEqual(frames[i].rect, [0, 0, Math.ceil(width / 4), Math.ceil(height / 4)])
    assert.ok(frames.at(-1).screen)
    assert.ok(frames.at(-1).camera !== camera)
    if (p !== 100) assert.deepEqual(frames[5].rect, [0, 0, width, height])
    assert.equal(frames.length, p === 100 ? 6 : 7)
    assert.deepEqual(film.uniforms.resolution.value.toArray(), [2047, 1261])
    assert.deepEqual(film.uniforms.dims.value.toArray(), [1 / 2047, 1 / 1261])
    assert.equal(film.uniforms.focus.value, 4.91)
    assert.equal(film.uniforms.aperture.value, 0.0021)
    assert.equal(discarded, 0)
  }
  assert.equal(buffers.size, 5)
  film.dispose()
  mirror.dispose()
  assert.equal(discarded, 5)
})
