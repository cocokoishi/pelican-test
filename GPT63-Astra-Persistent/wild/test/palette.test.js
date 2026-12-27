import { test } from 'node:test'
import assert from 'node:assert/strict'
import { T } from '../lib/space.js'
import { entrants } from '../race/entrants.js'
import { roadPose } from '../coast/track.js'
import { race } from '../race/run.js'
import { archive } from '../race/archive.js'
import { chase } from '../film/chase.js'

test('Each rider uses three independent palettes with unchanged skin weights and one upload per pose', () => {
  const root = new T.Scene(),
    team = entrants(root),
    game = race(archive()),
    s = game.state,
    rig = chase()
  const all = new Set(),
    checked = new Set()
  let meshes = 0,
    specialized = 0,
    vertices = 0,
    depths = 0
  for (const part of [team.hero.animal, ...team.rest]) {
    const palettes = new Set()
    part.root.traverse((node) => {
      if (!node.isSkinnedMesh) return
      const skeleton = node.skeleton,
        n = skeleton.bones.length
      const g = node.geometry
      palettes.add(skeleton)
      if (!checked.has(g)) {
        const w = g.attributes.skinWeight,
          j = g.attributes.skinIndex
        for (let k = 0; k < w.count; k++) {
          assert.ok(j.getX(k) === 0 && j.getY(k) === 1 && w.getW(k) === 0)
          if (n === 2) assert.equal(w.getZ(k), 0)
          else assert.equal(j.getZ(k), 2)
        }
        checked.add(g)
      }
      assert.equal(g.userData.plumageJoints, n)
      vertices += g.attributes.position.count
      const stamp = 'joint-rows-' + n
      meshes++
      if (node.material.customProgramCacheKey().includes(stamp)) specialized++
      if (node.castShadow) {
        assert.ok(node.customDepthMaterial.customProgramCacheKey().includes(stamp))
        depths++
      }
    })
    assert.equal(palettes.size, 3)
    for (const p of palettes) {
      assert.equal(all.has(p), false)
      all.add(p)
      p.computeBoneTexture()
      assert.equal(p.boneTexture.image.width, 4)
    }
  }
  assert.equal(all.size, 12)
  assert.ok(depths > 0)
  assert.equal(specialized, meshes)
  const matrix = new T.Matrix4(),
    check = new Float32Array(16)
  let uploads = 0
  for (let i = 0; i < 12; i++) {
    game.update(1 / 60, { boost: true, right: i % 2 === 0 })
    const pose = roadPose(s.d, s.lane)
    const shot = rig.pose(s, pose, 1920, 1080)
    team.pose(s, pose, shot.camera, { dark: 0.1 })
    root.updateMatrixWorld(true)
    for (const p of all) {
      const b = p.boneTexture
      const before = b.version
      p.update()
      if (b.version !== before) uploads++
      const current = b.version
      p.update()
      assert.equal(b.version, current)
      for (let k = 0; k < p.bones.length; k++) {
        matrix.multiplyMatrices(p.bones[k].matrixWorld, p.boneInverses[k]).toArray(check)
        assert.deepEqual(b.image.data.subarray(k * 16, k * 16 + 16), check)
      }
    }
  }
  console.log({ meshes, specialized, vertices, depths, palettes: all.size, uploads })
  assert.ok(uploads > 100 && uploads <= 144)
})
