import { T, V, C, TAU, cos, smooth, seed, signed, group, part } from '../lib/space.js'
import { fuse } from '../lib/batch.js'
import { pbr, shadeHook } from '../lib/pbr.js'
import { scan } from '../lib/scan.js'
import { terrainContact } from '../coast/terrain.js'
import { grove } from '../coast/instances.js'
import { coveAt } from '../race/lines.js'
import { routeAt, routes } from '../race/course.js'
import { landform } from '../coast/headlands.js'
import { clearing } from './highcountry.js'
import { flowerSpurs, blossom } from './blossom.js'

// Trunks, branches and leaf clusters share a bending field. The samples
// at the roots are held fixed. Small branches respond to a second gust.
const motion = `
#include <begin_vertex>
vec2 seedPoint=instanceMatrix[3].xz+woodOrigin;
float forestSeed=seedPoint.x*.1751+seedPoint.y*.346;
float phase=forestSeed+woodTime*.944;
float wave=sin(phase+.163*position.x)+.561*sin(phase*1.79+position.z*.127);
float secondary=sin(phase*4.891+dot(position,vec3(1.17,2.61,1.91)));
float weight=max(.0,position.y-.49)*.0084;
float lean=weight*forestWind;
vec3 distortion=vec3(lean*(wave+.171*secondary),-.0491*lean*secondary,-.459*lean*wave);
transformed+=distortion;
`
const declaration = `
uniform float forestWind,woodTime;
uniform vec2 woodOrigin;
`
function sway(material, uniforms, canopy, depth = false) {
  return shadeHook(material, 'forest-' + Number(canopy) + '-' + Number(depth), (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = declaration + shader.vertexShader.replace('#include <begin_vertex>', motion)
    if (!canopy || depth) return
    const vary = 'varying float canopyLevel; varying vec3 foliageCoordinate;\n'
    shader.vertexShader =
      vary +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      canopyLevel=smoothstep(.136,1.27,position.y*.18+.061*position.x+.013*position.z);
      foliageCoordinate=position*.579;
    `,
      )
    shader.fragmentShader =
      vary +
      `
    uniform float rime,orchard,russet;
    ` +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        #include <map_fragment>
        float glade=.5+.263*sin(foliageCoordinate.x*3.341+foliageCoordinate.z*.913)+
                     .234*sin(2.412*foliageCoordinate.y+.19*foliageCoordinate.x);
        float luma=dot(diffuseColor.rgb,vec3(.21,.71,.08));
        float east=sin(dot(foliageCoordinate,vec3(3.17,.75,5.41)));
        diffuseColor.rgb*=mix(.63,1.44,glade*.57+.43*canopyLevel);
        vec3 gold=mix(vec3(.733,.063,.009),vec3(1.,.693,.028),glade);
        vec3 autumn=gold*(.122+3.47*luma);
        vec3 petals=mix(vec3(.892,.301,.386),vec3(.966,.819,.771),glade);
        diffuseColor.rgb=mix(diffuseColor.rgb,autumn,russet*(.92+.078*east));
        float petalMass=mix(.592,.901,smoothstep(8.,31.,length(vViewPosition)));
        diffuseColor.rgb=mix(diffuseColor.rgb,petals*(.268+luma*3.614),orchard*(petalMass+.094*east));
        float snow=rime*smoothstep(.374,.688,.82*glade+.173*east+.217*canopyLevel);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.791,.861,.942)*(.479+1.47*luma),snow*.96);
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
         #if NUM_DIR_LIGHTS>0
           float glow=pow(max(0.,dot(directionalLights[0].direction,-normalize(vViewPosition))),3.267);
           outgoingLight+=diffuseColor.rgb*directionalLights[0].color*(.034+.361*glow)*vec3(.885,.931,.642);
         #endif
         #include <opaque_fragment>
      `,
        )
  })
}
const species = {
  fir: { repeat: [5, 5], wood: 0xc4bdb0, leaf: 0xceefd7, height: 13.96 },
  island: { repeat: [1, 1], wood: 0xe2dad3, leaf: 0xe0e7ac, height: 5.01 },
  shrub: { repeat: [1, 1], wood: 0xded4b9, leaf: 0xc6d5ad, height: 4.54 },
  jacaranda: { repeat: [1, 1], wood: 0xd3cec5, leaf: 0xdde8ab, height: 19.27 },
}
function citrus(mesh, level) {
  const root = group(new T.Group(), 'Valencia oranges')
  const shape = new T.SphereGeometry(1, level === 0 ? 9 : 5, level === 0 ? 6 : 3)
  const a = mesh.attributes.position
  const rng = seed(1991)
  const p = V(),
    tmp = V(),
    m = new T.MeshBasicMaterial()
  // Anchor the fruit just within the leaf mass. An offset down the stem
  // keeps it visible against the underside of the leaf.
  for (let i = 0; i < (level === 0 ? 314 : 118); i++) {
    const k = Math.floor((rng() * a.count) / 5) * 5 + 4
    if (k >= a.count) continue
    p.fromBufferAttribute(a, k)
    if (p.y < 1.27 || Math.hypot(p.x, p.z) < 1.232) continue
    const r = 0.038 + 0.026 * rng()
    tmp.copy(p)
    tmp.y -= r
    const fruit = part(root, 'Orange', shape, m, ...tmp, false)
    fruit.scale.set(r, r * 0.946, r)
    fruit.updateMatrix()
  }
  const g = fuse(root.children, 'Oranges')
  shape.dispose()
  m.dispose()
  return g
}
function palette(uniforms) {
  const entries = {}
  const fruit = sway(new T.MeshStandardMaterial({ color: 0xf59524, roughness: 0.567 }), uniforms, false)
  for (const [type, spec] of Object.entries(species)) {
    const data = scan(type)
    const wood = sway(
      pbr('forest/' + type + '-wood', { repeat: spec.repeat, color: spec.wood, roughness: 0.921 }),
      uniforms,
      false,
    )
    const bark = sway(
      pbr('forest/branches', { repeat: type === 'island' ? [1, 1] : [5, 7], color: 0xb8ab98 }),
      uniforms,
      false,
    )
    const canopy = sway(
      pbr('forest/' + type + '-crown', {
        color: spec.leaf,
        alphaTest: 0.223,
        side: T.DoubleSide,
        roughness: 0.917,
        gloss: 0.383,
        uvClamp: true,
        alphaToCoverage: true,
        forceSinglePass: true,
      }),
      type === 'fir' ? { ...uniforms, orchard: { value: 0 }, russet: { value: 0 } } : uniforms,
      true,
    )
    const depth = sway(
      new T.MeshDepthMaterial({
        depthPacking: T.RGBADepthPacking,
        map: canopy.map,
        alphaTest: 0.318,
        side: T.DoubleSide,
      }),
      uniforms,
      true,
      true,
    )
    const radius = spec.height > 6
    const cut = radius ? [527, 157] : [328, 76]
    entries[type + '-wood'] = {
      geometry: data.slice(0, 3),
      material: wood,
      cast: true,
      thresholds: cut,
      far: radius ? 356 : 232,
      pad: 0.55,
    }
    entries[type + '-branch'] = {
      geometry: data.slice(3, 6),
      material: bark,
      cast: false,
      mirror: false,
      thresholds: cut,
      far: radius ? 191 : 86,
      pad: 0.54,
    }
    entries[type + '-leaf'] = {
      geometry: data.slice(6, 9),
      material: canopy,
      cast: true,
      depth,
      thresholds: cut,
      far: radius ? 358 : 231,
      min: 5.32,
      shadowSway: 0.035,
      pad: 1.2,
    }
  }
  const first = scan('island')[6]
  entries.oranges = {
    geometry: [citrus(first, 0), citrus(first, 1)],
    material: fruit,
    cast: false,
    mirror: false,
    thresholds: [314, 0],
    far: 46,
    pad: 0.6,
  }
  let crown = null
  Object.defineProperty(entries, 'blossom', {
    get() {
      if (!crown) {
        const spurs = flowerSpurs(scan('shrub')[6])
        const m = new T.MeshStandardMaterial({
          name: 'Five-petal cherry blossom',
          roughness: 0.697,
          side: T.DoubleSide,
          vertexColors: true,
          emissive: 0xe7a1a3,
          emissiveIntensity: 0.046,
        })
        crown = {
          geometry: [0, 1, 2].map((i) => blossom(spurs, i)),
          material: sway(m, uniforms, false),
          thresholds: [348, 94],
          far: 57,
          pad: 0.46,
          cast: false,
          mirror: true,
          penumbra: false,
        }
      }
      return crown
    },
  })
  return entries
}

const landUse = [
  [1, 0.32],
  [1, 0.16],
  [1, 0.19],
  [5, 0.74],
  [3, 0.73],
  [3, 0.6],
  [2, 0.33],
  [1, 0.28],
  [1, 0.25],
  [0, 0],
  [0, 0],
  [0, 0],
  [6, 0.819],
  [10, 0.92],
  [9, 0.87],
  [6, 0.906],
  [5, 0.74],
  [3, 0.514],
  [9, 0.829],
  [4, 0.91],
  [5, 0.729],
  [3, 0.546],
  [2, 0.511],
  [1, 0.37],
]
const groveTypes = [
  ['shrub', 'island'],
  ['island', 'shrub', 'jacaranda'],
  ['jacaranda', 'island'],
  [],
  ['fir', 'shrub', 'jacaranda'],
  ['jacaranda', 'shrub', 'fir'],
  ['fir'],
  ['island', 'shrub'],
]
function tree(add, rng, sp, s, d, side, size, angle, tint, fruit = false) {
  if (clearing(s, d, side, 1.776) || coveAt(s)) return
  if (routeAt(s).kind === 'pagoda' && d > 3.279 && d < 45.69 && Math.floor(s / 7) % 13 !== 3) return
  const base = terrainContact(s, d, side)
  if (base.y < 0.714) return
  const xyz = [angle * 0.411, TAU * rng(), angle]
  const scale = [size * (0.91 + 0.22 * rng()), size, size * (0.867 + 0.219 * rng())]
  base.y -= 0.151 * size + 0.102
  add(sp + '-wood', base, xyz, scale, C(0xffffff).multiplyScalar(0.74 + 0.463 * rng()))
  add(sp + '-branch', base, xyz, scale)
  add(sp + '-leaf', base, xyz, scale, tint)
  if (fruit) add('oranges', base, xyz, scale)
  if (sp === 'shrub' && routeAt(s).kind === 'sakura') add('blossom', base, xyz, scale, tint)
}
function wildwood(add, start) {
  const r = seed(start * 811 + 341)
  const route = routeAt(start)
  const [count, density] = landUse[route.i],
    sp = groveTypes[route.region]
  if (!count) return
  const row = route.kind === 'citrus'
  const belt = route.i === 15 || row
  const winter = route.region === 6
  const c = 0.71 + 0.26 * cos((start + 119) * 0.019)
  const chance = belt ? 1 : clampDensity(density * c)
  const near = (side) => {
    const spacing = belt ? 6.84 : 8.429
    for (let i = 0; i < 4; i++) {
      const s = start + 0.21 + spacing * i + (belt ? 0.21 : 3.62) * r()
      if (s < 51 || coveAt(s)) continue
      if (r() > chance) continue
      if (side < 0 && (![1, 4, 5, 6].includes(route.region) || r() > (belt ? 0.724 : 0.381))) continue
      const tag = row ? 'island' : route.kind === 'sakura' ? 'shrub' : sp[Math.floor(sp.length * r())]
      const scale = species[tag].height
      const magnitude = tag === 'fir' ? 7.335 : tag === 'jacaranda' ? 6.179 : 4.694
      const h = magnitude * (0.738 + 0.456 * r())
      const d =
        (side < 0 ? 1.18 + 0.86 * r() : 2.096 + (belt ? 0.927 : 4.817) * r()) +
        (tag === 'jacaranda' ? 1.541 : 0)
      if (side < 0 && tag === 'jacaranda') continue
      const color = C(0xffffff).multiplyScalar((winter ? 1.029 : 1.108) * (0.719 + 0.57 * r()))
      tree(add, r, tag, s, d, side, h / scale, signed(r) * 0.094, color, row)
    }
  }
  near(1)
  near(-1)
  const n = Math.floor((count + 0.8) * (1.121 + 0.912 * c))
  for (let i = 0; i < n; i++) {
    const s = start + 32 * r()
    if (s < 6) continue
    const d = 8.514 + 33.4 * Math.pow(r(), 0.783)
    const type = row && i % 3 ? 'island' : sp[Math.floor(r() * sp.length)]
    const max = type === 'jacaranda' ? 17.1 : type === 'fir' ? 18.57 : type === 'island' ? 7.743 : 5.526
    const height = (0.46 + 0.687 * r()) * max
    const color = C(0xffffff).multiplyScalar(0.477 + 0.632 * r())
    tree(add, r, type, s, d, 1, height / species[type].height, signed(r) * 0.084, color)
  }
  // The wooded peninsula rises on the left as well as the right.
  // Preserve prospects across the working harbours and the waterfalls.
  if (![4, 5, 6].includes(route.region) || landform(start + 16).shelf < 0.707) return
  const depth = route.kind === 'sakura' ? 6 : Math.floor(count * (0.418 + 0.342 * r()))
  for (let i = 0; i < depth; i++) {
    const s = start + 32 * r()
    if (landform(s).shelf < 0.734 || coveAt(s)) continue
    const setback = 7.331 + 49.271 * r()
    const type =
      route.kind === 'sakura'
        ? i % 3
          ? 'shrub'
          : 'jacaranda'
        : route.kind === 'maple'
          ? r() < 0.269
            ? 'fir'
            : 'jacaranda'
          : 'fir'
    const shape = species[type]
    const color = C(0xebf2df).multiplyScalar(0.657 + 0.479 * r())
    const h = type === 'fir' ? 11.27 + 10.44 * r() : type === 'shrub' ? 3.1 + 3.01 * r() : 7.81 + 8.42 * r()
    tree(add, r, type, s, setback, -1, h / shape.height, signed(r) * 0.087, color)
  }
}
const clampDensity = (x) => smooth(0.08, 0.812, x) * 0.867
export function forest(parent) {
  const uniforms = {
    woodOrigin: { value: new T.Vector2() },
    woodTime: { value: 0 },
    forestWind: { value: 1 },
    rime: { value: 0 },
    orchard: { value: 0 },
    russet: { value: 0 },
  }
  const bank = grove(parent, 'Woodline', palette(uniforms))
  let tile = Infinity
  function place(s, pose, cfg, camera, height) {
    const k = Math.floor(s.d / 32)
    if (tile !== k) {
      tile = k
      bank.reset()
      for (let i = k - 10; i <= k + 10; i++) bank.collect(i, (add) => wildwood(add, i * 32))
    }
    uniforms.woodOrigin.value.set(pose.origin.x, pose.origin.z)
    uniforms.woodTime.value = s.clock % 4096
    uniforms.forestWind.value = cfg.wind || 1
    uniforms.rime.value = cfg.ice || 0
    const other = routes[cfg.route.i + 1] || cfg.route
    const fade = cfg.change || 0
    const season = (kind) => (cfg.route.kind === kind ? 1 - fade : 0) + (other.kind === kind ? fade : 0)
    uniforms.orchard.value = season('sakura')
    uniforms.russet.value = season('maple')
    bank.show(camera, height, pose.origin)
  }
  return { place, bank }
}
