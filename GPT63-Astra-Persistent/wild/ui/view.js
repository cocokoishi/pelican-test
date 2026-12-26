import { addresses, routes, perRoute, number, total } from '../trail/atlas.js'
import { metersLeft, inRange, expressWindow, callRange, goldMin, goldMax } from '../trail/ride.js'
import { seal } from './marks.js'
import { engrave, setIcon } from './icons.js'
import { paper } from './paper.js'
import { controls } from './input.js'
import { cameraDesk } from './viewfinder.js'

const $ = (id) => document.getElementById(id)
const hidden = (id, flag) => {
  if ($(id).hidden !== !!flag) $(id).hidden = !!flag
}
const text = (id, value) => {
  const el = $(id)
  if (el.textContent !== value) el.textContent = value
}
const distance = (left) => (left >= 1000 ? (left * 0.001).toFixed(2) + ' km' : Math.ceil(left) + ' m')
const body = document.body
const count = (n, k) => n + ' / ' + k
function saveCopy(url, name) {
  const link = document.createElement('a')
  link.download = name
  link.href = url
  document.body.appendChild(link)
  link.click()
  link.remove()
}
function timestamp() {
  return new Date().toISOString().replaceAll(':', '-').slice(0, 19)
}

export function view({ game, book, sound, mark }) {
  const s = game.state
  let stage = null,
    queued = null,
    busy = false,
    bad = false
  let timer = 0,
    slip = -10,
    note = -1,
    begin = -99,
    lesson = '',
    lessonEnd = 0
  let clean = false,
    previous = '',
    signature = '',
    latestShot
  const pane = paper(book, game, { travel, onChange: refresh })
  const inputs = controls($('coast'), {
    action,
    key,
    holdable: () => free() && s.phase === 'riding',
    drag: (x, y, pan) => manual((rig) => rig.drag(x, y, pan)),
    zoom: (factor) => manual((rig) => rig.zoom(factor)),
    tap(x, y) {
      if (!stage || pane.active || busy || photo.opened) return false
      if (clean) {
        show(true)
        return true
      }
      if (
        (s.phase === 'riding' || s.phase === 'waiting') &&
        !s.paused &&
        stage.touchesPost((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2)
      ) {
        action('deliver')
        return true
      }
      return false
    },
  })
  const photo = cameraDesk({
    mark,
    toast,
    saveCopy,
    stamp: timestamp,
    change: () => {
      show(true)
      refresh()
    },
    snap: (o) => stage.capture(s, o),
    sound: () => sound.effect('shutter'),
  })
  const full = !!document.fullscreenEnabled
  hidden('expand', !full)
  document.addEventListener('fullscreenchange', () =>
    setIcon($('expand').firstElementChild, document.fullscreenElement ? 'restore' : 'full'),
  )
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      inputs.clear()
      game.persist()
      sound.quiet()
    }
  })
  window.addEventListener('pagehide', () => game.persist())
  window.addEventListener('storage', () => {
    book.sync()
    refresh()
  })
  $('backup').addEventListener('change', async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      if (file.size > 5 * 1024 * 1024) throw Error('文件过大')
      book.importData(await file.text())
      sound.refresh()
      if (stage) {
        game.restore()
        game.toggleAuto(book.preferences.auto)
        game.pause(true)
        stage.rig.reset()
      } else {
        queued = { restore: true }
      }
      pane.status('已合并进度，当前共有 ' + book.sent.size + ' 封信送达。')
      refresh()
    } catch {
      pane.status('无法识别这个文件。请选用邮路导出的 JSON 进度文件。')
    }
    e.target.value = ''
  })
  function free() {
    return !!stage && !pane.active && !photo.opened && !s.paused && !bad && !busy
  }
  function show(on) {
    clean = !on
    body.toggleAttribute('data-clean', clean)
    hidden('reveal', !clean)
  }
  function toast(msg, ms = 2300) {
    clearTimeout(timer)
    text('toast', msg)
    hidden('toast', !msg)
    if (msg) timer = setTimeout(() => hidden('toast', true), ms)
  }
  function teach(words, span) {
    lesson = words
    lessonEnd = s.clock + span
    $('lesson').innerHTML = lesson
  }
  function tip() {
    if (s.auto) teach('自动骑行和投递　随时可切回手动', 4)
    else if (s.job) teach('自动骑行中　到红邮筒旁<b>按空格或点投递</b>', 6.8)
    else teach('最后一站　沿路骑到终点', 5)
  }
  function updateStatus() {
    const intro = s.phase === 'opening',
      arrived = s.phase === 'arrived'
    const paused = s.paused && !intro
    const state = photo.opened ? 'photo' : paused ? 'paused' : s.phase
    if (body.dataset.state !== state) body.dataset.state = state
    if (intro || paused || arrived) show(true)
    hidden('mast', photo.opened)
    hidden('start', !intro || photo.opened)
    hidden('brand', !intro && !paused && !arrived)
    const main = !intro && !arrived && !paused && !photo.opened
    hidden('trip', !main)
    hidden('destination', !main)
    hidden('desk', photo.opened || (!arrived && !paused))
    if (intro) {
      const name = s.job?.name
      const resume = book.hasProgress && !book.complete
      text(
        'initialTarget',
        book.complete
          ? '环岛邮路已经全部送达'
          : name
            ? (resume ? '继续送往' : '第一封信送往') + name
            : '回到环岛邮局',
      )
      text(
        'playLabel',
        queued?.automatic === false
          ? '准备出发'
          : book.complete
            ? '重走邮路'
            : resume
              ? '继续送信'
              : '开始送信',
      )
      if (queued?.leg != null) text('initialTarget', '将从' + routes[queued.leg].name + '出发')
      body.toggleAttribute('data-queued', !!queued)
    }
    if (paused || arrived) {
      text('headline', arrived ? (book.complete ? '环岛投递完成' : '抵达终点') : '暂停骑行')
      const info =
        (arrived
          ? '全程 ' + (total * 0.001).toFixed(2) + ' km'
          : s.route.name + ' · ' + (s.d * 0.001).toFixed(2) + ' km') +
        '　已投递 ' +
        count(book.sent.size, addresses.length)
      text('summary', info)
      hidden('pausePhoto', arrived)
      text('resumeLabel', arrived ? (book.complete ? '重走邮路' : '补送余信') : '继续骑行')
    }
    setIcon($('volume').firstElementChild, sound.muted ? 'muted' : 'sound')
    $('volume').setAttribute('aria-pressed', String(!sound.muted))
    $('volume').title = sound.muted ? '打开声音 (M)' : '关闭声音 (M)'
    $('volume').setAttribute('aria-label', sound.muted ? '打开声音' : '关闭声音')
    hidden('badge', !routes.some((r) => book.letterAvailable(r.i) && !book.opened.has(r.i)))
    text('autoLabel', s.auto ? '自动投递中' : '自动投递')
    $('switch').setAttribute('aria-pressed', String(s.auto))
    const r = s.route
    text('leg', number(r.i + 1) + ' / ' + routes.length + ' · ' + r.area.name)
    text('where', s.job?.name || '邮路终点')
    $('destination').setAttribute('aria-label', (s.job?.name || '邮路终点') + '，打开邮路图')
    const letters = book.stampCount(r.i)
    text('sent', count(letters, perRoute))
    const keys = r.stops
      .map((_, j) => {
        const id = r.i * perRoute + j
        const kind = book.express.has(id)
          ? 'gold'
          : book.sent.has(id)
            ? 'completed'
            : s.job?.id === id
              ? 'next'
              : ''
        return '<span class="' + kind + '"></span>'
      })
      .join('')
    if (keys !== signature) {
      signature = keys
      $('markers').innerHTML = keys
    }
  }
  function refresh() {
    inputs.clear()
    if (!stage || s.paused || pane.active || photo.opened) sound.quiet()
    updateStatus()
    mark()
  }
  function ribbon(shot) {
    const available = inRange(s) && !s.queued && !s.auto
    const going = s.phase === 'mail' || s.queued || (inRange(s) && s.auto)
    const stopped = s.phase === 'waiting'
    const left = metersLeft(s)
    const showReceipt = s.clock < slip
    const hasEnvelope = !!s.job && !s.sealed && (available || going)
    hidden('receipt', !showReceipt || hasEnvelope || s.paused || photo.opened || pane.active)
    hidden('lesson', s.clock >= lessonEnd || hasEnvelope || showReceipt)
    hidden('ribbon', !hasEnvelope)
    hidden('postMark', true)
    body.toggleAttribute('data-mail', hasEnvelope)
    if (!hasEnvelope) return
    const good = expressWindow(s)
    $('ribbon').classList.toggle('lucky', available && good)
    hidden('dispatch', !available)
    hidden('timing', stopped || !available)
    if (!available) {
      text(
        'prompt',
        s.phase === 'mail'
          ? '正在投递…'
          : s.auto
            ? '即将自动投递'
            : s.timed
              ? '已取得金印 · 等待入筒'
              : '已按下投递 · 即将停车',
      )
      return
    }
    text(
      'prompt',
      stopped
        ? '已到站，点投递或按空格'
        : good
          ? '现在投递可盖金印'
          : '可投递 · 距邮筒 ' + Math.ceil(left) + ' 米',
    )
    $('needle').style.left = ((1 - left / callRange) * 100).toFixed(2) + '%'
    const anchor = shot?.point
    if (
      !stopped &&
      anchor &&
      Math.abs(anchor.z) < 1 &&
      Math.abs(anchor.x) < 0.9 &&
      Math.abs(anchor.y) < 0.701 &&
      left >= 1.7
    ) {
      const x = (0.5 + 0.5 * anchor.x) * innerWidth,
        y = (0.5 - 0.5 * anchor.y) * innerHeight
      if (y > 144 && x > 32 && x < innerWidth - 32) {
        $('postMark').style.left = x.toFixed(1) + 'px'
        $('postMark').style.top = y.toFixed(1) + 'px'
        hidden('postMark', false)
      }
    }
  }
  function paint(shot) {
    latestShot = shot
    const key = [
      s.phase,
      s.job?.id,
      s.auto,
      s.paused,
      s.route.i,
      book.revision,
      photo.opened,
      pane.active,
    ].join('/')
    if (key !== previous) {
      previous = key
      updateStatus()
    }
    if (photo.opened || pane.active || s.paused || s.phase === 'opening' || s.phase === 'arrived') {
      hidden('receipt', true)
      return
    }
    text('speed', (s.v * 3.6).toFixed(1))
    text('range', s.phase === 'waiting' ? '到站' : s.sealed ? '已送达' : distance(metersLeft(s)))
    if (
      s.last?.id === 0 &&
      s.clock > begin + 11 &&
      s.departure > 9.11 &&
      s.departure < 16 &&
      lesson.indexOf('加速') === -1
    ) {
      teach(
        window.matchMedia('(pointer:coarse)').matches
          ? '长按加速或刹车　拖动画面环视'
          : '按住 W 加速 · S 刹车 · C 换镜头 · 拖动环视',
        6.371,
      )
    }
    ribbon(shot)
  }
  function manual(move) {
    if (!stage || pane.active || s.phase === 'opening' || s.phase === 'arrived' || busy) return
    if (s.paused && !photo.opened) return
    move(stage.rig)
    mark()
  }
  function lens(n) {
    if (!stage || s.phase === 'opening' || s.phase === 'arrived') return
    const name = n == null ? stage.rig.next() : n < 0 ? stage.rig.home() : stage.rig.preset(n)
    toast(name, 1487)
    mark()
  }
  function travel(leg, again = false) {
    sound.gesture()
    if (!stage) {
      queued = { leg, again }
      updateStatus()
      return
    }
    game.go(leg, { restart: again })
    startGuidance()
  }
  function startGuidance() {
    stage.rig.reset()
    begin = s.clock
    slip = -10
    show(true)
    tip()
    refresh()
  }
  function beginRide(automatic) {
    sound.gesture()
    if (!stage) {
      queued = { automatic }
      updateStatus()
      progress(null)
      return
    }
    if (game.start(automatic)) startGuidance()
  }
  function event(type, state, extra) {
    sound.effect(type, extra)
    switch (type) {
      case 'early':
        if (s.job) toast('再骑 ' + distance(Math.max(0, metersLeft(s) - callRange)) + ' 就可以投递了')
        else toast('本次邮路已送完，继续骑到终点')
        break
      case 'chapter':
        toast(s.route.area.name + ' · ' + s.route.name, 3046)
        break
      case 'wait':
        show(true)
        toast('')
        break
      case 'queue':
        toast('')
        break
      case 'automation':
        toast(s.auto ? '已打开自动投递' : '现在由你手动投递')
        lessonEnd = 0
        break
      case 'delivered': {
        const { job, timed } = extra
        note = job.letter ? job.route : -1
        slip = s.clock + (note >= 0 ? 9.32 : 4.19)
        hidden('openLetter', note < 0)
        text('signed', job.name + ' · ' + (timed ? '金印送达' : '已送达'))
        $('postage').innerHTML = seal(routes[job.route])
        if (note >= 0) $('openLetter').firstChild.textContent = '读' + job.to + '的回信'
        break
      }
      case 'arrived':
      case 'pause':
        show(true)
        refresh()
        break
    }
    mark()
  }
  function toggleFull() {
    if (!full) return toast('浏览器不支持网页全屏')
    const change = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
    change?.catch(() => toast('当前浏览器未允许全屏'))
  }
  function action(act) {
    if (act === 'reload') {
      location.reload()
      return
    }
    if (bad || busy) return
    if (act === 'close') {
      pane.close()
      return
    }
    if (act === 'export') {
      game.persist()
      const link = URL.createObjectURL(new Blob([book.exportData()], { type: 'application/json' }))
      saveCopy(link, '潮汐邮路-' + timestamp() + '.json')
      setTimeout(() => URL.revokeObjectURL(link), 30000)
      pane.status('进度文件已生成。')
      return
    }
    if (act === 'import') {
      $('backup').click()
      return
    }
    if (pane.active) return
    if (act === 'full') return toggleFull()
    if (act === 'audio') {
      const result = sound.toggle()
      toast(result === null ? '浏览器未允许声音' : result ? '声音已打开' : '声音已关闭')
      updateStatus()
      return
    }
    if (act === 'start' || act === 'scenic') return beginRide(act === 'scenic')
    if (act === 'chart' || act === 'book' || act === 'help' || act === 'read') {
      if (photo.opened) return
      if (act === 'read') slip = -10
      sound.effect('page')
      pane.open(act === 'read' ? 'book' : act, act === 'read' ? note : undefined)
      return
    }
    if (!stage || s.phase === 'opening') return
    if (act === 'resume') {
      if (s.phase === 'arrived') beginRide(s.auto)
      else game.pause(false)
      return
    }
    if (act === 'camera') {
      lens()
      return
    }
    if (act === 'home') {
      lens(-1)
      return
    }
    if (act === 'hide') {
      if ((!s.paused && s.phase !== 'arrived') || photo.opened) {
        show(clean)
        toast(clean ? '按 H 或点画面恢复界面' : '', 1641)
      }
      return
    }
    if (act === 'photo') {
      if (s.phase === 'arrived') return
      photo.toggle()
      return
    }
    if (photo.opened) {
      if (act === 'reset-photo') {
        stage.rig.reset()
        photo.reset()
      }
      if (act === 'grid') photo.grid()
      if (act === 'shutter') {
        busy = true
        photo.take(s).finally(() => {
          busy = false
        })
      }
      return
    }
    if (s.phase === 'arrived') return
    if (act === 'pause') {
      game.pause()
      return
    }
    if (s.paused) return
    if (act === 'bell') {
      sound.gesture()
      game.bell()
    }
    if (act === 'deliver') game.action()
    if (act === 'auto') game.toggleAuto()
    mark()
  }
  function key(key, lower) {
    if (pane.active) return pane.key(key)
    if (key === 'Escape') {
      if (clean) action('hide')
      else if (photo.opened) action('photo')
      else if (s.phase === 'opening' && queued) {
        queued = null
        updateStatus()
        progress(null)
      } else action('pause')
      return true
    }
    if (key === ' ' || key === 'Enter') {
      if (photo.opened) action('shutter')
      else if (s.phase === 'opening') action('start')
      else if (s.paused || s.phase === 'arrived') action('resume')
      else action('deliver')
      return true
    }
    const mapping = {
      t: 'auto',
      b: 'bell',
      j: 'chart',
      n: 'book',
      '/': 'help',
      '?': 'help',
      m: 'audio',
      f: 'full',
      p: 'photo',
      h: 'hide',
      c: 'camera',
    }
    if (/^[1-7]$/.test(key)) {
      lens(Number(key) - 1)
      return true
    }
    if (mapping[lower]) {
      action(mapping[lower])
      return true
    }
    return false
  }
  let task = '载入邮路'
  function progress(value, name) {
    if (name) task = name
    if (value != null) {
      const percentage = Math.round(value * 100) + '%'
      text('amount', percentage)
      $('bar').style.width = percentage
    }
    const suffix = queued?.automatic === true ? ' · 完成后自动观景' : queued ? ' · 完成后出发' : ''
    text('loadingText', task + suffix)
  }
  function ready(value) {
    stage = value
    body.removeAttribute('data-loading')
    body.removeAttribute('data-queued')
    const order = queued
    queued = null
    if (order) {
      if (order.restore) {
        game.restore()
        game.toggleAuto(book.preferences.auto)
        game.pause(true)
      } else if (order.leg != null) travel(order.leg, order.again)
      else beginRide(order.automatic)
    }
    refresh()
    paint(stage.shot)
  }
  function fail(error) {
    bad = true
    console.error(error)
    sound.quiet()
    if (pane.active) pane.close()
    text('reason', error.message?.slice(0, 470) || '开启硬件加速后请重新打开这个文件。')
    hidden('error', false)
  }
  engrave()
  $('gold').style.left = (1 - goldMax / callRange) * 100 + '%'
  $('gold').style.width = ((goldMax - goldMin) / callRange) * 100 + '%'
  updateStatus()
  return {
    event,
    ready,
    progress,
    fail,
    action,
    paint,
    refresh,
    toast,
    get freeze() {
      return !free()
    },
    get failed() {
      return bad
    },
    get options() {
      return photo.opened ? photo.settings : {}
    },
    get shot() {
      return latestShot
    },
    controls: inputs.values,
  }
}
