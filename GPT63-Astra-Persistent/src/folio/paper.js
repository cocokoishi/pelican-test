import { stars } from '../ridge/score.js'
import photos from '../encounters/stills.json' with { type: 'json' }
import { stories } from '../encounters/schedule.js'
import { LEG, routes, regions } from '../routes.js'
import { pilots } from '../pilots.js'
import { rank } from '../flight/course.js'

export const W = 1200,
  H = 1500
const ink = '#143954',
  red = '#e64f27',
  gold = '#fcc956',
  ivory = '#fff8e5',
  quiet = '#5a706f'
const blue = '#164861'
const paints = ['#098e96', '#db6530', '#62832e', '#b1502e', '#a73927', '#c34973', '#206b98', '#454a94']
const sans = '"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif'
const serif = '"Songti SC","Noto Serif CJK SC",SimSun,' + sans
const num = (i) => String(i).padStart(2, '0')
const tau = 2 * Math.PI

function paper(width = W, height = H) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const c = canvas.getContext('2d', { alpha: false })
  c.imageSmoothingQuality = 'high'
  return c
}
function line(c, x, y, u, v, color = ink, stroke = 2) {
  c.strokeStyle = color
  c.lineWidth = stroke
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(u, v)
  c.stroke()
}
function label(c, text, x, y, size, color = ink, align = 'left', family = sans, weight = 700) {
  c.textAlign = align
  c.textBaseline = 'alphabetic'
  c.font = weight + ' ' + size + 'px ' + family
  c.fillStyle = color
  c.fillText(text, x, y)
}
function latin(c, text, x, y, size, color = ink, align = 'left') {
  label(c, text, x, y, size, color, align, 'Ride, sans-serif', 900)
}
function paragraph(c, text, x, y, w, font, spacing, color = ink) {
  c.font = '500 ' + font + 'px ' + serif
  c.fillStyle = color
  c.textAlign = 'left'
  c.textBaseline = 'alphabetic'
  let row = ''
  for (const ch of text) {
    if (c.measureText(row + ch).width > w && !/[，。、！？”]/.test(ch)) {
      c.fillText(row, x, y)
      y += spacing
      row = ''
    }
    row += ch
  }
  c.fillText(row, x, y)
  return y
}
function circle(c, x, y, r, fill, stroke, width = 2) {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = width
    c.stroke()
  }
}
function rect(c, x, y, w, h, color) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
function photograph(c, img, x, y, w, h, focus = 0.5) {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight)
  const a = w / scale,
    b = h / scale
  c.drawImage(img, (img.naturalWidth - a) * focus, (img.naturalHeight - b) * 0.5, a, b, x, y, w, h)
}
async function decode(url) {
  const img = new Image()
  img.src = url
  try {
    await img.decode()
    return img
  } catch {
    return null
  }
}
function grain(c) {
  // Quiet grain and an inset rule keep the ink legible at thumbnail size.
  let seed = 56041
  const rnd = () => {
    seed = (seed * 48271) % 2147483647
    return seed / 2147483647
  }
  for (let j = 0; j < 6300; j++) {
    rect(c, rnd() * W, rnd() * H, 1 + 2 * rnd(), 1 + 2 * rnd(), j % 2 ? '#80531010' : '#ffffff2d')
  }
}
function base(c, n, accent) {
  const fill = c.createLinearGradient(0, 0, W, H)
  fill.addColorStop(0, '#fffbed')
  fill.addColorStop(0.824, '#fff8e7')
  fill.addColorStop(1, '#efe2c9')
  rect(c, 0, 0, W, H, fill)
  grain(c)
  line(c, 87, 1391, 1113, 1391, '#a7b4aa', 2.1)
  latin(c, 'PELICAN   /   POSTAL SERVICE', 89, 1447, 26, quiet)
  latin(c, num(n), 1110, 1448, 32, accent, 'right')
}
function sun(c, x, y, r, color) {
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 12
    line(
      c,
      x + r * 0.79 * Math.cos(a),
      y + r * 0.79 * Math.sin(a),
      x + r * Math.cos(a),
      y + r * Math.sin(a),
      color,
      r * 0.059,
    )
  }
  circle(c, x, y, r * 0.581, color)
}
function mark(c, x, y, size, color, text, number) {
  c.save()
  c.translate(x, y)
  c.rotate(-0.226)
  c.scale(size / 120, size / 120)
  circle(c, 0, 0, 115, null, color, 5)
  circle(c, 0, 0, 101, null, color, 2)
  for (let i = 0; i < 36; i++) {
    const a = (tau * i) / 36
    circle(c, 108 * Math.cos(a), 108 * Math.sin(a), 2.3, color)
  }
  for (let side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      c.beginPath()
      c.lineWidth = 4
      c.strokeStyle = color
      c.moveTo(side * 115, i * 19 - 18)
      c.bezierCurveTo(side * 155, i * 19 + 7, side * 173, i * 19 - 46, side * 222, i * 19 - 15)
      c.stroke()
    }
  }
  label(c, text, 0, -11, 31, color, 'center')
  line(c, -75, 3, 75, 3, color, 3)
  latin(c, number, 0, 49, 40, color, 'center')
  c.restore()
}
function backing(c) {
  const grad = c.createLinearGradient(0, 0, W, H)
  grad.addColorStop(0, '#24596c')
  grad.addColorStop(0.51, '#0e344d')
  grad.addColorStop(1, '#0b273c')
  rect(c, 0, 0, W, H, grad)
  const weave = '#aaddff0a'
  for (let x = 0; x < W; x += 5) rect(c, x, 0, 2, H, weave)
  for (let y = 0; y < H; y += 5) rect(c, 0, y, W, 1.4, weave)
  for (const q of [53, 68]) {
    c.lineWidth = q === 53 ? 6 : 2
    c.strokeStyle = gold
    c.strokeRect(q, q, W - 2 * q, H - 2 * q)
  }
  for (let x of [68, W - 68])
    for (let y of [68, H - 68]) {
      circle(c, x, y, 18, ink, gold, 3)
      circle(c, x, y, 8, gold)
    }
  for (let j = 0; j < 14; j++) {
    const offset = 1160 + j * 21
    c.beginPath()
    c.moveTo(74, offset - 57)
    c.bezierCurveTo(413, offset - 406, 750, offset + 66, 1127, offset - 304)
    c.strokeStyle = '#83d2cf2d'
    c.lineWidth = 2
    c.stroke()
  }
}
function cover(c, img) {
  backing(c)
  latin(c, 'THE   COASTAL   MAIL', 600, 168, 39, gold, 'center')
  for (let x of [216, 984]) sun(c, x, 151, 42, gold)
  latin(c, 'Pelican', 578, 364, 213, ivory, 'center')
  const x = 600,
    y = 784,
    r = 345
  circle(c, x, y, r + 41, blue, gold, 6)
  circle(c, x, y, r + 23, null, gold, 3)
  circle(c, x, y, r + 6, gold)
  if (img) {
    c.save()
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.clip()
    photograph(c, img, x - r, y - r, r * 2, r * 2, 0.731)
    c.restore()
  }
  for (let j = 0; j < 40; j++) {
    const a = (j * tau) / 40
    circle(c, x + (r + 32) * Math.cos(a), y + (r + 32) * Math.sin(a), 4, gold)
  }
  label(c, '鹈 鹕 环 岛 邮 记', 600, 1284, 79, ivory, 'center', serif)
  latin(c, '69.12  KM     /     24  LETTERS', 600, 1370, 37, gold, 'center')
}
function finish(c, trip) {
  backing(c)
  latin(c, 'PELICAN   /   24', 600, 226, 63, gold, 'center')
  label(
    c,
    trip.progress >= LEG * 24 ? '欢迎回家，派洛' : '写在旅程中',
    600,
    426,
    93,
    ivory,
    'center',
    serif,
  )
  const data = [
    ['骑行里程', (trip.progress / 1000).toFixed(2) + ' km'],
    ['已寄信件', Math.floor(trip.progress / LEG) + ' / 24'],
    ['同行邮戳', trip.count + ' / 192'],
    ['珍藏金戳', trip.gold + ' / 192'],
    ['旅伴合影', trip.portraits.filter(Boolean).length + ' / 24'],
    ['飞行金翼', trip.records.filter((v) => rank(v) === 3).length + ' / 24'],
    ['越野三星', trip.ridges.filter((v) => stars(v) === 3).length + ' / 24'],
  ]
  data.forEach(([title, value], i) => {
    const y = 556 + i * 85
    line(c, 228, y + 26, 972, y + 26, '#f9cd764b', 2)
    label(c, title, 229, y, 42, ivory)
    latin(c, value, 972, y, 52, gold, 'right')
  })
  mark(c, 600, 1262, 116, gold, '环岛邮局', 'MAIL')
}
function view(c, i, img) {
  const route = routes[i],
    color = paints[route.region],
    story = stories[i]
  base(c, 2 * i + 1, color)
  latin(c, num(i + 1), 83, 215, 156, color)
  label(c, route.name, 324, 192, 82, ink, 'left', serif)
  label(c, regions[route.region].name, 328, 261, 38, quiet)
  latin(c, ((i + 1) * 2.88).toFixed(2) + ' KM', 1110, 262, 38, color, 'right')
  c.save()
  c.shadowColor = '#46290e45'
  c.shadowBlur = 23
  c.shadowOffsetY = 12
  rect(c, 74, 322, 1052, 683, '#fffffb')
  c.restore()
  if (img) photograph(c, img, 93, 341, 1014, 608)
  for (const s of [-1, 1]) {
    c.save()
    c.translate(600 + 478 * s, 344)
    c.rotate(s * 0.586)
    rect(c, -118, -34, 236, 68, '#f6d798b8')
    c.restore()
  }
  for (let a = 0; a < 8; a++) circle(c, 126 + 43 * a, 976, 8, a <= route.region ? color : '#d8ded9')
  latin(c, 'PICTURE  /  ' + num(i + 1), 1084, 984, 24, quiet, 'right')
  rect(c, 88, 1084, 13, 58, color)
  label(c, story.name, 133, 1140, 60, color)
  paragraph(c, story.note, 88, 1238, 1001, 42, 69)
}
function envelope(c, i) {
  const accent = paints[routes[i].region]
  c.save()
  c.translate(600, 688)
  c.rotate(-0.059)
  c.shadowColor = '#1a1e343d'
  c.shadowBlur = 39
  c.shadowOffsetY = 17
  rect(c, -459, -294, 918, 588, '#f4deaf')
  c.shadowColor = 'transparent'
  for (const s of [-1, 1]) line(c, 0, 6, s * 453, 287, '#b9965e', 3)
  c.beginPath()
  c.moveTo(-459, -294)
  c.lineTo(0, 47)
  c.lineTo(459, -294)
  c.closePath()
  c.fillStyle = '#fff1c9'
  c.fill()
  c.beginPath()
  c.moveTo(-457, -293)
  c.lineTo(0, 47)
  c.lineTo(457, -293)
  c.lineWidth = 6
  c.strokeStyle = '#bd915c'
  c.stroke()
  circle(c, 0, 48, 88, '#82341e')
  circle(c, 0, 41, 88, red, '#bd3115', 4)
  circle(c, 0, 41, 67, null, '#fcad65', 3)
  latin(c, 'P', -6, 70, 88, ivory, 'center')
  for (const s of [-1, 1]) {
    for (let k = 0; k < 24; k++) {
      c.save()
      c.translate(-438 + k * 38, 274 * s)
      c.rotate(0.41)
      rect(c, -8, -15, 16, 30, k % 2 ? red : accent)
      c.restore()
    }
  }
  c.restore()
}
function seals(c, i, trip) {
  const color = paints[routes[i].region]
  line(c, 90, 1127, 1110, 1127, '#c3c7b3', 2)
  label(c, '同行邮戳', 91, 1203, 37, quiet)
  const trail = trip.ridges[i]
  if (trail) label(c, '越野最佳 ' + trail + ' 分', 666, 1203, 33, quiet, 'right')
  const best = trip.records[i]
  label(c, best ? '飞邮最佳 ' + best + ' 分' : '飞邮尚无纪录', 1110, 1203, 33, quiet, 'right')
  for (let j = 0; j < 8; j++) {
    const n = trip.medal(i * 8 + j),
      x = 151 + j * 128
    if (n) {
      circle(c, x, 1300, 52, n === 2 ? '#de6b14' : color)
      sun(c, x, 1300, 41, n === 2 ? '#fff0a2' : ivory)
    } else {
      c.setLineDash([7, 10])
      circle(c, x, 1300, 49, null, '#bbc2ad', 4)
      c.setLineDash([])
      latin(c, num(j + 1), x, 1312, 33, '#899791', 'center')
    }
  }
}
function letter(c, i, trip, img) {
  const route = routes[i],
    delivered = trip.progress >= (i + 1) * LEG
  const color = paints[route.region]
  base(c, 2 * i + 2, color)
  for (let j = 0; j < 31; j++) {
    c.save()
    c.translate(106 + j * 33, 100)
    c.rotate(0.53)
    rect(c, -8, -22, 16, 44, j % 2 ? red : blue)
    c.restore()
  }
  label(c, '致　' + route.to, 90, 252, 62, ink, 'left', serif)
  if (delivered) {
    for (let j = 0; j < 4; j++) line(c, 89, 401 + 91 * j, 1111, 401 + 91 * j, '#bacbc3', 2)
    paragraph(c, route.letter, 90, 377, 1005, 46, 91)
    if (img) {
      c.save()
      c.translate(337, 886)
      c.rotate(0.045)
      c.shadowColor = '#4f372743'
      c.shadowOffsetY = 9
      c.shadowBlur = 25
      rect(c, -231, -174, 462, 348, '#ffffff')
      c.shadowColor = 'transparent'
      photograph(c, img, -216, -159, 432, 259)
      label(c, '和' + pilots[route.region][1] + '同行', 0, 150, 29, color, 'center')
      c.restore()
    } else mark(c, 372, 897, 131, color, regions[route.region].badge + '邮局', num(i + 1))
    label(c, '骑车的派洛', 1092, 892, 52, ink, 'right', serif)
    latin(c, 'Pelican', 1090, 998, 83, red, 'right')
  } else {
    envelope(c, i)
    const left = ((i + 1) * LEG - trip.progress) / 1000
    label(
      c,
      left < 0.01 ? '即将送达' : '还有 ' + left.toFixed(2) + ' 公里送达',
      600,
      1074,
      39,
      quiet,
      'center',
    )
  }
  seals(c, i, trip)
}
export async function page(face, trip) {
  const c = paper()
  if (face === 0) cover(c, await decode(photos[0]))
  else if (face === 49) finish(c, trip)
  else {
    const i = Math.floor((face - 1) * 0.5)
    if (face % 2) view(c, i, await decode(photos[i]))
    else letter(c, i, trip, trip.portraits[i] ? await decode(trip.portraits[i]) : null)
  }
  return c.canvas
}
export async function flatSpread(index, trip) {
  if (index === 0 || index === 25) return page(index === 0 ? 0 : 49, trip)
  const c = paper(2 * W)
  c.drawImage(await page(index * 2 - 1, trip), 0, 0)
  c.drawImage(await page(index * 2, trip), W, 0)
  const seam = c.createLinearGradient(W - 65, 0, W + 65, 0)
  seam.addColorStop(0, '#5e361800')
  seam.addColorStop(0.5, '#5e361830')
  seam.addColorStop(1, '#5e361800')
  rect(c, W - 65, 0, 130, H, seam)
  return c.canvas
}
