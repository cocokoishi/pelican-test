import { T, V, sin, cos, smooth, attr, grid, wrap, part, group } from '../lib/space.js'
import { grain } from '../lib/grain.js'
import { materialPair, packedMaps } from '../lib/pbr.js'
import { track, centre, shoulder, inland } from './track.js'
import { landform, upland } from './headlands.js'
import { coveAt } from '../race/lines.js'
import { sectionLength } from './asphalt.js'

const skins = ['rocky_terrain_02', 'coast_sand_01', 'coast_land_rocks_01', 'grass_ground']
export const terrainAssets = [
  ...skins.flatMap((name) => materialPair('land/' + name)),
  ...materialPair('frost/snow_02'),
]

function rawHeight(s, outward, side, altitude) {
  const v = outward
  const ripple =
    0.061 * sin(0.55 * s + 0.841 * v) + 0.029 * sin(1.591 * s + 3.68 * v) + 0.022 * cos(2.752 * s - 2.079 * v)
  const lift = smooth(0, 0.82, v)
  if (side < 0) {
    const h = 0.186 + 0.182 * sin(0.311 * s) + 0.091 * cos(0.629 * s)
    const span = 10.716 + 2.34 * sin(0.089 * s) + 0.627 * cos(0.197 * s) + 1.13 * cos(s * 0.039)
    const swell = h * lift * (1 - smooth(0.67, 2.28, v)) + 0.071 * smooth(0.073, 0.39, v)
    const shelf = (altitude + 2.161) * smooth(1.426, span, v)
    const crag = (0.669 * sin(s * 0.137 + v * 0.873) + 0.372 * cos(0.574 * s - v * 0.338)) * smooth(1, 4, v)
    return -0.0172 + swell - shelf + ripple * lift + crag - 0.215 * smooth(0.91, 2.718, v)
  }
  const cliff = sin(s * 0.0273 + 1.73) * 0.5 + 0.5
  const hills =
    2.47 * sin(0.049 * s + 0.102 * v) + 1.69 * cos(0.131 * s - 0.247 * v) + 0.944 * sin(0.299 * s - v * 0.118)
  const shoulderLift = 0.18 + 0.114 * sin(0.391 * s) + 0.073 * sin(1.291 * s)
  return (
    -0.0271 +
    lift * (ripple + shoulderLift) +
    (2.35 + cliff * 7.48 + 0.66 * cos(0.157 * s)) * smooth(1.71, 14.37 + cliff * 7.8, v) +
    smooth(1.91, 19.38, v) * hills +
    smooth(13, 49, v) * (8.41 + 4.34 * sin(0.094 * s + 0.271 * v) + 0.341 * hills)
  )
}
export function terrainHeight(s, outward, side, altitude, form = landform(s)) {
  const h = upland(s, outward, rawHeight(s, outward, side, altitude), side, form)
  const gap = coveAt(s)
  if (!gap) return h
  const coast = side < 0
  const extent = coast ? smooth(53, 19.41, outward) : smooth(21.45, 8.505, outward)
  const k = smooth(gap.from - 8.68, gap.from + 1, s) * smooth(gap.to + 8.84, gap.to - 0.914, s) * extent
  const gully = -altitude - 4.37 + 0.913 * sin(0.36 * s + outward * 1.73)
  return h * (1 - k) + gully * k
}
function surfacePoint(line, z, height) {
  const wing = Math.max(0, -z - 29.12)
  const point = line.locate(z + wing, height)
  point.z -= wing
  return point
}
export function terrainPoint(s, v, side) {
  const station = track(s)
  const edge = side > 0 ? inland : shoulder
  const height = terrainHeight(s, v, side, station.origin.y)
  return surfacePoint(station, edge + v * side, height)
}

const turfNormal = `
 vec2 bump=(detail.xy-.5)*2.;
 normal=normalize(tbn*normalize(vec3(bump*vec2(.763,-.763),sqrt(max(.04,1.-dot(bump,bump))))));
`
function terrainSurface() {
  const rock = packedMaps('land/coast_land_rocks_01')
  const grit = packedMaps('land/coast_sand_01')
  const grass = packedMaps('land/grass_ground')
  const snow = packedMaps('frost/snow_02')
  const uniforms = {
    snowLayer: { value: snow.map },
    snowLayerN: { value: snow.normalMap },
    plates: { value: rock.map },
    platesN: { value: rock.normalMap },
    shingle: { value: grit.map },
    shingleN: { value: grit.normalMap },
    lawn: { value: grass.map },
    lawnN: { value: grass.normalMap },
    loamNoise: { value: grain() },
    winter: { value: 0 },
    dried: { value: 0 },
    rain: { value: 0 },
  }
  const m = new T.MeshStandardMaterial({
    name: 'Verge and escarpment',
    ...packedMaps('land/rocky_terrain_02'),
    side: T.DoubleSide,
    color: 0xffffff,
    metalness: 0,
  })
  m.customProgramCacheKey = () => 'headland-material'
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    const varying = 'varying vec3 vStrata; varying vec3 vPatch;\n'
    shader.vertexShader =
      varying +
      'attribute vec3 strata; attribute vec3 allotment;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     vStrata=strata;
     vPatch=allotment;
   `,
      )
    shader.fragmentShader =
      varying +
      `
    uniform sampler2D plates,platesN,shingle,shingleN,lawn,lawnN,loamNoise,snowLayer,snowLayerN;
    uniform float winter,dried,rain;
` +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
       #include <map_fragment>
       vec2 soilCoord=vStrata.xy;
       float border=abs(soilCoord.y);
       float coastal=1.-step(0.,soilCoord.y);
       vec4 reach=texture2D(loamNoise,soilCoord*vec2(1./384.,.0054));
       vec4 clump=texture2D(loamNoise,soilCoord*vec2(5./384.,.0193)+reach.xy*.0037);
       vec4 detailNoise=texture2D(loamNoise,soilCoord*vec2(88./384.,.426)+clump.xz*.0072);
       float ridge=clamp(.63*reach.x+.22*clump.y+.15*detailNoise.g,0.,1.);
       float bank=coastal*smoothstep(.73,2.61,border)+(1.-coastal)*smoothstep(1.38,7.73,border);
       float bare=clamp(.28+ridge-.227*clump.w+.371*bank,.0,1.);
       float edge=1.-smoothstep(.018,.798,border+.188*clump.b);
       float rock=smoothstep(.468,.824,bare)*(1.-.77*edge);
       float meadow=smoothstep(.047,.98,border-.286*detailNoise.b)*(1.-.766*bank)*(1.-dried);
       float beach=clamp(edge+.58*dried+.612*coastal*smoothstep(4.61,10.73,border),.0,1.);
       vec2 pathUV=soilCoord/2.+vec2(.0041*clump.y,.00237*reach.x);
       vec2 sandUV=soilCoord/2.+.017*reach.wx;
       vec2 outcropUV=soilCoord*.25+vec2(.001*detailNoise.b,.031*reach.y);
       vec3 turf=texture2D(lawn,pathUV).rgb;
       vec3 grit=texture2D(shingle,sandUV).rgb;
       vec3 outcrop=texture2D(plates,outcropUV).rgb;
       vec3 earth=diffuseColor.rgb*vec3(1.01,.97,1.14);
       vec3 tone=mix(earth,turf,.661*meadow);
       tone=mix(tone,outcrop*vec3(.872,.83,.794),rock);
       tone=mix(tone,grit*vec3(.721,.681,.65),beach*.621);
       tone*=mix(1.,.67,rain)*(.824+.327*ridge);
       tone*=mix(vec3(1.),vec3(1.72,.811,.386),dried);
       float chalk=clamp(winter*(.411+1.16*reach.w+.21*detailNoise.b-.28*bank),.0,.92);
       vec2 driftUV=soilCoord*vec2(.25,.313)+.036*reach.xy;
       vec3 crystals=vec3(.58,.674,.739);
       if(winter>.004){
         vec3 flakes=texture2D(snowLayer,driftUV).rgb;
         crystals=mix(crystals,flakes*vec3(.913,.974,1.041),.744);
       }
       diffuseColor.rgb=mix(tone,crystals*(.791+.319*ridge),chalk);
       float land=vPatch.x;
       float coverage=land*smoothstep(.59,3.21,border)*(1.-smoothstep(81.,104.,border));
       float stems=.347+.379*sin(soilCoord.y*6.711+.341*reach.b+.232*soilCoord.x);
       float lanes=smoothstep(.968,1.,cos(soilCoord.x*.491+reach.y*.471));
       float taper=1.-smoothstep(106.,287.,length(vViewPosition));
       vec3 gold=mix(vec3(.314,.202,.067),vec3(.604,.418,.114),.41*clump.y+.596*ridge);
       gold*=.741+.214*reach.a+(.129*stems-.14*lanes)*taper;
       vec3 thicket=turf*vec3(.64,.894,.414)*(.65+.746*clump.b)+vec3(.027,.043,.014);
       vec3 sandBed=mix(grit*vec3(1.931,.854,.347),outcrop*vec3(1.311,.879,.451),.273+.376*ridge);
       // Thin aeolian streaks follow the dominant wind. A second set
       // of longer mineral bands appears on the lee side of the dunes.
       float skew=soilCoord.x*6.2831853/384.;
       float ripplePhase=265.*skew+.793*soilCoord.y+12.67*reach.r+1.7*clump.g;
       float dither=1.-smoothstep(.72,2.29,fwidth(ripplePhase));
       float ripple=sin(ripplePhase)*dither;
       float longCrest=sin(11.*skew+.331*soilCoord.y+.782*reach.y+.266*clump.b);
       float gentle=sin(29.*skew+.113*soilCoord.y+.591*clump.r);
       float braid=smoothstep(.163,.633,clump.y*.48+longCrest*.381+gentle*.221);
       vec3 gypsum=mix(vec3(.894,.893,.834),vec3(1.244,1.071,.873),braid);
       sandBed*=gypsum*(.886+.336*reach.z+.107*ripple+.093*gentle);
       float till=smoothstep(.523,.833,clump.x+.212*reach.y);
       gold*=mix(vec3(.846,.832,.911),vec3(1.114,1.044,.981),till);
       vec3 cover=mix(thicket,gold,vPatch.y);
       cover=mix(cover,sandBed,vPatch.z);
       diffuseColor.rgb=mix(diffuseColor.rgb,cover,coverage*(1.-.973*winter));
       vec3 detail=texture2D(normalMap,vNormalMapUv).rgb;
       detail=mix(detail,texture2D(lawnN,pathUV).rgb,meadow*.697);
       detail=mix(detail,texture2D(platesN,outcropUV).rgb,rock);
       detail=mix(detail,texture2D(shingleN,sandUV).rgb,beach*.671);
       if(winter>.004)detail=mix(detail,texture2D(snowLayerN,driftUV).rgb,chalk*.93);
      `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
       float roughnessFactor=clamp(.526+.407*detail.b-.211*rain,.219,1.);
      `,
        )
        .replace('#include <normal_fragment_maps>', turfNormal)
  }
  return { m, uniforms }
}

const runouts = [
  [
    -0.059, -0.019, 0.037, 0.079, 0.199, 0.357, 0.631, 1.053, 1.38, 1.739, 2.169, 2.768, 3.368, 4.31, 5.17,
    6.48, 7.41, 8.79, 10.9, 13.5, 16.5, 18.77, 21.291, 24, 26.667, 29.164, 32.307, 35.61, 39.87, 43.15, 47.67,
    52.9, 58.7, 63.8, 69.7, 76.3, 81.35, 86.62, 91.44, 97.617, 103.1, 109.17, 115.13, 123,
  ],
  [
    -0.059, -0.019, 0.037, 0.079, 0.199, 0.357, 0.631, 1.053, 1.31, 1.82, 2.78, 3.64, 4.71, 6.09, 7.33, 9.28,
    11.03, 12.27, 13.46, 14.92, 16.51, 18.29, 20.67, 22.42, 24.45, 26.84, 28.91, 31.02, 32.8, 34.82, 36.72,
    38.94, 40.77, 42.23, 44.17, 46.11, 48.02, 50.17, 52.44, 54.39, 56.61, 58.97, 61.07,
  ],
]
export const landSteps = 112
const liveSlopes = new Map()
// The analytic erosion field can rise above the straight line between
// two survey samples. Place roots directly on the triangle rendered under
// them so steep cross-slopes cannot leave a tree hanging in the air.
export function terrainContact(s, distance, side) {
  const rows = runouts[side < 0 ? 0 : 1]
  let k = 1
  while (k < rows.length - 1 && rows[k] < distance) k++
  const start = sectionLength * Math.floor(s / sectionLength)
  const place = ((s - start) / sectionLength) * landSteps
  const i = Math.min(landSteps - 1, Math.floor(place))
  const a = start + (i * sectionLength) / landSteps
  const b = start + ((i + 1) * sectionLength) / landSteps
  const lo = rows[k - 1],
    hi = rows[k]
  const u = place - i,
    v = (distance - lo) / (hi - lo)
  const cached = liveSlopes.get(2 * start + side)
  if (cached) {
    const { vertices, anchor } = cached
    const id = i * rows.length + k - 1
    const point = (j) => V().fromBufferAttribute(vertices, j)
    const dx = point(id + rows.length)
    const dz = point(id + 1)
    const result =
      u + v <= 1
        ? point(id)
            .multiplyScalar(1 - u - v)
            .addScaledVector(dx, u)
            .addScaledVector(dz, v)
        : point(id + rows.length + 1)
            .multiplyScalar(u + v - 1)
            .addScaledVector(dx, 1 - v)
            .addScaledVector(dz, 1 - u)
    return result.add(anchor)
  }
  const along = terrainPoint(b, lo, side)
  const out = terrainPoint(a, hi, side)
  if (u + v <= 1)
    return terrainPoint(a, lo, side)
      .multiplyScalar(1 - u - v)
      .addScaledVector(along, u)
      .addScaledVector(out, v)
  return terrainPoint(b, hi, side)
    .multiplyScalar(u + v - 1)
    .addScaledVector(along, 1 - v)
    .addScaledVector(out, 1 - u)
}
export function bedrock(start, side, origin) {
  const n = landSteps
  const rows = runouts[side < 0 ? 0 : 1]
  const sections = Array.from({ length: n + 1 }, (_, j) => track(start + (sectionLength * j) / n))
  const forms = sections.map((_, i) => landform(start + (i * sectionLength) / n))
  const surface = [],
    allotment = [],
    uv = []
  const g = grid(
    (u, v) => {
      const i = Math.round(u * n),
        s = start + (i * sectionLength) / n
      const line = sections[i]
      const distance = rows[Math.round((rows.length - 1) * v)]
      const z = (side > 0 ? inland : shoulder) + side * distance
      const form = forms[i]
      const height = terrainHeight(s, distance, side, line.origin.y, form)
      const point = surfacePoint(line, z, height)
      allotment.push(side < 0 ? form.shelf : form.farm, form.farm, form.desert)
      const x = wrap(start, 384) + (i * sectionLength) / n
      surface.push(x, (distance + 0.062) * side, height)
      uv.push(x / 2, (side * distance + height * 0.13) / 2)
      return point.sub(origin)
    },
    n,
    rows.length - 1,
    { flip: side > 0 },
  )
  g.setAttribute('strata', attr(surface))
  g.setAttribute('allotment', attr(allotment))
  g.setAttribute('uv', attr(uv, 2))
  return g
}

export function coastline(parent, reach = 5, survey) {
  const root = group(parent, 'Coastal terraces')
  const { m, uniforms } = terrainSurface()
  const pieces = new Map()
  let last = NaN
  function place(d, pose, { ice = 0, desert = 0, wet = 0.76 } = {}) {
    const tile = Math.floor(d / sectionLength)
    root.position.copy(pose.origin).negate()
    uniforms.winter.value = ice
    uniforms.dried.value = desert
    uniforms.rain.value = wet
    if (tile === last) return
    for (const [key, list] of pieces) {
      if (Math.abs(key - tile) > reach) {
        for (const mesh of list) {
          mesh.removeFromParent()
          mesh.geometry.dispose()
        }
        liveSlopes.delete(2 * key * sectionLength - 1)
        liveSlopes.delete(2 * key * sectionLength + 1)
        pieces.delete(key)
      }
    }
    for (let k = tile - reach; k <= tile + reach; k++) {
      if (pieces.has(k)) continue
      const start = k * sectionLength
      const anchor = centre(start)
      const pair = [-1, 1].map((side) => {
        const g = survey?.take(k, side) ?? bedrock(start, side, anchor)
        liveSlopes.set(2 * start + side, { vertices: g.attributes.position, anchor })
        const mesh = part(root, side < 0 ? 'Shelf' : 'Upland', g, m, ...anchor, false)
        return mesh
      })
      pieces.set(k, pair)
    }
    last = tile
  }
  return { root, place, pieces }
}
