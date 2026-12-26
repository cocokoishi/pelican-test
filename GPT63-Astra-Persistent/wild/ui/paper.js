import { districts, routes, number, perRoute, total, addresses, LEG } from '../trail/atlas.js'
import { seal } from './marks.js'
import { icon } from './icons.js'

const weather = {
  surf: '海风',
  shore: '晴日',
  overcast: '阴天',
  amber: '夕阳',
  morning: '晨曦',
  dusk: '暮色',
  stars: '星夜',
}
const km = (n) => (n * 0.001).toFixed(2)
const label = (n, N) => n + ' / ' + N
const issue = (i) => number(i + 1)
const areaColors = ['#2b5b62', '#166854', '#85572d', '#a45127', '#555b37', '#7b454b', '#425973', '#3d4650']
const list = (s) => s.join('')
const shortcut = (act, text, before = '') =>
  '<button class="secondary" data-act="' + act + '">' + (before ? icon(before) : '') + text + '</button>'

// Coast survey. The engraved route is schematic, its call numbers correspond
// to actual measured distances on the ride. The cursor moves between stations.
const stops = [
  [20, 28],
  [27, 18],
  [37, 14],
  [45, 19],
  [53, 16],
  [61, 11],
  [71, 16],
  [79, 23],
  [87, 28],
  [85, 39],
  [90, 49],
  [83, 57],
  [81, 68],
  [72, 72],
  [66, 82],
  [56, 87],
  [48, 79],
  [39, 82],
  [31, 89],
  [22, 82],
  [18, 70],
  [10, 61],
  [13, 50],
  [11, 38],
]
function coast(factor, divisions = 13, noise = 0) {
  const pts = []
  for (let i = 0; i < stops.length; i++) {
    const [x, y] = stops[i]
    const [a, b] = stops[(i + 1) % stops.length]
    for (let j = 0; j < divisions; j++) {
      const p = j / divisions,
        clock = i * divisions + j
      const n =
        noise *
        (0.58 * Math.sin(0.38 * clock) +
          0.24 * Math.sin(1.12 * clock) +
          0.123 * Math.cos(4 * clock) +
          0.065 * Math.sin(14.3 * clock))
      const dx = 50 + (x * (1 - p) + a * p - 50) * (factor + n)
      const dy = 50 + (y * (1 - p) + b * p - 50) * (factor + n)
      pts.push((dx * 4).toFixed(1) + ',' + (dy * 3.123).toFixed(1))
    }
  }
  return 'M' + pts.join('L') + 'Z'
}
function engraveMap(book, active) {
  const grid = list(
    Array.from({ length: 16 }, (_, i) => '<path d="M' + i * 27 + ' 0v320M0 ' + i * 27 + 'h400"/>'),
  )
  const dots = list(
    stops.map(([x, y], i) => {
      const done = book.stampCount(i) === perRoute
      return (
        '<button data-place="' +
        i +
        '" class="harbor ' +
        (done ? 'complete' : '') +
        '" style="left:' +
        x +
        '%;top:' +
        y +
        '%" title="' +
        routes[i].name +
        '" aria-label="' +
        routes[i].name +
        '">' +
        issue(i) +
        '</button>'
      )
    }),
  )
  const lines = list([1.115, 1.16, 1.215].map((f) => '<path d="' + coast(f, 15, 0.05) + '"/>'))
  const folds = list([0.85, 0.76, 0.69, 0.58].map((f) => '<path d="' + coast(f, 17, 0.133) + '"/>'))
  return (
    '<div id="map" aria-label="环岛邮路示意图"><svg aria-hidden="true" viewBox="0 0 400 312.3"><g stroke="#658288" stroke-width=".4" opacity=".38">' +
    grid +
    '</g><g fill="none" stroke="#51838a" stroke-width=".6" opacity=".45">' +
    lines +
    '</g><path d="' +
    coast(1.072, 15, 0.051) +
    '" fill="#eee2c3" stroke="#567e79" stroke-width="1"/><g fill="none" stroke="#766d4b" opacity=".29" stroke-width=".82">' +
    folds +
    '</g><path d="' +
    coast(0.52, 16, 0.141) +
    '" fill="#ece0bf"/><path d="' +
    coast(1, 1) +
    '" fill="none" stroke="#a74229" stroke-width="1.5" stroke-dasharray="4 3" /><g fill="#575b46" text-anchor="middle" font-family="Astra Serif,serif"><text font-size="14" letter-spacing="5" x="200" y="146">环岛邮路</text><text x="200" y="168" font-family="Georgia,serif" font-size="12" letter-spacing="1">' +
    km(total) +
    ' km</text></g><path d="M30 17v40m-9-20h18M23 50l7-33 7 33-7-11z" stroke="#416262" fill="none" stroke-width="1.3"/><text x="30" y="13" text-anchor="middle" fill="#45635c" font-family="Georgia,serif" font-size="10">N</text></svg>' +
    dots +
    '<i id="you" style="left:' +
    stops[active][0] +
    '%;top:' +
    stops[active][1] +
    '%" aria-hidden="true"></i></div>'
  )
}
function routeInfo(book, i) {
  const route = routes[i]
  const count = book.stampCount(i)
  const marked = list(
    route.stops.map((place, j) => {
      const id = i * perRoute + j
      const lid = book.express.has(id) ? 'express' : book.sent.has(id) ? 'done' : ''
      const name = lid === 'express' ? '金印' : lid === 'done' ? '已送达' : '待送达'
      return (
        '<span class="' +
        lid +
        '" title="' +
        name +
        '">' +
        (lid ? icon('check') : '<b>' + number(j + 1) + '</b>') +
        place +
        '</span>'
      )
    }),
  )
  const resume = count > 0 || book.km[i] > 0
  const verb = count === perRoute ? '重走本段' : resume ? '继续本段' : '从这里出发'
  return (
    '<div class="section-head"><h3>' +
    route.name +
    '</h3><small>' +
    issue(i) +
    ' · ' +
    weather[route.sky] +
    ' · ' +
    km(LEG) +
    ' km</small></div><div class="itinerary">' +
    marked +
    '</div><div class="route-choices"><button class="ink" data-sail="' +
    i +
    '">' +
    verb +
    icon('arrow') +
    '</button>' +
    (resume && count !== perRoute ? '<button data-sail="' + i + '" data-again="true">重走</button>' : '') +
    '</div>'
  )
}
function directory(book, active) {
  return list(
    districts.map((d) => {
      const rows = list(
        routes
          .filter((a) => a.region === d.id)
          .map((r) => {
            const n = book.stampCount(r.i)
            return (
              '<button class="route-row" data-place="' +
              r.i +
              '"><span class="ticket">' +
              issue(r.i) +
              '</span><b>' +
              r.name +
              '</b><span class="mood">' +
              weather[r.sky] +
              '</span><small>' +
              (n === perRoute ? icon('check') : label(n, perRoute)) +
              '</small></button>'
            )
          }),
      )
      return (
        '<section><h3 style="--coast:' +
        areaColors[d.id] +
        '">' +
        d.name +
        (d.id === routes[active].region ? '<em>当前海岸</em>' : '') +
        '</h3>' +
        rows +
        '</section>'
      )
    }),
  )
}
function letterShelf(book) {
  return list(
    routes.map(({ i, name, title }) => {
      const opened = book.opened.has(i),
        exists = book.letterAvailable(i)
      return (
        '<button class="letter-row ' +
        (exists ? 'ready' : 'unreadable') +
        '" data-page="' +
        i +
        '"><span class="ticket">' +
        issue(i) +
        '</span><span><b>' +
        (exists ? title : name) +
        '</b><small>' +
        (exists ? name : '等待投递') +
        '</small></span>' +
        (!exists ? icon('lock') : opened ? icon('envelope') : '<em>新</em>') +
        '</button>'
      )
    }),
  )
}
function message(book, i) {
  const route = routes[i]
  const mailed = book.letterAvailable(i)
  const print = seal(route)
  const nav =
    '<div class="pager"><button data-page="' +
    ((i + routes.length - 1) % routes.length) +
    '" title="上一封">' +
    icon('back') +
    '上一封</button><span>' +
    label(issue(i), routes.length) +
    '</span><button data-page="' +
    ((i + 1) % routes.length) +
    '" title="下一封">下一封' +
    icon('arrow') +
    '</button></div>'
  if (!mailed) {
    return (
      '<div class="pending">' +
      print +
      '<h3>' +
      route.name +
      '</h3><p>把信送到' +
      route.name +
      '，<br>就能读到' +
      route.to +
      '的回信。</p><button class="ink" data-map="' +
      i +
      '">查看邮路' +
      icon('arrow') +
      '</button></div>' +
      nav
    )
  }
  return (
    '<article class="parchment"><div class="postcard"><small>寄给七十二号邮差</small><h3>' +
    route.title +
    '</h3>' +
    print +
    '</div>' +
    list(route.letter.split('\n\n').map((p) => '<p>' + p + '</p>')) +
    '<p class="sign">' +
    route.to +
    '<br><small>' +
    route.area.name +
    ' · ' +
    route.name +
    '</small></p></article>' +
    nav
  )
}
const combos = [
  ['空格 / 回车', '开始、投递或继续'],
  ['W / S', '按住加速或刹车'],
  ['A / D', '调整左右位置'],
  ['B', '拨响车铃'],
  ['C / 1–7', '切换镜头'],
  ['双击画面', '恢复跟拍'],
  ['拖动 / 滚轮', '环视或缩放'],
  ['右键拖动', '平移取景'],
  ['T', '切换自动投递'],
  ['P', '定格拍照'],
  ['J / N', '邮路图或回信册'],
  ['H', '隐藏或显示界面'],
  ['M / F', '声音或全屏'],
  ['Esc / ?', '暂停返回或查看玩法'],
]
function instructions(book) {
  const controls = list(
    combos.map(([key, action]) => '<div><dt><kbd>' + key + '</kbd></dt><dd>' + action + '</dd></div>'),
  )
  const save = book.canSave
    ? '进度保存在当前浏览器。换电脑或移动 HTML 前，请先导出。'
    : '浏览器未允许本地存档。关闭页面前，请先导出。'
  return (
    '<section class="guide"><div class="steps"><div><b>01</b><p><strong>出发</strong>点「开始送信」，邮车会自己沿路骑行。先找到晴湾灯塔的红邮筒。</p></div><div><b>02</b><p><strong>投递</strong>剩下 17 米时，按空格或点「投递」。错过时机也没关系，邮车会停下等你。距邮筒 3 到 8 米时投递，可以盖上金印。</p></div><div><b>03</b><p><strong>拆回信</strong>每段有八处投递点，其中一处会收到回信。打开回信册读信，再去下一站。想只看风景，打开「自动投递」。</p></div></div><h3>环岛旅行</h3><p>全程 ' +
    km(total) +
    ' 公里，共 ' +
    routes.length +
    ' 段，' +
    addresses.length +
    ' 封待投信件。邮路图可随时选段，中途离开会保留已送的信。触屏可拖动环视、双指缩放、长按加速或刹车。</p><h3>快捷键</h3><dl class="keys">' +
    controls +
    '</dl><h3>保存进度</h3><p>' +
    save +
    ' 导入时会合并邮戳和最佳成绩。</p><div class="files">' +
    shortcut('export', '导出进度', 'download') +
    shortcut('import', '导入进度', 'upload') +
    '</div><p role="status" id="saveStatus"></p></section>'
  )
}

export function paper(book, game, { travel, onChange }) {
  const dialog = document.getElementById('paper')
  const contents = document.getElementById('contents')
  const title = document.getElementById('sectionTitle')
  const counter = document.getElementById('counter')
  let current = -1
  function activate(index, update = true) {
    if (!routes[index]) return
    current = index
    const chart = dialog.dataset.kind === 'chart'
    if (chart) {
      contents.querySelector('#choice').innerHTML = routeInfo(book, index)
    } else {
      if (book.read(index)) {
        const row = contents.querySelector('[data-page="' + index + '"]')
        if (row?.querySelector('em')) row.querySelector('em').outerHTML = icon('envelope')
      }
      const reader = contents.querySelector('#reader')
      reader.innerHTML = message(book, index)
      reader.scrollTop = 0
    }
    const data = chart ? 'place' : 'page'
    for (const b of dialog.querySelectorAll('button[data-' + data + ']')) {
      b.setAttribute('aria-pressed', String(Number(b.dataset[data]) === index))
    }
    if (update) {
      const row = contents.querySelector(
        '.' + (chart ? 'route' : 'letter') + '-row[data-' + data + '="' + index + '"]',
      )
      row?.scrollIntoView({ behavior: 'instant', block: 'nearest', inline: 'nearest' })
    }
    onChange()
  }
  function open(kind, i) {
    if (!dialog.open) dialog.showModal()
    dialog.dataset.kind = kind
    const active = game.state.route.i
    if (kind === 'chart') {
      title.textContent = '邮路图'
      counter.textContent =
        '已投递 ' + label(book.sent.size, addresses.length) + '　金印 ' + book.express.size
      contents.innerHTML =
        '<div id="map-card">' +
        engraveMap(book, active) +
        '<div id="choice"></div></div><section id="list" aria-label="选择路段">' +
        directory(book, active) +
        '</section>'
      activate(i ?? active)
    } else if (kind === 'book') {
      title.textContent = '回信册'
      counter.textContent = '已收到 ' + label(book.letterCount(), routes.length)
      contents.innerHTML =
        '<aside id="shelf" aria-label="回信目录">' + letterShelf(book) + '</aside><div id="reader"></div>'
      const first = routes.find((r) => book.letterAvailable(r.i) && !book.opened.has(r.i))
      activate(
        i ??
          first?.i ??
          (book.letterAvailable(active)
            ? active
            : (routes.find((r) => book.letterAvailable(r.i))?.i ?? active)),
      )
    } else {
      title.textContent = '怎么玩'
      counter.textContent = '鹈鹕邮差'
      contents.innerHTML = instructions(book)
      contents.scrollTop = 0
      onChange()
    }
  }
  function close() {
    if (!dialog.open) return
    dialog.close()
    onChange()
  }
  function key(key) {
    if (!dialog.open) return false
    if (key === 'Escape') {
      close()
      return true
    }
    const kind = dialog.dataset.kind
    if (kind === 'help') return false
    const dir = key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0
    if (!dir) return false
    activate((current + routes.length + dir) % routes.length)
    return true
  }
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault()
    close()
  })
  dialog.addEventListener('click', (event) => {
    const hit = event.target.closest('button')
    if (!hit) {
      if (event.target === dialog) {
        const box = dialog.getBoundingClientRect()
        const { clientX: x, clientY: y } = event
        if (x < box.left || x > box.right || y < box.top || y > box.bottom) close()
      }
      return
    }
    const { place, page, sail, map, again } = hit.dataset
    if (place != null) activate(Number(place), !hit.classList.contains('route-row'))
    if (page != null) activate(Number(page), !hit.classList.contains('letter-row'))
    if (map != null) open('chart', Number(map))
    if (sail != null) {
      close()
      travel(Number(sail), again === 'true')
    }
  })
  return {
    open,
    close,
    key,
    get active() {
      return dialog.open
    },
    get kind() {
      return dialog.dataset.kind
    },
    get current() {
      return current
    },
    status(msg) {
      const el = contents.querySelector('#saveStatus')
      if (el) el.textContent = msg
    },
  }
}
