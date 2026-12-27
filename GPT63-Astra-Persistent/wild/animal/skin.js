import { T } from '../lib/space.js'

// Skin the down and the underlying anatomy with the same continuous field.
// Bone matrices are local to the animal, independent of pitch on the road.
export function bindPlumage(root, bones, lowerLimit, load) {
  for (const src of root.children.slice()) {
    if (!src.isMesh) continue
    const g = src.geometry,
      pos = g.attributes.position
    g.computeBoundingBox()
    if (g.boundingBox.max.y < lowerLimit) continue
    const weight = new Float32Array(pos.count * 4)
    const joint = new Uint8Array(pos.count * 4)
    for (let i = 0; i < pos.count; i++) {
      const ptr = i * 4
      joint[ptr + 1] = 1
      if (bones.bones.length > 2) joint[ptr + 2] = 2
      load(pos.getY(i), pos.getX(i), weight, ptr)
    }
    g.userData.plumageJoints = bones.bones.length
    g.setAttribute('skinIndex', new T.BufferAttribute(joint, 4))
    g.setAttribute('skinWeight', new T.BufferAttribute(weight, 4))
    const dst = new T.SkinnedMesh(g, src.material)
    dst.name = src.name
    dst.castShadow = src.castShadow
    dst.receiveShadow = src.receiveShadow
    g.computeBoundingSphere()
    dst.boundingSphere = g.boundingSphere.clone()
    dst.boundingSphere.radius += 0.137
    dst.bind(bones, new T.Matrix4())
    root.remove(src)
    root.add(dst)
  }
}
