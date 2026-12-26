import { T } from './space.js'

// Source pixels are shared even when two surfaces need independent UVs.
// Only textures explicitly labelled albedo are decoded from sRGB.
const originals = new Map()
const samplers = new Map()
const pending = new Map()
let catalog
export function installAssets(files) {
  catalog = files
}
export function assetFile(key) {
  const url = catalog?.[key]
  if (!url) throw Error('Missing embedded asset ' + key)
  return url
}
export function assetList() {
  return Object.keys(catalog || {})
}
export function hasImage(key) {
  return originals.has(key)
}
export async function decode(key) {
  if (originals.has(key)) return originals.get(key)
  if (pending.has(key)) return pending.get(key)
  const promise = (async () => {
    const image = new Image()
    image.decoding = 'async'
    image.src = assetFile(key)
    await image.decode()
    const t = new T.Texture(image)
    t.flipY = false
    t.name = key
    originals.set(key, t)
    pending.delete(key)
    return t
  })()
  pending.set(key, promise)
  return promise
}
export async function warmTextures(keys, notify = () => {}) {
  let done = 0
  await Promise.all(keys.map((k) => decode(k).then(() => notify(++done, keys.length))))
}
export function imageMap(name, repeat = [1, 1], options = {}) {
  const { srgb = false, clampU = false, clampV = false, anisotropy = 12 } = options
  if (!catalog) return null // Pure geometry also runs in Node.
  const key = [name, ...repeat, srgb, clampU, clampV, anisotropy].join('/')
  if (samplers.has(key)) return samplers.get(key)
  const source = originals.get(name)
  if (!source) throw Error('Image is not decoded ' + name)
  const tex = source.clone()
  tex.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace
  tex.wrapS = clampU ? T.ClampToEdgeWrapping : T.RepeatWrapping
  tex.wrapT = clampV ? T.ClampToEdgeWrapping : T.RepeatWrapping
  tex.repeat.set(...repeat)
  tex.anisotropy = anisotropy
  tex.needsUpdate = true
  samplers.set(key, tex)
  return tex
}
export function unpin(name) {
  for (const [key, tex] of samplers) {
    if (key.startsWith(name + '/')) {
      tex.dispose()
      samplers.delete(key)
    }
  }
  const base = originals.get(name)
  if (base) base.dispose()
  originals.delete(name)
}
