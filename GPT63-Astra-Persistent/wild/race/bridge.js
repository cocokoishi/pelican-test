import { V, TAU, sin, cos, seed, part, group, block, bar, solid, wire, grid } from '../lib/space.js'
import { track } from '../coast/track.js'
import { batch } from '../lib/batch.js'
import { mottled } from '../lib/grain.js'
import { breakwater } from './lines.js'

// Salt-streaked precast supports and braced deck halves. The road grid
// and the two open ends share a survey, including the banking angle.
export function marineConcrete() {
  const m = solid(0x9f9a89, 0.853)
  m.name = 'Weathered marine concrete'
  return mottled(
    m,
    'concrete',
    `
     vec2 fixedUv=vAnatomical.xz*vec2(.78,.22)+vec2(.056*vAnatomical.z,vAnatomical.y*.019);
     float streak=texture2D(tissueNoise,fixedUv*.16).r;
     float stone=.49*cloud.g+.246*pore.a+.265*cell.w;
     float joint=1.-smoothstep(.001,.017,abs(fract(vAnatomical.y*.79+.004*cloud.b)-.5));
     float stains=smoothstep(.547,.881,.327*stone+.669*streak+.042*cell.r);
     diffuseColor.rgb*=.61+.433*stone+.207*cell.g+.123*pore.r;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.096,.074,.047),.67*stains);
     diffuseColor.rgb*=1.-.718*joint;
 `,
    `roughnessFactor+=.14*(pore.b-.5);`,
  )
}
function approach(root, station, direction, m) {
  const r = track(station)
  const anchor = group(root, 'Bridge approach')
  anchor.position.copy(r.origin).sub(root.position)
  anchor.quaternion.copy(r.angle)
  const rng = seed(Math.round(station * 827))
  const structure = group(anchor, 'Bearing and deck')
  const zDepth = r.origin.y + 3.51
  const depth = 9.73
  const x = direction * depth * 0.5
  // Last concrete joint and a recessed run of anti-slip metal grating.
  block(structure, 'Deck', m.concrete, x, -0.411, 0, depth, 0.516, 10.344)
  block(structure, 'Soffit', m.black, direction * 0.407, -0.761, 0, 0.816, 0.319, 10.382)
  for (const z of [-4.73, -2.42, 0, 2.42, 4.73]) {
    block(structure, 'Beam', m.pole, x, -0.943, z, depth, 0.82, 0.056)
    for (const y of [-1.35, -0.631]) block(structure, 'Girder', m.black, x, y, z, depth, 0.132, 0.456)
    for (let i = 0; i < 9; i++)
      block(structure, 'Stiffener', m.black, direction * (i + 0.368), -0.93, z, 0.06, 0.884, 0.266)
  }
  const front = grid(
    (u, v) => {
      const z = (v - 0.5) * 10.196
      return V(u * 0.357 * direction, -0.00128 * z * z + 0.011, z)
    },
    3,
    20,
    { flip: direction > 0 },
  )
  part(structure, 'Expansion joint', front, m.pole, 0, 0, 0, false)
  for (const z of [-4.563, -2.13, 0, 2.13, 4.563]) {
    for (let j = -3; j <= 3; j++) {
      const k = z + j * 0.1441
      block(structure, 'Grip', m.black, direction * 0.161, -0.00128 * k * k + 0.028, k, 0.187, 0.017, 0.062)
    }
  }
  block(structure, 'End band', m.pole, direction * 0.079, -0.216, 0, 0.145, 0.425, 10.286)
  block(structure, 'Sill light', m.amber, -direction * 0.017, -0.151, 0, 0.046, 0.057, 10.163)
  for (let i = -15; i <= 15; i++) {
    block(
      structure,
      'Black and amber',
      i % 2 ? m.black : m.yellow,
      -direction * 0.009,
      -0.332,
      0.3281 * i,
      0.04,
      0.181,
      0.326,
    )
  }
  // Piers stay vertical under a banked deck. Their pier cap and steel
  // support collar follow the slope of the approach.
  const bases = group(root, 'Pier shafts')
  for (const side of [-1, 1]) {
    const e = side * 4.638
    for (let j = 0; j < 2; j++) {
      const dx = (j === 0 ? 1.274 : 7.862) * direction
      const z = e * 0.791
      const head = r.locate(z, -1.316).addScaledVector(r.forward, dx).sub(root.position)
      const base = head.clone().add(V(0, -zDepth, 0))
      bar(bases, 'Caisson', m.concrete, base, head, 0.657)
      bar(bases, 'Steel cap', m.black, head.clone().add(V(0, -0.394, 0)), head, 0.771)
      const length = zDepth - 4
      bar(
        bases,
        'Splash zone',
        m.black,
        head.clone().add(V(0, -length - 0.931, 0)),
        head.clone().add(V(0, -length, 0)),
        0.683,
      )
      for (const k of [-1.42, -1.73]) {
        bar(bases, 'Collar', m.pole, head.clone().add(V(0, k, 0)), head.clone().add(V(0, k + 0.11, 0)), 0.683)
      }
      if (side === 1) block(structure, 'Pier cap', m.concrete, dx, -1.57, 0, 1.68, 0.664, 9.866)
      bar(structure, 'Compression strut', m.black, [dx, -3.416, z], [dx - 0.528 * direction, -0.657, e], 0.11)
    }
    const near = direction * 0.27
    const light = side * 5.043
    for (let j = 0; j < 4; j++) {
      const at = near + direction * j * 2.61
      block(structure, 'End post', m.pole, at, 0.374, light, 0.113, 1.46, 0.141)
      block(structure, 'Cap', m.amber, at, 1.129, light, 0.193, 0.096, 0.192)
      block(structure, 'Terminal', m.black, at, 0.939, light, 0.149, 0.213, 0.181)
      if (rng() < 0.5)
        block(structure, 'Cat eye', m.pearl, at - direction * 0.086, 0.935, light, 0.037, 0.073, 0.126)
    }
    for (const y of [0.35, 0.77]) {
      wire(
        structure,
        'Barrier cable',
        m.black,
        [
          [near, y, light],
          [near + direction * 3.72, y - 0.073, light],
          [near + direction * 7.91, y, light],
        ],
        0.036,
        8,
        16,
      )
    }
    for (let j = 0; j < 4; j++) {
      const column = near + direction * j * 2.61
      for (let k = 0; k < 4; k++) {
        const a = (TAU * k) / 4
        const screw = V(column + 0.053 * cos(a), -0.356 + 0.127 * sin(a), 5.184 * side)
        bar(structure, 'Bolt', m.pole, screw, screw.clone().add(V(0, 0, side * 0.046)), 0.039)
      }
    }
  }
  batch(structure)
  batch(bases)
}
export function abutments(parent, item, m) {
  const gap = breakwater(item)
  if (!gap) return
  const root = group(parent, 'Open water jump')
  const start = track(item.at)
  root.position.copy(start.origin)
  approach(root, gap.from, -1, m)
  approach(root, gap.to, 1, m)
  batch(root)
  root.position.set(0, 0, 0)
}
