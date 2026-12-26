import { rank, MAX_SCORE } from './flight/course.js'
import { routes, LEG, total } from './routes.js'
import cards from './atlas.json' with { type: 'json' }

async function decode(url) {
  const img = new Image()
  img.src = url
  await img.decode()
  return img
}

// A local print layout, built from the same scenery as the atlas. No web fonts or remote textures.
export async function passport(trip, airBanner) {
  const paper = document.createElement('canvas')
  paper.width = 1800
  paper.height = 2546
  const g = paper.getContext('2d')
  const [hero, ...scenes] = await Promise.all([
    decode(airBanner || getComputedStyle(document.querySelector('#cover')).backgroundImage.slice(5, -2)),
    ...cards.map(decode),
    document.fonts.load('72px Ride'),
  ])
  const flight = !!airBanner
  const golden = trip.records.filter((v) => rank(v) === 3).length
  const count = flight ? trip.records.filter((v) => rank(v) > 0).length : Math.floor(trip.progress / LEG)
  const points = trip.records.reduce((sum, n) => sum + n, 0)
  const stars = trip.records.reduce((sum, n) => sum + rank(n), 0)
  const ink = '#123550',
    orange = '#f25428',
    cream = '#fff9e9'
  function text(value, x, y, font, color = ink, align = 'left') {
    g.font = font
    g.fillStyle = color
    g.textAlign = align
    g.fillText(value, x, y)
  }
  function shape(x, y, w, h, r, c) {
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    if (c) {
      g.fillStyle = c
      g.fill()
    }
  }
  function photo(img, x, y, w, h, r = 18) {
    g.save()
    shape(x, y, w, h, r)
    g.clip()
    const k = Math.max(w / img.width, h / img.height)
    g.drawImage(
      img,
      x + (w - k * img.width) / 2,
      y + (h - k * img.height) / 2,
      k * img.width,
      k * img.height,
    )
    g.restore()
  }
  g.fillStyle = cream
  g.fillRect(0, 0, 1800, 2546)
  for (let i = 0; i < 60; i++) {
    g.fillStyle = i % 2 ? orange : ink
    g.fillRect(i * 30, 0, 18, 12)
    g.fillRect(i * 30, 2534, 18, 12)
  }
  // Header uses the original brand font. The right half is a full view of the rider.
  photo(hero, 789, 60, 943, 530, 32)
  text('Pelican', 73, 189, '114px Ride')
  text(flight ? '飞行日志' : '环岛邮记', 81, 277, 'bold 64px sans-serif')
  text(
    flight ? 'AIR MAIL   /   FLIGHT RECORD' : 'COASTAL MAIL   /   TRAVEL LOG',
    85,
    338,
    'bold 27px sans-serif',
    orange,
  )
  text(flight ? points + ' pts' : (trip.progress / 1000).toFixed(2) + ' km', 79, 468, '82px Ride')
  text(
    flight
      ? count + ' 站获奖     ' + golden + ' 枚金翼     ' + stars + ' 颗星'
      : count +
          ' 站送达     ' +
          trip.count +
          ' 枚邮戳     ' +
          trip.portraits.filter(Boolean).length +
          ' 张合影',
    85,
    540,
    'bold 32px sans-serif',
  )
  shape(78, 625, 1644, 12, 6, '#eddcc1')
  const completion = flight ? points / (routes.length * MAX_SCORE) : trip.progress / total
  if (completion > 0) shape(78, 625, Math.max(12, 1644 * completion), 12, 6, orange)
  for (const a of routes) {
    const x = 78 + (a.i % 4) * 416,
      y = 684 + Math.floor(a.i / 4) * 279
    const level = rank(trip.records[a.i])
    const done = flight ? level > 0 : a.i < count
    g.save()
    if (!done) g.globalAlpha = 0.71
    photo(scenes[a.i], x, y, 396, 191)
    g.restore()
    shape(x + 11, y + 11, 69, 43, 22, done ? orange : '#14334ce6')
    text(String(a.i + 1).padStart(2, '0'), x + 45, y + 43, '28px Ride', cream, 'center')
    text(a.name, x + 4, y + 236, 'bold 31px sans-serif')
    if (flight && level > 0) {
      shape(x + 244, y + 11, 136, 43, 20, '#17334bd9')
      text(
        '★'.repeat(level) + '☆'.repeat(3 - level),
        x + 312,
        y + 44,
        '32px sans-serif',
        '#ffca39',
        'center',
      )
    }
    text(
      flight ? trip.records[a.i] + ' pts' : trip.score(a.i) + ' / 8',
      x + 389,
      y + 236,
      'bold 26px sans-serif',
      done ? orange : '#8394a3',
      'right',
    )
  }
  g.fillStyle = '#e6d7c0'
  g.fillRect(78, 2373, 1644, 3)
  text(
    flight
      ? '航空邮路　·　' + count + ' / 24 站获奖'
      : count === 24
        ? '派洛已抵达归航灯塔，24 封信全部送达。'
        : '下一站　' + routes[count].name,
    78,
    2458,
    'bold 36px sans-serif',
  )
  text(
    flight ? 'GOLD   ' + golden + ' / 24' : 'GOLD    ' + trip.gold + ' / 192',
    1721,
    2458,
    '44px Ride',
    orange,
    'right',
  )
  return paper.toDataURL('image/jpeg', 0.945)
}
