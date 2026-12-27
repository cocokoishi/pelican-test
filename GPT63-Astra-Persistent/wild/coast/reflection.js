import { clipReflection } from './reflection-bounds.js'
import { renderWindow } from '../film/resample.js'
import { T, V } from '../lib/space.js'

export const wetLayer = 1
export function reflected(object, on = true) {
  object.traverse((o) => {
    if (on) o.layers.enable(wetLayer)
    else o.layers.disable(wetLayer)
  })
  return object
}

// Project a second, physical camera across the instantaneous contact plane.
// The water film on the road samples this texture using the reflection's
// own perspective coordinates. Its variable blur is controlled per pixel.
export function roadMirror(gl, scene) {
  const camera = new T.PerspectiveCamera()
  camera.layers.set(wetLayer)
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    colorSpace: T.LinearSRGBColorSpace,
    minFilter: T.LinearMipmapLinearFilter,
    magFilter: T.LinearFilter,
    depthBuffer: true,
    generateMipmaps: true,
  })
  const matrix = new T.Matrix4()
  const uniforms = {
    wetCamera: { value: matrix },
    wetWindow: { value: new T.Vector4(1, 1, 1, 1) },
    reflector: { value: target.texture },
    hasFilm: { value: 0 },
  }
  const forward = V(),
    up = V(),
    position = V()
  function capture(
    source,
    normal,
    enabled = true,
    pixelWidth = gl.domElement.width,
    pixelHeight = gl.domElement.height,
    surface,
  ) {
    if (!enabled || source.position.dot(normal) < 0.041) {
      uniforms.hasFilm.value = 0
      gl.shadowMap.autoUpdate = true
      return
    }
    uniforms.hasFilm.value = 1
    const canvas = gl.domElement
    const w = Math.ceil(canvas.width * 0.728),
      h = Math.ceil(canvas.height * 0.728)
    renderWindow(
      target,
      w,
      h,
      Math.ceil(pixelWidth * 0.728),
      Math.ceil(pixelHeight * 0.728),
      uniforms.wetWindow.value,
    )
    source.getWorldDirection(forward)
    up.set(0, 1, 0).applyQuaternion(source.quaternion).reflect(normal)
    position.copy(source.position).reflect(normal)
    camera.position.copy(position)
    camera.up.copy(up)
    camera.lookAt(forward.reflect(normal).add(position))
    camera.far = source.far
    camera.near = source.near
    camera.projectionMatrix.copy(source.projectionMatrix)
    camera.projectionMatrixInverse.copy(source.projectionMatrixInverse)
    camera.updateMatrixWorld(true)
    matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    clipReflection(target, source, matrix, surface)
    const saved = gl.getRenderTarget()
    // Generate the sun's map exactly once. Ground and sky are receivers.
    // The objects in the physical reflection are also the local casters.
    gl.shadowMap.autoUpdate = true
    gl.setRenderTarget(target)
    gl.render(scene, camera)
    gl.setRenderTarget(saved)
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = false
  }
  return {
    capture,
    uniforms,
    dispose() {
      target.dispose()
    },
  }
}
