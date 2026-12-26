// Signature scarf, scarf shadows and enamel for the bicycle.
export const palettes = [
  ['晴湾红', 0xf4371e, 0xdb2616, 0x009e94],
  ['橘花蜜', 0xff8b08, 0xe45a05, 0x1654ad],
  ['麦田绿', 0x15a86e, 0x0b7556, 0xf49810],
  ['赭石金', 0xffc333, 0xee771c, 0xc84118],
  ['枫糖紫', 0x9648a9, 0x552469, 0x175a65],
  ['樱花粉', 0xff609a, 0xc92c67, 0x648ae4],
  ['冰川蓝', 0x13afeb, 0x1269b3, 0x303b6c],
  ['午夜靛', 0x3847b5, 0x1e225b, 0xef9832],
  ['邮差金', 0xffb91b, 0xd27302, 0xe89715],
]
export const paint = (n) => '#' + n.toString(16).padStart(6, '0')
export function wardrobe(rider) {
  const bindings = new Map()
  rider.traverse((m) => {
    if (!m.isMesh || bindings.has(m.material)) return
    const i = palettes[0].indexOf(m.material.color.getHex())
    if (i > 0) bindings.set(m.material, i)
  })
  let last = -1
  return (i) => {
    if (i === last) return
    for (const [material, slot] of bindings) material.color.set(palettes[i][slot])
    last = i
  }
}
