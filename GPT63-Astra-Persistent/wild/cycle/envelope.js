import { T, V, TAU, PI, group, grid, part, seed } from '../lib/space.js'
import { type, badge, illustrated } from '../lib/lettering.js'
import { batch } from '../lib/batch.js'
import { spindleCap, plate, polygon, box } from './machine.js'

function addressed() {
  return illustrated('Addressed airmail', 1536, 903, (ctx, w, h) => {
    const rng = seed(671)
    const paper = ctx.createLinearGradient(0, 0, w * 0.47, h)
    paper.addColorStop(0, '#e7dbc1')
    paper.addColorStop(0.56, '#fff5da')
    paper.addColorStop(1, '#ede0c3')
    ctx.fillStyle = paper
    ctx.fillRect(0, 0, w, h)
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, w, h)
    ctx.rect(32, 32, w - 64, h - 64)
    ctx.clip('evenodd')
    for (let j = -10; j < 42; j++) {
      const a = j * 64
      ctx.fillStyle = j % 2 ? '#a33124' : '#283d53'
      ctx.beginPath()
      ctx.moveTo(a, 0)
      ctx.lineTo(a + 42, 0)
      ctx.lineTo(a - 413, h)
      ctx.lineTo(a - 455, h)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()
    badge(ctx, 119, 125, 57, '#9e5037')
    type(ctx, 'COASTAL  POST', 315, 117, 28, '#62392a', 'serif', 700, 3)
    for (let j = 0; j < 4; j++) {
      ctx.fillStyle = '#766952'
      ctx.fillRect(83, 223 + j * 34, 291 + rng() * 87, 2)
    }
    // Perforated stamp, lighthouse silhouette and a cancellation mark.
    ctx.save()
    ctx.translate(w - 189, 187)
    ctx.fillStyle = '#f9ebcd'
    ctx.fillRect(-109, -129, 218, 258)
    ctx.fillStyle = '#99382d'
    ctx.fillRect(-93, -111, 186, 222)
    ctx.strokeStyle = '#f8e5b1'
    ctx.lineWidth = 6
    ctx.strokeRect(-84, -102, 168, 204)
    ctx.fillStyle = '#f8e5b1'
    ctx.beginPath()
    ctx.moveTo(-21, 42)
    ctx.lineTo(-13, -46)
    ctx.lineTo(13, -46)
    ctx.lineTo(21, 42)
    ctx.fill()
    ctx.fillRect(-19, -39, 38, 10)
    ctx.fillRect(-13, -68, 26, 18)
    ctx.fillRect(-17, -73, 34, 6)
    ctx.fillRect(-56, 45, 112, 5)
    for (const k of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(k * 22, -61)
      ctx.lineTo(k * 64, -71)
      ctx.lineTo(k * 64, -51)
      ctx.fill()
    }
    type(ctx, 'POST  72', 0, 73, 18, '#f8e5b1', 'serif', 700, 3)
    ctx.restore()
    ctx.save()
    ctx.translate(w - 319, 239)
    ctx.rotate(-0.224)
    ctx.globalAlpha = 0.79
    ctx.strokeStyle = '#302f2a'
    ctx.lineWidth = 6
    for (const r of [96, 105]) {
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, TAU)
      ctx.stroke()
    }
    type(ctx, 'TIDAL', 0, -45, 23, '#302f2a', 'serif', 700, 2)
    type(ctx, '07 • 24', 0, 1, 24, '#302f2a', 'monospace', 700, 2)
    for (let k = 0; k < 4; k++) {
      ctx.beginPath()
      for (let i = 0; i < 256; i++) {
        const x = i + 95,
          y = 27 * k - 46 + 10 * Math.sin(0.047 * i)
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
    ctx.restore()
    ctx.fillStyle = '#796c5d'
    for (let i = 0; i < 3; i++) ctx.fillRect(482, 490 + i * 98, 786, 2.1)
    for (let i = 0; i < 66300; i++) {
      ctx.fillStyle = rng() < 0.68 ? 'rgba(71,41,10,.073)' : 'rgba(255,254,236,.117)'
      ctx.fillRect(w * rng(), h * rng(), 1.35 + rng() * 3.7, 0.76 + rng())
    }
  })
}

let printed,
  background,
  addressee = -1
export function addressEnvelope(job) {
  if (!job || !printed?.face.map || job.id === addressee) return
  const ink = printed.face.map
  const sheet = ink.image
  const ctx = sheet.getContext('2d')
  if (!background) {
    background = document.createElement('canvas')
    background.width = sheet.width
    background.height = sheet.height
    background.getContext('2d').drawImage(sheet, 0, 0)
  }
  ctx.drawImage(background, 0, 0)
  ctx.save()
  ctx.translate(557, 443)
  ctx.rotate(-0.029)
  ctx.fillStyle = '#2f3029'
  ctx.font = '700 61px "Astra Serif", "Songti SC", serif'
  ctx.fillText(job.to + ' 收', 0, 0, 624)
  ctx.font = '45px "Astra Serif", "Songti SC", serif'
  ctx.fillText(job.name + ' 邮站', 0, 107, 638)
  ctx.font = 'italic 39px serif'
  ctx.fillText('Coastal Mail  /  ' + String(job.id + 1).padStart(3, '0'), 0, 207)
  ctx.restore()
  ink.needsUpdate = true
  addressee = job.id
}
export function envelope(parent) {
  if (!printed) {
    printed = {
      face: new T.MeshStandardMaterial({ map: addressed(), roughness: 0.787 }),
      paper: new T.MeshStandardMaterial({ color: 0xe6d8bd, roughness: 0.82 }),
      panel: new T.MeshStandardMaterial({ color: 0xf5e7cb, roughness: 0.848 }),
      wax: new T.MeshPhysicalMaterial({ color: 0x922015, roughness: 0.462, clearcoat: 0.417 }),
    }
  }
  const p = printed
  const root = group(parent, 'Airmail envelope')
  const w = 0.184,
    h = 0.108
  box(root, 'Folded envelope', p.paper, 0, 0, 0, w, h, 0.0027, 0.00076, 1)
  const face = grid(
    (u, v) => V((u - 0.5) * w, (v - 0.5) * h, 0.00139 + 0.00053 * Math.sin(u * PI) * Math.sin(v * PI)),
    11,
    7,
  )
  part(root, 'Airmail face', face, p.face)
  const back = polygon([
    [-0.091, 0.053],
    [0.091, 0.053],
    [0.002, -0.007],
    [-0.002, -0.007],
  ])
  plate(root, 'Letter flap', p.panel, back, 0.000841, -0.00151, 0.00033, 1)
  spindleCap(root, 'Wax seal', p.wax, 0, -0.006, -0.0021, 0.01167, 0.00216, 49, 0.00058)
  spindleCap(root, 'Wax impression', p.wax, 0, -0.006, -0.00326, 0.00814, 0.00052, 31, 0.00016)
  batch(root)
  return root
}
