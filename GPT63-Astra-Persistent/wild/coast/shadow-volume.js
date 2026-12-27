import { T } from '../lib/space.js'

// The local, millimetre-scale map surrounds 072. A forest bin can extend
// hundreds of metres past that map. Only draw instances the sun can see.
// The independent long-range occlusion pass still surveys the whole bank.
const local = new WeakMap()
export function shadowVolume(camera, light) {
  light.updateWorldMatrix(true, false)
  light.target.updateWorldMatrix(true, false)
  light.shadow.updateMatrices(light)
  local.set(camera, light.shadow)
  return light.shadow
}
export const casterView = (camera) => local.get(camera)

// Each placement is a rigid TRS. Use the bounding sphere of the actual
// submitted level. The extra radial margin encloses even maximum wind
// displacement in the custom depth material.
const viewBounds = new T.Sphere()
export function partitionCasters(list, geometry, family, origin, shadow) {
  if (!shadow || family.material.transparent || !family.material.depthWrite) return list.length
  if (!geometry.boundingSphere) geometry.computeBoundingSphere()
  let sway = 0
  if (family.shadowSway) {
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    sway = Math.max(0, geometry.boundingBox.max.y) * family.shadowSway
  }
  const volume = shadow.getFrustum()
  const basis = geometry.boundingSphere
  let head = 0
  for (let i = 0; i < list.length; i++) {
    const item = list[i]
    const e = item.matrix
    viewBounds.center.copy(basis.center).applyMatrix4(e).sub(origin)
    viewBounds.radius = (basis.radius + sway) * e.getMaxScaleOnAxis() + 0.018
    if (!volume.intersectsSphere(viewBounds)) continue
    if (i !== head) {
      list[i] = list[head]
      list[head] = item
    }
    head++
  }
  return head
}

// WebGLShadowMap runs these callbacks immediately before and after
// renderBufferDirect. A shorter instance prefix leaves the color and
// wet-reflection draws intact without uploading a second transform stream.
export function limitCasters(node, bin) {
  node.onBeforeShadow = function (renderer, object, camera, lightCamera) {
    if (lightCamera === bin.localCamera) this.count = bin.casterCount
  }
  node.onAfterShadow = function () {
    this.count = bin.list.length
  }
}
