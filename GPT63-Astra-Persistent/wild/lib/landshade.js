// The millimetre-scale sun map follows the bike. A separate, stabilised
// ortho view captures roadsides and tree canopies, including occluders
// just outside the chase camera's frustum. The two cover different scales.
import { T, V, clamp, smooth, axisY } from './space.js'
import { outside, localMatrix, uploadPrefix } from '../coast/placements.js'
import { centre } from '../coast/track.js'
import { shadeHook } from './pbr.js'
import { nightLights, lampDeclarations, lamplight } from './lantern-light.js'

const vertex = `
 #include <worldpos_vertex>
 #if defined(USE_SHADOWMAP)
   vec3 nWorld=inverseTransformDirection(transformedNormal,viewMatrix);
   countryCoordinate=(countryMatrix*vec4(worldPosition.xyz+.036*nWorld,1.)).xyz;
 #else
   countryCoordinate=vec3(-1.);
 #endif
`
const fragment = `
 ${lampDeclarations}
 uniform highp sampler2DShadow countryDepth;
 uniform vec2 countryTexel;
 uniform float sunThrough;
 varying vec3 countryCoordinate;
 float sceneryShadow(){
    vec3 u=countryCoordinate;
    vec2 border=.5-abs(u.xy-.5);
    float influence=smoothstep(.002,.127,min(border.x,border.y))*sunThrough;
    if(influence<.0001||u.z<=.0||u.z>=1.)return 1.;
    u.z-=.000081;
    vec2 a=vec2(1.181,.467)*countryTexel;
    vec2 b=vec2(-.467,1.181)*countryTexel;
    float c=texture(countryDepth,u)*.32;
    c+=texture(countryDepth,u+vec3(a,0.))*.17;
    c+=texture(countryDepth,u-vec3(a,0.))*.17;
    c+=texture(countryDepth,u+vec3(b,0.))*.17;
    c+=texture(countryDepth,u-vec3(b,0.))*.17;
    return mix(1.,c,influence);
 }
`
const lighting = T.ShaderChunk.lights_fragment_begin.replace(
  'getDirectionalLightInfo( directionalLight, directLight );',
  `
  getDirectionalLightInfo( directionalLight, directLight );
  #if UNROLLED_LOOP_INDEX == 0
    directLight.color*=sceneryLight;
  #endif
 `,
)
export function receiveSun(m, uniforms) {
  if (!m?.isMeshStandardMaterial || m.transparent || m.fog === false || m.userData.distant) return false
  shadeHook(m, 'country-shadow', (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader =
      'uniform mat4 countryMatrix; varying vec3 countryCoordinate;\n' +
      shader.vertexShader.replace('#include <worldpos_vertex>', vertex)
    shader.fragmentShader =
      fragment +
      shader.fragmentShader
        .replace('#include <lights_fragment_begin>', 'float sceneryLight=sceneryShadow();\n' + lighting)
        .replace(
          '#include <lights_fragment_end>',
          `
     ${lamplight}
     #include <lights_fragment_end>
     reflectedLight.indirectDiffuse*=.791+.209*sceneryLight;
     reflectedLight.indirectSpecular*=.852+.148*sceneryLight;
    `,
        )
  })
  return true
}

const transform = new T.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
const halfWidth = 88,
  halfHeight = 66
export function sunlightView(n) {
  const camera = new T.OrthographicCamera(-halfWidth, halfWidth, halfHeight, -halfHeight, 1, 431)
  const side = V(),
    up = V(),
    look = V()
  const pixel = (2 * halfWidth) / n
  const anchor = V()
  const optical = new T.Matrix4()
  const projection = new T.Matrix4()
  const shift = new T.Matrix4()
  const near = V()
  function snap(axis) {
    const offset = look.dot(axis)
    look.addScaledVector(axis, Math.round(offset / pixel) * pixel - offset)
  }
  function focus(at, direction, origin) {
    side.crossVectors(axisY, direction).normalize()
    up.crossVectors(direction, side).normalize()
    look.copy(centre(at))
    snap(side)
    snap(up)
    anchor.copy(origin)
    near.copy(look).sub(anchor)
    camera.position.copy(near).addScaledVector(direction, 218)
    camera.up.copy(up)
    camera.lookAt(near)
    camera.updateMatrixWorld()
    optical.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    projection.multiplyMatrices(transform, optical)
  }
  function retarget(origin, out) {
    return out.multiplyMatrices(
      projection,
      shift.makeTranslation(origin.x - anchor.x, origin.y - anchor.y, origin.z - anchor.z),
    )
  }
  return { camera, focus, retarget, anchor, near }
}

// Append the static receiver shader only once. Bins keep their depth
// geometry between captures and never need copies of survey vertex buffers.
export function landshade(renderer, scene) {
  const size = Math.min(4096, renderer.capabilities.maxTextureSize)
  const height = Math.floor(size * 0.75)
  const zbuffer = new T.DepthTexture(size, height, T.UnsignedIntType)
  zbuffer.minFilter = zbuffer.magFilter = T.LinearFilter
  zbuffer.compareFunction = T.LessEqualCompare
  const target = new T.WebGLRenderTarget(size, height, {
    format: T.RedFormat,
    type: T.UnsignedByteType,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
    depthTexture: zbuffer,
    depthBuffer: true,
    stencilBuffer: false,
    generateMipmaps: false,
  })
  const clip = sunlightView(size)
  const opaque = new T.MeshDepthMaterial({ colorWrite: false, side: T.DoubleSide })
  const lightingScene = new T.Scene()
  lightingScene.name = 'Shoreline occlusion'
  const seen = new WeakSet()
  const lamps = nightLights()
  const uniforms = {
    ...lamps.uniforms,
    countryMatrix: { value: new T.Matrix4() },
    countryTexel: { value: new T.Vector2(1 / size, 1 / height) },
    countryDepth: { value: zbuffer },
    sunThrough: { value: 0.897 },
  }
  function register(node) {
    const m = node.material
    if (!m || seen.has(m)) return
    if (Array.isArray(m)) {
      for (const part of m) register({ material: part })
    } else receiveSun(m, uniforms)
    seen.add(m)
  }
  const sets = new Map()
  const matrix = new T.Matrix4()
  const sphere = new T.Sphere()
  const bounds = new T.Frustum()
  function fillBank(bank, origin) {
    if (!bank.root.visible) return
    for (let i = 0; i < bank.all.length; i++) {
      const item = bank.all[i]
      if (item.block && outside(item.block, origin, bounds)) {
        i += item.block.count - 1
        continue
      }
      const f = item.family
      if (f.penumbra === false || item.sphere.radius < 0.347 || f.material.transparent) continue
      const center = sphere.center.copy(item.sphere.center).sub(origin)
      sphere.radius = item.sphere.radius + 1
      const dist = center.distanceTo(clip.near) - sphere.radius
      if (dist > 168 || !bounds.intersectsSphere(sphere)) continue
      const level = f.variants
        ? item.kind
        : f.geometry.length < 2
          ? 0
          : dist < 18 && sphere.radius > 1
            ? 0
            : dist < 88
              ? 1
              : f.geometry.length - 1
      const geo = f.geometry[level]
      const mat = f.depth ?? opaque
      const tag = geo.id + '/' + mat.id
      let bin = sets.get(tag)
      if (!bin) {
        bin = { geo, mat, items: [], node: null, max: 0 }
        sets.set(tag, bin)
      }
      bin.items.push(item)
    }
  }
  function upload(origin) {
    for (const bin of sets.values()) {
      const n = bin.items.length
      if (n > bin.max) {
        if (bin.node) {
          bin.node.removeFromParent()
          bin.node.dispose()
        }
        bin.max = Math.max(8, 2 ** Math.ceil(Math.log2(n * 1.33)))
        bin.node = new T.InstancedMesh(bin.geo, bin.mat, bin.max)
        bin.node.instanceMatrix.setUsage(T.DynamicDrawUsage)
        bin.node.frustumCulled = false
        lightingScene.add(bin.node)
      }
      const node = bin.node
      node.visible = n > 0
      node.count = n
      if (n) {
        const array = node.instanceMatrix.array
        for (let i = 0; i < n; i++) localMatrix(bin.items[i], origin, array, i)
        uploadPrefix(node.instanceMatrix, n)
      }
      bin.items.length = 0
    }
  }
  let used = 0
  const fixed = []
  function direct(node) {
    if (!node.isMesh || node.isInstancedMesh || node.material.transparent || node.userData.noSun) return
    const geo = node.geometry
    if (!geo.boundingSphere) geo.computeBoundingSphere()
    sphere.copy(geo.boundingSphere).applyMatrix4(node.matrixWorld)
    if (sphere.radius < 0.091 || !bounds.intersectsSphere(sphere)) return
    let obj = fixed[used]
    if (!obj) {
      obj = new T.Mesh(geo, opaque)
      obj.matrixAutoUpdate = false
      obj.frustumCulled = false
      lightingScene.add(obj)
      fixed.push(obj)
    }
    obj.geometry = geo
    obj.material = node.customDepthMaterial || opaque
    obj.matrix.copy(node.matrixWorld)
    obj.matrixWorldNeedsUpdate = true
    obj.visible = true
    used++
  }
  let last = NaN,
    lastAge = -1
  const vec = V()
  function update(s, frame, spec, banks, groups) {
    lamps.finish()
    scene.traverseVisible(register)
    uniforms.sunThrough.value = clamp(0.739 + smooth(0.1, 3.49, spec.strength) * 0.247)
    const seed = Math.floor((s.d + 4.25) / 8.5)
    const origin = frame.origin
    if (last !== seed || Math.abs(s.clock - lastAge) > 0.342 || vec.distanceToSquared(spec.sun) > 0.000004) {
      last = seed
      lastAge = s.clock
      vec.copy(spec.sun)
      clip.focus(seed * 8.5 + 39.5, vec, origin)
      bounds.setFromProjectionMatrix(
        matrix.multiplyMatrices(clip.camera.projectionMatrix, clip.camera.matrixWorldInverse),
      )
      for (const bank of banks) fillBank(bank, origin)
      upload(origin)
      used = 0
      for (const root of groups) {
        if (!root.visible) continue
        root.updateWorldMatrix(true, true)
        root.traverseVisible(direct)
      }
      for (let i = used; i < fixed.length; i++) fixed[i].visible = false
      const saved = renderer.getRenderTarget()
      const { autoUpdate, needsUpdate } = renderer.shadowMap
      renderer.shadowMap.autoUpdate = false
      renderer.shadowMap.needsUpdate = false
      try {
        renderer.setRenderTarget(target)
        renderer.render(lightingScene, clip.camera)
      } finally {
        renderer.setRenderTarget(saved)
        renderer.shadowMap.autoUpdate = autoUpdate
        renderer.shadowMap.needsUpdate = needsUpdate
      }
    }
    clip.retarget(origin, uniforms.countryMatrix.value)
  }
  return {
    update,
    uniforms,
    lamps,
    clip,
    lightingScene,
    dispose() {
      for (const { node } of sets.values()) node?.dispose()
      target.dispose()
      opaque.dispose()
    },
  }
}
