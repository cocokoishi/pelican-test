import { strict as assert } from 'node:assert'
import { assetTable } from './assets.mjs'
import { warmScan } from '../lib/scan.js'
import { T, V } from '../lib/space.js'
import { installAssets } from '../lib/stock.js'
import { terrainHeight, coastline } from '../coast/terrain.js'
import { cliffs } from '../coast/geology.js'
import { flora } from '../coast/botany.js'
import { roadPose } from '../coast/track.js'
import { firstPromontory, lighthouse } from '../coast/beacon.js'

const files = assetTable('wild/assets', (path) => path.endsWith('.bin'))
installAssets(files)
await Promise.all(Object.keys(files).map(warmScan))
installAssets(null)
const scene = new T.Scene()
const shelf = coastline(scene)
const stone = cliffs(scene)
const plants = flora(scene)
const islands = [firstPromontory()]
const tower = lighthouse(scene, islands[0])
const camera = new T.PerspectiveCamera(30.7, 1254 / 765, 0.051, 2400)
function stats(root) {
  let tris = 0,
    calls = 0
  const groups = []
  root.traverseVisible((node) => {
    if (!node.isMesh) return
    const count = node.isInstancedMesh ? node.count : 1
    const value = (count * (node.geometry.index?.count ?? node.geometry.attributes.position.count)) / 3
    tris += value
    calls++
    if (node.isInstancedMesh) groups.push([node.name, count, Math.round(value)])
  })
  return { calls, k: Math.round(tris / 1e3), top: groups.sort((a, b) => b[2] - a[2]).slice(0, 4) }
}
function run(distance, eye = [0.743, 1.316, 3.843], look = [-0.184, 0.873, 0]) {
  const pose = roadPose(distance)
  camera.position.fromArray(eye)
  camera.lookAt(...look)
  camera.updateMatrixWorld()
  const t = performance.now()
  shelf.place(distance, pose)
  const rockTime = performance.now()
  stone.place(distance, pose, {}, camera, 1080, islands)
  const grassTime = performance.now()
  plants.place(distance, pose, {}, camera, 1080, 2.26)
  tower.update(2.26, camera, pose, 0)
  const end = performance.now()
  const timing = [rockTime - t, grassTime - rockTime, end - grassTime].map((t) => t.toFixed(1))
  const rock = stats(stone.bank.root)
  const wild = stats(plants.bank.root)
  console.log(distance, timing.join('/'), JSON.stringify({ rock, wild }))
  scene.traverseVisible((node) => {
    if (!node.isMesh) return
    if (!node.geometry.boundingSphere) node.geometry.computeBoundingSphere()
    assert.ok(Number.isFinite(node.geometry.boundingSphere.radius), node.name)
    if (node.isInstancedMesh) {
      const f = new T.Matrix4()
      for (let i = 0; i < node.count; i++) {
        node.getMatrixAt(i, f)
        assert.ok(f.elements.every(Number.isFinite), node.name)
        assert.ok(f.determinant() > 0, node.name)
      }
    }
  })
}
assert.ok(Number.isFinite(terrainHeight(0, 1.2, -1, 7)))
run(0)
run(0.1)
run(14, [-4.32, 1.39, 0.02], [0.79, 1.1, 0])
run(17)
run(53, [-2.41, 5.16, 2.65], [1.15, 0.71, -0.51])
console.log(
  JSON.stringify({
    tower: stats(tower.root),
    ground: stats(shelf.root),
    origin: [...V().copy(islands[0].origin)],
  }),
)
