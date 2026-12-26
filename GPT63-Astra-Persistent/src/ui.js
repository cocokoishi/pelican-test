import { positionHints } from './hints.js'
import { gallery } from './encounters/gallery.js'
import { duration, stories } from './encounters/schedule.js'
import { passport } from './passport.js'
import { pilots } from './pilots.js'
import cards from './atlas.json' with { type: 'json' }
import { palettes, paint } from './colors.js'
import { position, stops, visits } from './journey.js'
import { stamp } from './stamps.js'
import { LEG, routes, regions } from './routes.js'
const $ = (q) => document.querySelector(q)
export const icons = {
  sound: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6m3-9q6 6 0 12"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5l-5 5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  sunset: '<path d="M2 17h20M5 21h14M6 17a6 6 0 0112 0M12 3v4M4 7l2 2m14-2l-2 2"/>',
  moon: '<path d="M21 14a9 9 0 11-11-11 9 9 0 0011 11z"/>',
  full: '<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
  exit: '<path d="M9 4v5H4m11-5v5h5M4 15h5v5m11-5h-5v5"/>',
  view: '<path d="M4 9l8-5 8 5-8 5zM4 9v8l8 5 8-5V9m-8 5v8"/>',
  play: '<path fill="currentColor" d="M7 4l13 8-13 8z"/>',
  pause: '<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  photo:
    '<path d="M3 7h5l1.5-3h5L16 7h5q1 0 1 1v10q0 2-2 2H4q-2 0-2-2V8q0-1 1-1Z"/><circle cx="12" cy="13" r="4"/>',
  bell: '<path d="M4 16c2-2 2-4 2-7a6 6 0 0112 0c0 3 0 5 2 7l-1 1H5zM10 21h4M2 7l1-2m19 2-1-2"/>',
  close: '<path d="M5 5l14 14M19 5L5 19"/>',
}
function icon(id, name) {
  const button = $('#' + id)
  button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24">' + icons[name] + '</svg>'
  if (button.title) button.setAttribute('aria-label', button.title)
}
const num = (n) => ('0' + n).slice(-2)
let timer
export function toast(msg) {
  clearTimeout(timer)
  $('#toast').textContent = msg
  $('#toast').hidden = false
  timer = setTimeout(() => ($('#toast').hidden = true), 2300)
}
export function ui(trip, options, sound) {
  positionHints()
  const dialog = $('dialog'),
    content = $('#content')
  function open(title, html) {
    $('h2').textContent = title
    content.innerHTML = html
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
  }
  const theater = gallery(open, trip, options)
  function guide() {
    open(
      '鹈鹕环岛邮记',
      `
   <p>我是派洛，一只骑车送信的鹈鹕。从晴湾灯塔出发，穿过八片风景，把 24 张明信片送到远方。</p>
   <h3>一趟 69.12 公里的旅行</h3>
   <p>骑行自动前进，原速全程 3 小时 12 分。每骑完一段，就能在手记里读到送出的信。看到空中邮差时，趁它飞过按铃，收集同行邮戳。</p>
   <p>纸飞机飞来时，按 P 与旅伴合影。点击左下角地图查看进度。你也可以自由试骑任意路段，试骑时主线里程和邮戳保持不变。</p>
   <p>每段邮路有三次奇遇。按 K 可以看 2 分 07 秒的三部连映，也能单独选片、点播一场奇遇或翻看剧照。放映电影时按空格暂停，左右键换场。想要起飞，按 G 打开飞邮挑战，亲自操控或连飞 24 站。两种玩法都保留主线里程。</p>
   <p>按 R 挑战「山海越野」。在绿色跳板上短按空格，在紫色跳板上按住滑翔。橙色段保持平骑。也可以用手指点按屏幕。</p>
   <p>按 O 进入「小小星球」。一圈 72 秒，左右拨动选站。按 C 拉远看全景，选站后点「从这里试骑」。</p>
   <p>按 N 打开立体纪念册。左右翻页，看看投递回信、金色邮戳和合影。可以导出当前跨页或全册 PDF。</p>
   <p>按 P 拍照后，点「自由取景」选择画幅。拖动取景框，放大到喜欢的细节，再制作长边 3840 像素的照片。可勾选无损 PNG。</p>
   <h3>沿途操作</h3>
   <p>拖动环视 · 滚轮或双指缩放 · 双击复位<br>K 奇遇 · G 飞邮挑战 · 空格 暂停 · C 换镜头 · S 变速 · B 车铃<br>J 手记 · N 纪念册 · P 拍照 · L 光线 · M 环境音 · F 全屏 · H 隐藏界面</p>
   <p>${trip.writable ? '进度保存在当前浏览器，关闭页面后下次可接着骑。' : '浏览器存储不可用或空间不足，请下载存档备份进度。'}</p>
   <p>换设备前可下载存档。导入会合并飞行与越野纪录、邮戳和合影，保留更远的里程与已有照片。</p>
   <nav><button data-action="export">下载存档</button><button data-action="import">导入存档</button></nav><p id="fileStatus" role="status"></p>
   <nav><button class="accent" data-action="atlas">打开手记</button><button data-action="close">回到路上</button></nav>`,
    )
  }
  function exportSave() {
    const url = URL.createObjectURL(new Blob([trip.exportSave()], { type: 'application/json' }))
    const link = document.createElement('a')
    link.download = 'Pelican-' + (trip.progress / 1000).toFixed(2) + 'km.json'
    link.href = url
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 30000)
  }
  function importSave() {
    const pick = document.createElement('input')
    pick.type = 'file'
    pick.accept = 'application/json,.json'
    const status = $('#fileStatus')
    pick.onchange = async () => {
      const file = pick.files[0]
      if (!file) return
      try {
        if (file.size > 6200000 || !trip.importSave(await file.text())) throw Error()
        options.changeRoute()
        status.textContent = '已合并，当前里程 ' + (trip.progress / 1000).toFixed(2) + ' km'
      } catch {
        status.textContent = '文件无法读取，请选择从这里下载的 JSON 存档。'
      }
    }
    pick.click()
  }
  async function poster() {
    open('旅行海报', '<p>正在装订旅程…</p>')
    try {
      const data = await passport(trip)
      if (!dialog.open || $('h2').textContent !== '旅行海报') return
      open(
        '旅行海报',
        `<img class="snapshot" src="${data}" alt="旅行海报"><nav><button data-action="atlas">路线</button><a href="${data}" download="Pelican-环岛邮记.jpg">下载海报 ↓</a></nav>`,
      )
    } catch {
      open('旅行海报', '<p>图片暂时无法载入，请重新打开手记再试。</p>')
    }
  }
  function atlas() {
    const s = trip.state(),
      n = Math.floor(trip.progress / LEG)
    open(
      '旅行手记',
      `<nav><button class="active" data-action="atlas">路线</button><button data-action="planet">小小星球</button><button data-action="ridge">山海越野</button><button data-action="stories">奇遇</button><button data-action="folio">纪念册</button><button data-action="letters">明信片 · ${n}</button><button data-action="badges">邮戳</button><button data-action="paint">装扮</button><button data-action="album">合影</button><button data-action="guide">指南</button><button data-action="poster">海报</button>
   ${s.preview ? '<button class="accent" data-action="back">回到主线</button>' : ''}</nav>
   <p>主线 ${(trip.progress / 1000).toFixed(2)} / 69.12 km　同行邮戳 ${trip.count} / 192</p>
   <p>点选路段可以试骑，试骑不影响主线进度。</p>` +
        regions
          .map(
            (r, i) => `<h3>${num(i + 1)}　${r.name} ${n >= i * 3 + 3 ? ' · 已送达' : ''}</h3>
    <div class="grid">${routes
      .slice(3 * i, 3 * i + 3)
      .map(
        (a) =>
          `<button class="tile ${a.i === s.route.i ? 'current' : ''}" data-action="visit" data-i="${a.i}" style="--c:#${r.sky.toString(16).padStart(6, '0')}"><img src="${cards[a.i]}" alt=""><small>${num(a.i + 1)}　${a.i < n ? '✓ 已抵达' : a.i === n ? '骑行中' : '试骑'}</small><strong>${a.name}</strong><small>邮戳　${trip.score(a.i)} / 8</small></button>`,
      )
      .join('')}</div>`,
          )
          .join(''),
    )
  }
  let beforeDelivery = false
  function letters() {
    const n = Math.floor(trip.progress / LEG)
    open(
      '送出的明信片',
      `<nav><button data-action="atlas">路线</button><button class="active">明信片 · ${n}</button><button data-action="folio" data-from="letters">纪念册</button><button data-action="badges">邮戳</button><button data-action="paint">装扮</button><button data-action="album">合影</button><button data-action="guide">指南</button></nav>` +
        (!n ? '<p>第一封信还在路上。骑完晴湾灯塔这一段，它就会出现在这里。</p>' : '') +
        routes
          .slice(0, n)
          .reverse()
          .map(
            (a) =>
              `<article class="post"><img class="place" src="${cards[a.i]}" alt="${a.name}">${stamp(a.region)}<strong>${num(a.i + 1)} / ${a.name}　致${a.to}</strong><p>${a.letter}</p>—— 派洛　·　${(((a.i + 1) * LEG) / 1000).toFixed(2)} km<button class="replay" data-action="delivery" data-i="${a.i}">重看投递</button></article>`,
          )
          .join(''),
    )
  }
  function album() {
    open(
      '纸飞机旅伴 · ' + trip.portraits.filter(Boolean).length + ' / 24',
      `<nav><button data-action="atlas">路线</button><button class="active">合影</button><button data-action="guide">指南</button></nav>
   <p>每段约第 1、3、5、7 分钟，纸飞机会来到身旁。相机亮起时拍照即可留下本站合影，自由试骑也能拍。每站收藏第一张。</p>` +
        pilots
          .map(
            ([animal, name, bio], i) => `<h3>${animal} · ${name}</h3><p>${bio}</p>
    <div class="grid">${routes
      .slice(i * 3, i * 3 + 3)
      .map(
        (a) =>
          `<button class="tile" data-action="${trip.portraits[a.i] ? 'portrait' : 'visit'}" data-i="${a.i}"><img src="${trip.portraits[a.i] || cards[a.i]}" alt=""><strong>${a.name}</strong><small>${trip.portraits[a.i] ? '✓ 已合影' : '试骑寻访'}</small></button>`,
      )
      .join('')}</div>`,
          )
          .join(''),
    )
  }
  function badges() {
    const n = Math.floor(trip.progress / LEG)
    open(
      '同行邮戳',
      `<nav><button data-action="atlas">路线</button><button data-action="letters">明信片</button><button class="active">邮戳</button><button data-action="paint">装扮</button>
   ${trip.state().preview ? '<button class="accent" data-action="back">回到主线</button>' : ''}</nav>
   <p>已收集 ${trip.count} / 192　其中金色邮戳 ${trip.gold} 枚</p>
   <p>白鸥出现时按铃，指针在金色区间会获得金色邮戳。点击已途经的编号可单独补收。补收片段循环播放，在地图中返回主线。</p>` +
        routes
          .slice(0, n + 1)
          .map(
            (a) => `<h3>${num(a.i + 1)}　${a.name}</h3>
    <div class="medals">${stops
      .map((_, j) => {
        const id = a.i * 8 + j,
          level = trip.medal(id)
        return `<button title="${a.name} · ${visits[j]}" class="medal m${level}" data-action="retry" data-i="${id}" ${position(id) - 55 > trip.progress ? 'disabled' : ''}>${level ? stamp(a.region) : j + 1}</button>`
      })
      .join('')}</div>`,
          )
          .join(''),
    )
  }
  function paintShop() {
    open(
      '围巾与车漆',
      `<nav><button data-action="atlas">路线</button><button data-action="letters">明信片</button><button data-action="badges">邮戳</button><button class="active">装扮</button></nav>
   <p>完成每个地区，或集齐对应数量的金色邮戳，即可换上新的围巾与车漆。</p>
   <div class="grid">${palettes
     .map(
       ([name, c, , bike], i) => `
    <button data-action="wear" data-i="${i}" class="tile ${trip.outfit === i ? 'current' : ''}" style="--c:${paint(c)}" ${trip.unlocked(i) ? '' : 'disabled'}>
    <span class="swatch" style="background:linear-gradient(115deg,${paint(c)} 50%,${paint(bike)} 50%)"></span>${name}
    <small>${trip.outfit === i ? '使用中' : trip.unlocked(i) ? '更换' : i === 8 ? '192 枚金戳' : '完成第 ' + i + ' 区或 ' + i * 8 + ' 金戳'}</small></button>`,
     )
     .join('')}</div>`,
    )
  }
  function finish() {
    open(
      '欢迎回家，派洛！',
      `<article class="post"><strong>69.12 KM　·　24 封信全部送达</strong><p>${routes.at(-1).letter}</p>一路收获了 ${trip.count} 枚同行邮戳。</article><h3>重温这趟旅行</h3><nav><button class="accent" data-action="folio" data-from="finish">翻开纪念册</button><button data-action="letters">读信</button><button data-action="atlas">自由骑行</button><button data-action="poster">保存海报</button></nav>`,
    )
  }
  content.addEventListener('click', (e) => {
    const btn = e.target.closest('button')
    if (!btn) return
    const a = btn.dataset.action
    if (a === 'ridge') {
      options.ridge.menu()
    } else if (a === 'planet') {
      options.planet.open(atlas)
    } else if (a === 'folio') {
      options.book.open(
        btn.dataset.from === 'letters' ? letters : btn.dataset.from === 'finish' ? finish : atlas,
      )
    } else if (a === 'delivery') {
      beforeDelivery = options.paused
      trip.visit(+btn.dataset.i, true)
      options.resetView()
      options.changeRoute()
      dialog.close()
      toast('投递重演 · 播完返回手记')
    } else if (a === 'portrait') {
      const i = +btn.dataset.i,
        src = trip.portraits[i],
        station = routes[i].name
      open(
        station + ' · ' + pilots[routes[i].region][1],
        `<img class="snapshot" alt="旅伴合影" src="${src}"><nav><button data-action="album">回到合影</button><a download="Pelican-${station}.jpg" href="${src}">保存合影 ↓</a></nav>`,
      )
    } else if (a === 'retry') {
      trip.retry(+btn.dataset.i)
      options.changeRoute()
      dialog.close()
    } else if (a === 'wear') {
      trip.wear(+btn.dataset.i)
      dialog.close()
      toast('已换上 ' + palettes[trip.outfit][0])
    } else if (a === 'visit' || a === 'back') {
      trip.visit(a === 'back' ? null : +btn.dataset.i)
      options.changeRoute()
      dialog.close()
      toast(a === 'back' ? '已回到主线' : '自由试骑 · 在地图中返回主线')
    } else
      ({
        atlas,
        stories: () => theater.show(),
        guide,
        letters,
        badges,
        album,
        poster,
        export: exportSave,
        import: importSave,
        paint: paintShop,
        close: () => dialog.close(),
      })[a]?.()
  })
  dialog.onclick = (e) => {
    const b = dialog.getBoundingClientRect()
    if (
      e.target === dialog &&
      (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
    )
      dialog.close()
  }
  function photo() {
    const { mountPrint, print, clean, discovered } = options.photo(),
      name = trip.state().route.name
    open(
      discovered ? '已收录旅伴 · ' + pilots[trip.state().route.region][1] : '沿途快照',
      `<img class="snapshot" alt="${name}骑行照片" src="${print}"><a href="${print}" download="Pelican-${name}.jpg">保存「${name}」明信片 ↓</a>　 <a href="${clean}" download="Pelican-${name}-3D.jpg">原图 ↓</a>`,
    )
    mountPrint(dialog)
  }
  const lights = ['随行光线', '晴昼', '落日', '月夜']
  const actions = {
    logo: guide,
    theater: () => theater.show(),
    route: atlas,
    close: () => dialog.close(),
    sound: () => {
      const on = sound.toggle()
      if (on === null) return toast('当前浏览器无法开启声音')
      icon('sound', on ? 'sound' : 'mute')
      toast(on ? '沿途环境音已开启' : '环境音已关闭')
    },
    light: () => {
      let i = (options.light = [2, 0, 3, 1][options.light])
      icon('light', ['sun', 'sun', 'sunset', 'moon'][i])
      toast(lights[i])
    },
    full: async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen()
        else await document.documentElement.requestFullscreen()
      } catch {
        toast('当前浏览器不支持全屏')
      }
    },
    view: () => toast(options.changeView()),
    play: () => {
      if (trip.state().finished) return finish()
      options.paused = !options.paused
      setPlay()
    },
    speed: () => {
      const speeds = [0.5, 1, 1.25, 1.5]
      options.speed = speeds[(speeds.indexOf(options.speed) + 1) % 4]
      $('#speed').textContent = options.speed + '×'
      toast((options.speed * 21.6).toFixed(1) + ' km/h')
    },
    bell: () => {
      sound.bell()
      options.chirp()
      if (trip.ring()) {
        const e = trip.state().event
        toast(e.golden ? '收到了金色邮戳！　' + trip.gold + ' / 192' : '收到邮戳！在金色区间再按一次可升级')
      }
    },
    photo,
  }
  const setPlay = () => icon('play', options.paused || trip.state().finished ? 'play' : 'pause')
  for (const [id, fn] of Object.entries(actions)) {
    if (icons[id]) icon(id, id)
    $('#' + id).onclick = fn
  }
  setPlay()
  icon('light', 'sun')
  icon('sound', 'mute')
  document.onfullscreenchange = () => icon('full', document.fullscreenElement ? 'exit' : 'full')
  document.addEventListener('keydown', (e) => {
    if (
      document.body.classList.contains('flying') ||
      e.repeat ||
      dialog.open ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey
    )
      return
    const key = e.key.toLowerCase()
    if (key === 'r') {
      options.ridge.menu()
      return
    }
    if (key === 'o') {
      options.planet.open()
      return
    }
    if (key === 'n') {
      options.book.open()
      return
    }
    if (key === 'escape' && trip.state().show) {
      theater.stop()
      setPlay()
      return
    }
    if (key === 'h') {
      document.body.classList.toggle('clean')
      $('header').hidden = !$('header').hidden
      $('footer').hidden = $('header').hidden
      return
    }
    const id = {
      ' ': 'play',
      c: 'view',
      s: 'speed',
      b: 'bell',
      p: 'photo',
      j: 'route',
      k: 'theater',
      m: 'sound',
      l: 'light',
      f: 'full',
    }[key]
    if (id) {
      e.preventDefault()
      actions[id]()
    }
  })
  let prev = ''
  function draw(s) {
    theater.shade(s.show)
    const label = s.show
      ? '奇遇 · ' + stories[s.route.i].name
      : (s.retry ? '补收 · ' : s.preview ? '试骑 · ' : '') + s.route.name
    const value = s.show
      ? num(s.show.number) +
        ' / ' +
        num(s.show.count) +
        '　0:' +
        num(Math.floor(s.show.seconds)) +
        ' / 0:' +
        duration
      : num(s.route.i + 1) + ' / 24　' + (s.local / 1000).toFixed(2) + ' km'
    const active = s.event && (!s.preview || s.retry)
    $('#photo').classList.toggle('timed', !!s.inFrame)
    const photoTip =
      s.inFrame && !trip.portraits[s.route.i] ? pilots[s.route.region][1] + '来了 · 拍照收集合影' : ''
    const msg =
      (!s.show && s.encounter && s.encounter.t < 4.6 && '沿途奇遇 · ' + stories[s.encounter.id].name) ||
      photoTip ||
      (active && !s.event.golden
        ? s.event.name + ' · 按铃收集金戳'
        : s.retry
          ? '已收集金戳 · 从地图返回主线'
          : '')
    if (active) {
      $('#event').style.setProperty('--needle', (s.event.offset / 110 + 0.5) * 100 + '%')
      $('#event').style.setProperty('--radius', (s.event.radius / 110) * 100 + '%')
    }
    $('#event').classList.toggle('aim', !!active && !s.event.golden)
    $('#bell').classList.toggle('timed', !!active && s.event.perfect && !s.event.golden)
    if (prev === label + value + msg) return
    prev = label + value + msg
    $('#event').hidden = !msg
    $('#event').textContent = msg
    $('#route strong').textContent = label
    $('#route small').textContent = value
    $('#route span').style.setProperty(
      '--progress',
      (s.show ? s.show.seconds / duration : s.ratio) * 100 + '%',
    )
    setPlay()
  }
  let arrivalTimer
  function arrived(a, next) {
    const node = $('#arrived')
    node.innerHTML =
      stamp(a.region) +
      '<small>已送达 · ' +
      a.to +
      '</small><p>' +
      a.letter +
      '</p><p><b>下一站　' +
      next.name +
      '</b></p>'
    node.hidden = false
    clearTimeout(arrivalTimer)
    arrivalTimer = setTimeout(() => (node.hidden = true), 9800)
  }
  return {
    draw,
    show: open,
    endShow: theater.finish,
    returnLetter(i) {
      options.paused = beforeDelivery
      letters()
      const selected = content.querySelector('[data-action="delivery"][data-i="' + i + '"]')
      selected?.closest('article').scrollIntoView({ block: 'center' })
    },
    finish,
    arrived,
    get open() {
      return dialog.open
    },
  }
}
