// One deterministic, mipmapped noise source supplies the different scales
// of pigment, mineral flecks and salt erosion without a sampling seam.
import { T, seed } from './space.js'
let original
export function grain() {
  if (original) return original
  const rng = seed(174399)
  const bytes = new Uint8Array(256 * 256 * 4)
  for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(rng() * 256)
  original = new T.DataTexture(bytes, 256, 256, T.RGBAFormat, T.UnsignedByteType)
  original.generateMipmaps = true
  original.minFilter = T.LinearMipmapLinearFilter
  original.magFilter = T.LinearFilter
  original.wrapS = original.wrapT = T.RepeatWrapping
  original.needsUpdate = true
  return original
}
export function mottled(material, key, code, roughness = '') {
  const prepare = material.onBeforeCompile
  const ancestor = material.customProgramCacheKey()
  material.customProgramCacheKey = () => ancestor + '-pigment-' + key
  material.onBeforeCompile = (shader, renderer) => {
    prepare.call(material, shader, renderer)
    shader.uniforms.tissueNoise = { value: grain() }
    shader.vertexShader =
      'varying vec3 vAnatomical;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAnatomical=position;')
    shader.fragmentShader =
      `
     uniform sampler2D tissueNoise;
     varying vec3 vAnatomical;
     ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
       #include <color_fragment>
       vec2 skin=vAnatomical.xy+vec2(.237,.641)*vAnatomical.z;
       vec4 cloud=texture2D(tissueNoise,skin*.216);
       vec4 cell=texture2D(tissueNoise,skin*.942+.037*cloud.wy);
       vec4 pore=texture2D(tissueNoise,skin*3.482+.008*cell.yz);
       ${code}
     `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
       #include <roughnessmap_fragment>
       ${roughness}
     `,
        )
  }
  return material
}
