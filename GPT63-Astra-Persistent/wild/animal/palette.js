import { T } from '../lib/space.js'
import { shadeHook } from '../lib/pbr.js'

// A second camera should not upload identical bone data. Bind inverses are
// constant on the race rig. Include world transforms in the comparison so
// a new floating origin, camera rehearsal or intermediate pose still works.
function retainPose(skeleton) {
  const saved = skeleton.bones.map(() => new T.Matrix4())
  const original = skeleton.update
  let first = true
  skeleton.update = function () {
    let changed = first
    for (let i = 0; i < saved.length; i++) {
      const current = this.bones[i].matrixWorld
      if (!current.equals(saved[i])) {
        saved[i].copy(current)
        changed = true
      }
    }
    if (!changed) return
    first = false
    original.call(this)
  }
}

// bindPlumage gives every vertex of a region the same ordered two or
// three joints and explicitly zeroes all remaining weights. Three packs
// these tiny palettes into a 4 x 4 float texture, one matrix per row.
// Retain its standard position and normal math, eliminating the unused
// fetches and dynamic index arithmetic. Other skin layouts are untouched.
function joint(row) {
  return (
    'mat4(' +
    [0, 1, 2, 3].map((x) => 'texelFetch(boneTexture,ivec2(' + x + ',' + row + '),0)').join(',') +
    ')'
  )
}
export function fixedJoints(material, n) {
  if (n !== 2 && n !== 3) return material
  const vertex = `
    #ifdef USE_SKINNING
      mat4 boneMatX = ${joint(0)};
      mat4 boneMatY = ${joint(1)};
      mat4 boneMatZ = ${n === 3 ? joint(2) : 'mat4(0.)'};
      mat4 boneMatW = mat4(0.);
    #endif
  `
  return shadeHook(material, 'joint-rows-' + n, (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <skinbase_vertex>', vertex)
  })
}

export function preparePlumage(roots) {
  const rig = new Set(),
    layout = new Map(),
    depths = new Map(),
    copies = new Map()
  for (const root of roots)
    root.traverse((node) => {
      if (!node.isSkinnedMesh) return
      const skeleton = node.skeleton
      if (!rig.has(skeleton)) {
        retainPose(skeleton)
        rig.add(skeleton)
      }
      const count = skeleton.bones.length
      if (node.geometry.userData.plumageJoints !== count) return
      let material = node.material
      // Some colours appear on both the two-joint legs and three-joint
      // breast. Keep their maps and hooks but specialize the program once.
      if (layout.has(material) && layout.get(material) !== count) {
        if (!copies.has(material)) {
          const m = material.clone()
          m.onBeforeCompile = material.onBeforeCompile
          m.customProgramCacheKey = material.customProgramCacheKey
          copies.set(material, m)
        }
        material = node.material = copies.get(material)
      }
      layout.set(material, count)
      if (!node.castShadow || node.customDepthMaterial || !count) return
      const key = material.id + '/' + count
      if (!depths.has(key))
        depths.set(key, fixedJoints(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), count))
      node.customDepthMaterial = depths.get(key)
    })
  for (const [m, n] of layout) if (n) fixedJoints(m, n)
}
