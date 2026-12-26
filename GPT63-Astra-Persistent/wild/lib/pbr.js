import { T } from './space.js'
import { imageMap } from './stock.js'

export function materialPair(id) {
  return [id + '-c.webp', id + '-m.webp']
}
export function packedMaps(id, repeat = [1, 1], options = {}) {
  const [c, m] = materialPair(id)
  return {
    map: imageMap(c, repeat, { ...options, srgb: true }),
    normalMap: imageMap(m, repeat, options),
  }
}
export const compressedNormal = `
  vec2 tangentXY=micro.xy*2.-1.;
  vec3 surfaceN=vec3(tangentXY*normalScale,sqrt(max(.001,1.-dot(tangentXY,tangentXY))));
  normal=normalize(tbn*surfaceN);
`

// Additional high-frequency albedo is packed into the same UV domain as
// the scan. Metallic is zero for these natural surfaces.
export function pbr(
  id,
  { repeat, scale = 0.844, gloss = 0.54, roughness = 1, uvClamp = false, ...surface } = {},
) {
  const m = new T.MeshStandardMaterial({
    ...packedMaps(id, repeat, { clampU: uvClamp, clampV: uvClamp }),
    name: id,
    roughness,
    normalScale: new T.Vector2(scale, scale),
    ...surface,
  })
  m.customProgramCacheKey = () => 'material-xy-' + gloss
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <roughnessmap_fragment>',
        `
    vec3 micro=texture2D(normalMap,vNormalMapUv).xyz;
    float roughnessFactor=clamp(roughness*mix(1.,micro.b,${gloss.toFixed(4)}),.148,1.);
   `,
      )
      .replace('#include <normal_fragment_maps>', compressedNormal)
  }
  return m
}
export function shadeHook(material, id, patch) {
  const oldKey = material.customProgramCacheKey()
  const prepare = material.onBeforeCompile
  material.customProgramCacheKey = () => oldKey + '-' + id
  material.onBeforeCompile = (shader, renderer) => {
    prepare.call(material, shader, renderer)
    patch(shader, renderer)
  }
  return material
}
export function attach(shader, parameters) {
  Object.assign(shader.uniforms, parameters)
}
