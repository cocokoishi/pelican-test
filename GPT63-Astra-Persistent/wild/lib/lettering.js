import { T } from './space.js'

const atlas = new Map()
export function illustrated(name, w, h, draw, { srgb = true, repeat = false } = {}) {
  if (typeof document === 'undefined') return null
  if (atlas.has(name)) return atlas.get(name)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  draw(ctx, w, h)
  const tex = new T.CanvasTexture(canvas)
  tex.name = name
  tex.anisotropy = 12
  tex.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace
  tex.wrapS = repeat ? T.RepeatWrapping : T.ClampToEdgeWrapping
  tex.wrapT = T.ClampToEdgeWrapping
  atlas.set(name, tex)
  return tex
}

export function type(
  ctx,
  text,
  x,
  y,
  size,
  color,
  font = 'serif',
  weight = 700,
  spacing = 0,
  maxWidth = Infinity,
) {
  ctx.save()
  ctx.font = weight + ' ' + size + 'px ' + font
  ctx.textBaseline = 'middle'
  ctx.fillStyle = color
  ctx.textAlign = 'left'
  const glyphs = [...text]
  const widths = glyphs.map((v) => ctx.measureText(v).width)
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (glyphs.length - 1)
  const k = Math.min(1, maxWidth / total)
  ctx.translate(x, y)
  ctx.scale(k, 1)
  let left = -total / 2
  glyphs.forEach((g, i) => {
    ctx.fillText(g, left, 0)
    left += widths[i] + spacing
  })
  ctx.restore()
}

export function badge(ctx, x, y, r, color) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = r * 0.049
  ctx.translate(x, y)
  for (const k of [0.94, 0.83]) {
    ctx.beginPath()
    ctx.arc(0, 0, r * k, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.moveTo(-r * 0.51, r * 0.194)
  ctx.lineTo(-r * 0.51, -r * 0.366)
  ctx.lineTo(r * 0.51, -r * 0.366)
  ctx.lineTo(r * 0.51, r * 0.194)
  ctx.closePath()
  ctx.moveTo(-r * 0.51, -r * 0.366)
  ctx.lineTo(0, r * 0.012)
  ctx.lineTo(r * 0.51, -r * 0.366)
  ctx.stroke()
  for (const k of [0, 1]) {
    ctx.beginPath()
    for (let i = 0; i <= 64; i++) {
      const a = i / 64
      const px = (-0.42 + 0.84 * a) * r
      const py = (0.342 + 0.113 * k + 0.033 * Math.sin(a * Math.PI * 4)) * r
      if (!i) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.stroke()
  }
  ctx.restore()
}
