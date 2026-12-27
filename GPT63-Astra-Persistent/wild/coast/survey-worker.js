import { stripGeometry, sectionLength } from './asphalt.js'
import { bedrock } from './terrain.js'
import { centre } from './track.js'

// Use the exact same survey functions as the synchronous path. Transfer
// ownership of each typed array instead of serializing the Three scene.
self.onmessage = ({ data }) => {
  const { ticket, tile, side } = data
  const start = tile * sectionLength
  const anchor = centre(start)
  const g = side === 0 ? stripGeometry(start, anchor) : bedrock(start, side, anchor)
  g.computeBoundingSphere()
  const bounds = [...g.boundingSphere.center, g.boundingSphere.radius]
  const index = g.index.array
  const attributes = []
  const transfer = [index.buffer]
  for (const [name, a] of Object.entries(g.attributes)) {
    attributes.push([name, a.array, a.itemSize, a.normalized])
    transfer.push(a.array.buffer)
  }
  self.postMessage({ ticket, tile, side, index, attributes, bounds }, transfer)
}
