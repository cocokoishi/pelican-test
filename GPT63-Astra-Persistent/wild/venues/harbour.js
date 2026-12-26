import { T, V, C, PI, sin, cos, seed, signed } from '../lib/space.js'
import { grove } from '../coast/instances.js'
import { swellAt } from '../coast/ocean.js'
import { cell, transform, shoreline } from './survey.js'
import { houseFamily } from './houses.js'
import { wharfFamily, bay, run } from './pier.js'
import { kit, surface } from './kit.js'

// The top row is stepped back into the hill. Stair landings in the
// breaks line up with the next street, including the quay parapet.
function stairs() {
  const stone = kit('Harbour steps')
  for (let j = 0; j < 18; j++) {
    const h = (j + 1) * 0.181
    stone.box(j % 2 ? 0x8d8175 : 0x938a76, 0, h * 0.5, -j * 0.408, 2.016, h, 0.424)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const f = i * 4.21
      const a = [side * 0.908, 0.148 + f * 0.181, -f * 0.408]
      stone.post(0x383b32, a, [a[0], a[1] + 1.015, a[2]], 0.034)
    }
    stone.post(0x48483c, [side * 0.908, 1.154, 0], [side * 0.908, 4.238, -6.912], 0.043)
  }
  return stone.build()
}
function lineRig() {
  const chain = kit('Flags above the steps')
  const at = (t) => V(-3.68 + 7.36 * t, 4.16 - 0.71 * sin(PI * t), 0)
  chain.wire(
    0x393b34,
    Array.from({ length: 11 }, (_, j) => at(j / 10)),
    0.014,
    26,
  )
  for (const x of [-3.676, 3.676]) chain.post(0x71766d, [x, 0, 0], [x, 4.28, 0], 0.048, 0.035)
  const colors = [0xc64432, 0x3b94a7, 0xead9ad, 0xe69933, 0x255572]
  for (let j = 0; j < 13; j++) {
    const a = at((j + 0.31) / 13)
    const b = at((j + 0.943) / 13)
    const end = a
      .clone()
      .lerp(b, 0.5)
      .add(V(0.081, -0.499, 0.214))
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...end], 3))
    g.setIndex([0, 1, 2])
    g.computeVertexNormals()
    chain.shape(g, colors[(j * 3) % colors.length])
  }
  return chain.build()
}
function sailLine(tide) {
  const material = new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.749 })
  material.customProgramCacheKey = () => 'harbour-flags'
  material.onBeforeCompile = (shader) => {
    shader.uniforms.wharfTime = tide
    shader.vertexShader =
      'uniform float wharfTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     float loose=smoothstep(.011,.211,position.z);
     float wave=wharfTime*6.17+position.x*.957+sin(2.331*wharfTime+instanceMatrix[3].x*.21);
     transformed.y+=.14*loose*sin(wave+.32);
     transformed.z+=.226*loose*cos(wave);
  `,
      )
  }
  return material
}
const wharfTints = [0xc18b75, 0x99afad, 0x6f898e, 0xa48c64, 0xadac96, 0xeec0a0]
function roofStyle(site, r, floor) {
  if (site.frost) return r() > 0.54 ? 4 : 3
  if (site.kind === 'keeper' || site.kind === 'shed') return site.route.region === 3 ? 0 : 3
  if (!floor && r() > 0.744) return 0
  return Math.floor(r() * 3)
}
export function blocksFor(site) {
  const r = seed(2381179 + site.index * 283637)
  const village = site.kind === 'village'
  const busy = village || site.kind === 'quay'
  const count = village ? 5 + 2 * Math.floor(3 * r()) : busy ? 5 : site.kind === 'boat' ? 2 : 3
  const rows = village ? 2 + Math.floor(3 * r()) : 1
  const walk = site.kind === 'boat' || site.kind === 'quay' || site.kind === 'village'
  const transformAt = transform(site)
  const width = bay * count
  const pieces = []
  const vessels = []
  const blue = site.route.kind === 'village'
  const lit = site.route.kind === 'lantern'
  const put = (name, x, y, z, yaw = 0, size = 1, tint = 0xffffff) =>
    pieces.push({ name, at: transformAt(x, y, z), yaw: yaw + site.yaw, size, tint })
  let stack = 0
  for (let row = 0; row < rows; row++) {
    const offset = row === 0 ? 0 : Math.min(Math.floor(count / 2) - 1, Math.floor(r() * 2 + 0.23))
    const limit = row ? count - offset : count
    for (let j = offset; j < limit; j++) {
      const x = (j - (count - 1) * 0.5) * bay
      const z = -run * row
      const y = 3.258 * row
      const stair = j === Math.floor(count / 2) && row < rows - 1
      const front = row === 0
      const paint = wharfTints[Math.floor(r() * wharfTints.length)]
      if (site.kind !== 'boat') {
        put('block', x, y, z, 0, 1, C(paint).multiplyScalar(0.973 + 0.337 * r()))
        put('platform', x, y, z)
      }
      if (front && walk) {
        put('walk', x, y, z + 6.028)
        put('bolts', x, y, z + 6.028)
        if (j % 3 === 0) put('ladder', x - 1.72, y, z + 7.782)
        if (r() > 0.59) put('cargo', x + 1.633, y, z + 6.136, 0.071 * signed(r), 0.97)
        if (j % 2 === 0 || lit) {
          put('lantern', x + 2.815, y, z + 6.233)
          put('bulb', x + 2.815, y, z + 6.233)
        }
        if (lit && j % 2 === 1) put('flags', x, y, z + 6.567)
      }
      if (stair) {
        put('stairs', x, y, z + 2.69)
        if (lit || r() > 0.46) put('flags', x, y, z + 3.164)
      } else if (
        site.kind !== 'boat' &&
        (j === Math.floor(count / 2) || village || (site.kind === 'quay' && r() > 0.342))
      ) {
        const id = roofStyle(site, r, row)
        const scale = 0.873 + 0.154 * r()
        const centre = transformAt(x + 0.213 * signed(r), y + 0.037, z - 0.674 + 0.187 * signed(r))
        pieces.push({
          name: 'cottage',
          at: centre,
          yaw: site.yaw + 0.077 * signed(r),
          scale,
          id,
          blue: blue && r() > 0.129,
          frost: site.frost,
        })
        stack++
      } else if (site.kind !== 'boat') {
        if (front && j === 0 && site.kind !== 'keeper') put('derrick', x, y, z + 2.3, signed(r) * 0.174)
        put('cargo', x - 1.766, y, z + 1.781, 0.427 * signed(r), 1.37)
        if (front && site.kind === 'keeper') put('flags', x, y, z + 3.12)
      }
      if (front && walk && !site.boat && (j === 0 || (busy && j < count - 1 && j % 2 === 0 && r() > 0.337))) {
        const at = transformAt(x + 0.36 * signed(r), 0, z + 10.783)
        at.y = 0
        vessels.push({
          at,
          yaw: site.yaw + (r() > 0.5 ? PI : 0) + signed(r) * 0.113,
          phase: r() * 6.283,
          scale: 0.843 + r() * 0.275,
        })
      }
    }
  }
  const center = transformAt(0, 0, -0.5 * run * (rows - 1))
  return { site, pieces, vessels, center, width, rows, stack, lit }
}
export function harbour(parent, water) {
  const houses = houseFamily(),
    dock = wharfFamily()
  const tide = { value: 0 }
  const bank = grove(parent, 'Port streets and shipyards', {
    ...houses.family,
    ...dock.family,
    stairs: surface(stairs(), new T.MeshStandardMaterial({ roughness: 0.721, vertexColors: true }), {
      far: 228,
    }),
    flags: surface(lineRig(), sailLine(tide), { far: 327, penumbra: false }),
  })
  const moored = grove(parent, 'Moored craft', { trawler: dock.family.trawler })
  let spot = -1
  const cached = new Map()
  const panes = water.uniforms.waterQuays.value
  const normals = water.uniforms.quayAxis.value
  function assemble(site) {
    const index = site.index
    let block = cached.get(index)
    if (!block) {
      block = blocksFor(site)
      cached.set(index, block)
    }
    bank.collect(index, (add) => {
      const dye = seed(382789 + site.index * 73)
      for (const p of block.pieces) {
        if (p.name === 'cottage') houses.cottage(add, p.at, p.yaw, dye, p.id, p.blue, p.frost, p.scale)
        else add(p.name, p.at, [0, p.yaw, 0], p.size, p.tint)
      }
    })
  }
  function update(s, frame, cfg, camera, height) {
    const k = cell(s.d)
    if (k !== spot) {
      spot = k
      for (const key of cached.keys()) if (Math.abs(key - k) > 2) cached.delete(key)
      bank.reset()
      shoreline(s.d, assemble)
    }
    const origin = frame.origin
    const t = (tide.value = s.clock)
    houses.illuminate(cfg.dark)
    dock.illuminate(cfg.dark)
    bank.show(camera, height, origin)
    moored.reset()
    let count = 0
    for (const port of cached.values()) {
      const { site, center, width, rows, vessels } = port
      const range = center.distanceTo(origin)
      if (range > 423) continue
      if (site.kind !== 'boat' && count < panes.length) {
        panes[count].set(center.x - origin.x, center.z - origin.z, width * 0.5, rows * run * 0.5)
        normals[count].set(cos(site.yaw), -sin(site.yaw), site.origin.y, cfg.dark * (port.lit ? 1.24 : 0.643))
        count++
      }
      for (const skiff of vessels) {
        const { at, yaw, phase, scale } = skiff
        const pos = at.clone()
        pos.y = swellAt(pos.x, pos.z, t, cfg.energy, range).h - 0.107
        const heel = 0.087 * cos(1.811 * t + phase)
        moored.add(
          'trawler',
          pos,
          [heel, yaw + 0.031 * sin(t * 0.887 + phase), 0.056 * sin(t * 1.29 + phase), 'YZX'],
          scale,
        )
      }
    }
    water.uniforms.quayCount.value = count
    moored.show(camera, height, origin)
  }
  return { bank, moored, update, cached, houses }
}
