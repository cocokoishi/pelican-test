import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { group, mesh, egg, rod, box, tube } from './shape.js'
const leather = 0x9c4122,
  trim = 0x562921,
  honey = 0xe88736,
  brass = 0xffbc44
function rounded(p, c, x, y, z, w, h, d, r) {
  return mesh(p, new RoundedBoxGeometry(w, h, d, 3, r), c, x, y, z)
}
export function postbag(parent) {
  const rack = group(parent)
  for (const s of [-1, 1]) {
    tube(
      rack,
      0x203848,
      [
        [-1.37, 0.81, 0.146 * s],
        [-1.673, 1.584, 0.169 * s],
        [-1.656, 1.652, 0.167 * s],
        [-0.757, 1.652, 0.149 * s],
        [-0.61, 1.754, 0.084 * s],
      ],
      0.023,
    )
    rod(rack, 0x203848, [-1.37, 0.81, 0.146 * s], [-1.13, 1.655, 0.15 * s], 0.021)
  }
  rounded(rack, 0x234253, -1.414, 1.664, 0, 0.873, 0.064, 0.479, 0.031)
  egg(rack, 0xec3023, -1.869, 1.636, 0, 0.055, 0.061, 0.08)
  const bag = group(rack, -1.403, 1.695, 0)
  rounded(bag, trim, 0, 0.19, 0, 0.747, 0.387, 0.497, 0.075)
  rounded(bag, leather, 0, 0.207, 0, 0.735, 0.357, 0.512, 0.061)
  rounded(bag, honey, 0, 0.327, 0, 0.761, 0.183, 0.544, 0.056)
  for (const s of [-1, 1]) {
    rounded(bag, trim, s * 0.242, 0.219, 0, 0.081, 0.412, 0.558, 0.021)
    for (const d of [-1, 1]) {
      box(bag, brass, s * 0.242, 0.193, d * 0.282, 0.088, 0.072, 0.019)
      egg(bag, brass, s * 0.242, 0.085, d * 0.279, 0.014, 0.014, 0.009)
      const z = d * 0.278
      box(bag, 0xfff2ce, 0, 0.31, z, 0.226, 0.138, 0.014)
      rod(bag, 0xaf4128, [-0.11, 0.376, z + d * 0.009], [0, 0.293, z + d * 0.009], 0.009)
      rod(bag, 0xaf4128, [0.11, 0.376, z + d * 0.009], [0, 0.293, z + d * 0.009], 0.009)
    }
  }
  tube(
    bag,
    trim,
    [
      [-0.126, 0.409, 0],
      [-0.097, 0.469, 0],
      [0.097, 0.469, 0],
      [0.126, 0.409, 0],
    ],
    0.021,
  )
  return (t) => {
    bag.rotation.z = 0.012 * Math.sin(t * 12)
    bag.position.y = 1.695 + 0.009 * (1 + Math.sin(t * 12))
  }
}
