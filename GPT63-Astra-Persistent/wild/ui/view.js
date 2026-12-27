import { clamp, smooth } from '../lib/space.js'
import { digits, total, splitLength } from '../race/course.js'
import { insidePlate } from '../race/fork.js'
import { canTrick, canPreload } from '../race/motion.js'
import { listControls, timecode, gap, shortScore } from './guide.js'
import { displaySettings } from './display.js'
import { controls } from './input.js'
import { showBoard, toggleBoard, splitMargin, gain, tourTime } from './standings.js'
import { setIcon, engrave } from './icons.js'

const $ = (id) => document.getElementById(id)
const q = (s) => document.querySelectorAll(s)
const text = (id, v) => {
  const el = $(id),
    value = String(v)
  if (el.textContent !== value) el.textContent = value
}
const hide = (id, value) => {
  if ($(id).hidden !== !!value) $(id).hidden = !!value
}
const fill = (id, k) => ($(id).style.transform = 'scaleX(' + clamp(k).toFixed(4) + ')')
const format = new Intl.NumberFormat('en-US')
const printable = (n) => format.format(Math.round(n))
const body = document.body
const message = {
  pad: '冲刺带',
  channel: '飞越海沟',
  corner: '出弯加速',
  gate: '穿旗',
  air: '飞越双旗',
  pass: '超车',
  slip: '尾流加速',
  trick: '后空翻',
  launch: '压台起飞',
  touch: '稳稳落地',
  skim: '贴边闪过',
  vault: '腾空过障',
  impact: '撞到路障',
}
function save(url, file) {
  const link = document.createElement('a')
  link.download = file
  link.href = url
  document.body.appendChild(link)
  link.click()
  link.remove()
}
export function view({ game, book, sound, canvas, mark, presentation }) {
  const s = game.state
  const display = displaySettings(presentation)
  let fromRace = false
  function graphicsPanel(value, focus = true) {
    display.show(value, focus)
    body.toggleAttribute('data-graphics', value)
  }
  const coarse = window.matchMedia('(pointer:coarse)')
  let stage = null,
    failed = false,
    saving = false,
    clean = false,
    before = false,
    earlyLeap = null
  let status = 0,
    rewardEnd = 0,
    flagEnd = 0,
    priority = 0,
    priorityEnd = 0,
    timeReset = 0
  let device = '',
    cueKey = '',
    slide = 0,
    lastAudio = '',
    interacted = false,
    reverse = false
  function toast(value, duration = 2100) {
    clearTimeout(status)
    text('status', value)
    hide('status', !value)
    if (value) status = setTimeout(() => hide('status', true), duration)
  }
  function cleanView(value) {
    if (!stage || s.pause) return
    clean = !!value
    body.toggleAttribute('data-clean', clean)
    hide('reveal', !clean)
    if (value) toast('按 H 或点画面恢复仪表', 1270)
    else toast('')
  }
  function audioLabel() {
    const music = book.preferences.music
    const button = $('scoreButton')
    const name = music ? '关闭配乐' : '打开配乐'
    button.setAttribute('aria-pressed', String(music))
    button.setAttribute('aria-label', name)
    button.title = name + ' (N)'
    setIcon(button.firstElementChild, music ? 'notes' : 'noNotes')
    text('musicLabel', music ? '关配乐' : '开配乐')
    const silent = sound.muted || !sound.ready
    const label = silent ? '打开声音' : '关闭声音'
    if (lastAudio === label) return
    lastAudio = label
    for (const button of q('[data-act=mute]')) {
      setIcon(button.firstElementChild, silent ? 'muted' : 'sound')
      button.title = label + ' (M)'
      button.setAttribute('aria-label', label)
    }
    text('sound', silent ? '开声音' : '关声音')
  }
  function engage() {
    interacted = true
    sound.gesture()
    if (s.pause || s.phase === 'finish') sound.quiet()
    audioLabel()
  }
  function leap(side) {
    if (!stage) {
      earlyLeap = side
      return
    }
    if (s.phase === 'finish') {
      action('resume')
      return
    }
    if (!s.pause && !saving) game.leap(side)
  }
  const input = controls(canvas, {
    action,
    engage,
    leap,
    clearMode() {
      if (!clean) return false
      cleanView(false)
      return true
    },
    free: () => !s.pause && s.phase === 'run' && !saving && !failed,
    moveCamera: (x, y) => {
      if (stage) {
        stage.rig.drag(x, y)
        mark()
      }
    },
    zoom: (factor) => {
      if (stage) {
        stage.rig.zoom(factor)
        mark()
      }
    },
  })
  function mode() {
    return input.mode === 'pad' ? 'pad' : coarse.matches || input.mode === 'touch' ? 'touch' : 'keys'
  }
  function overlay() {
    graphicsPanel(false, false)
    const end = s.phase === 'finish'
    hide('graphicsButton', end)
    const presentation = game.celebrating
    const panel = s.pause || (end && !presentation)
    hide('ribbon', !presentation)
    if (presentation) {
      stage.rig.home()
      input.empty()
      clean = false
      body.removeAttribute('data-clean')
      hide('reveal', true)
      hide('hud', true)
      hide('pad', true)
      hide('stop', true)
      body.dataset.mode = 'parade'
      text('citation', game.frame.titleWon ? '全程冠军' : '全程冲线')
      text('rideDuration', s.cup.complete ? tourTime(s.cup.seconds) : '460.8 km')
      toast('')
      mark()
      return
    }
    body.dataset.mode = panel ? (end ? 'finish' : 'paused') : 'run'
    if (panel) {
      clean = false
      body.removeAttribute('data-clean')
      hide('reveal', true)
      input.empty()
      listControls($('guide'), mode())
      sound.quiet()
      text('stageName', s.route.area.name + ' / ' + s.route.name)
      text('title', end ? '全程冲线' : '比赛暂停')
      text('resume', end ? '再跑一场' : '继续骑行')
      text(
        'distanceRun',
        (end
          ? '全程 ' + (total * 0.001).toFixed(1)
          : (s.d * 0.001).toFixed(2) + ' / ' + (total * 0.001).toFixed(1)) +
          ' km　' +
          printable(s.score) +
          ' 分　' +
          s.medals +
          ' 胜',
      )
      const storage = book.canSave ? '通过计时线后自动保存。' : '这次浏览器未开放自动保存。'
      text(
        'checkpoint',
        end
          ? '已完成全部 24 段赛道。最高连击 ' + Math.max(book.data.streak, s.peak) + '。'
          : storage +
              ' 本段最佳 ' +
              (book.data.times[s.split] ? book.data.times[s.split].toFixed(2) + ' 秒' : '—'),
      )
      showBoard(s, book)
      text('reset', '回到起点')
      hide('retry', end)
      hide('reset', end || book.at === 0)
    }
    if (!panel && $('stop').contains(document.activeElement)) document.activeElement.blur()
    hide('stop', !panel)
    hide('hud', panel)
    hide('pad', panel)
    mark()
  }
  async function shutter() {
    if (saving || !stage) return
    presentation.invalidate()
    saving = true
    toast('正在保存照片…', 12000)
    try {
      const ratio = 3840 / Math.max(innerWidth, innerHeight)
      const width = Math.round(ratio * innerWidth),
        height = Math.round(ratio * innerHeight)
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))
      const image = stage.capture(game.frame, { width, height })
      save(image, '鹈鹕破风-' + s.route.name + '-' + Math.round(s.d) + 'm.png')
      toast('照片已生成 · ' + width + ' × ' + height)
      sound.effect('shutter')
    } catch {
      toast('照片保存失败，请确认浏览器允许下载。')
    } finally {
      saving = false
      presentation.invalidate()
      mark()
    }
  }
  function action(name) {
    if (name === 'reload') {
      location.reload()
      return
    }
    if (failed || saving) return
    if (name === 'meter' && stage) {
      display.toggleMeter()
      return
    }
    if (name === 'displayBack') {
      graphicsPanel(false)
      return
    }
    if (name === 'graphics' && stage && s.phase === 'run') {
      if (display.opened) {
        graphicsPanel(false, !fromRace)
        if (fromRace) action('resume')
      } else {
        fromRace = !s.pause
        if (fromRace) game.pause(true)
        graphicsPanel(true)
      }
      return
    }
    if (display.opened && name === 'pause' && !fromRace) {
      graphicsPanel(false)
      return
    }
    if (name === 'full') {
      if (!document.fullscreenEnabled) return
      const work = document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen()
      work?.catch(() => toast('浏览器未允许全屏显示'))
      return
    }
    if (name === 'music') {
      const enabled = sound.music()
      if (enabled && !s.pause && s.phase !== 'finish' && stage) engage()
      audioLabel()
      toast(enabled ? (sound.muted ? '配乐已开，按 M 恢复声音' : '配乐已开') : '配乐已关')
      return
    }
    if (name === 'mute') {
      interacted = true
      if (!sound.muted && !sound.ready) engage()
      else sound.toggle()
      if (s.pause || s.phase === 'finish') sound.quiet()
      audioLabel()
      toast(sound.muted ? '声音已关闭' : sound.ready ? '声音已打开' : '浏览器未允许声音')
      return
    }
    if (!stage) return
    if (name === 'sheet' && s.pause) {
      toggleBoard()
      return
    }
    if (game.celebrating && ['resume', 'pause', 'retry', 'report'].includes(name)) {
      game.skip()
      return
    }
    if (name === 'new') {
      if (performance.now() > timeReset) {
        timeReset = performance.now() + 3350
        text('reset', '再点回起点')
        setTimeout(() => {
          if (performance.now() > timeReset) text('reset', '回到起点')
        }, 3355)
        return
      }
      timeReset = 0
      game.restart(true)
      return
    }
    if (name === 'retry') {
      game.restart()
      return
    }
    if (name === 'photo') {
      shutter()
      return
    }
    if (name === 'resume' && s.phase === 'finish') {
      engage()
      game.restart(true)
      return
    }
    if (name === 'pause' || name === 'resume') {
      if (name === 'resume' && !s.pause) return
      if (s.pause) engage()
      game.pause()
      return
    }
    if (s.pause || s.phase === 'finish') return
    if (name === 'hide') {
      cleanView(!clean)
      return
    }
    if (name === 'bell') {
      engage()
      game.bell()
      return
    }
    if (name === 'camera') {
      toast(stage.rig.next(), 1140)
      mark()
    }
    if (name === 'home') {
      stage.rig.home()
      mark()
    }
  }
  function celebrate(type, details) {
    const bad = type === 'impact'
    const gate = type === 'gate' && details.perfect
    const power = bad
      ? 4
      : ['trick', 'launch', 'vault', 'pass'].includes(type)
        ? 3
        : gate || type === 'air'
          ? 2
          : 1
    if (s.clock < priorityEnd && power < priority) return
    if (!bad && !details.points) return
    priority = power
    priorityEnd = s.clock + 0.436
    rewardEnd = s.clock + (bad ? 1.036 : 1.42)
    let what = message[type]
    if (type === 'trick') what = (details.count > 1 ? '双重' : '') + (details.dir ? '侧滚' : '后空翻')
    else if (type === 'pad' && details.level) what = '贴地冲刺'
    else if (type === 'corner' && details.perfect) what = '完美压弯'
    else if (type === 'pass') {
      if (details.count === 3) what = '连超三辆'
      else if (details.launch) what = '尾流弹射'
      else if (details.count === 2) what = '连超两辆'
      else if (details.airborne) what = '飞跃超车'
      else if (details.close) what = '贴身超车'
    } else if (type === 'launch' && details.perfect) what = '完美起跳'
    else if (type === 'gate' && details.perfect)
      what = details.streak > 1 ? '连穿 ' + details.streak + ' 门' : '完美穿旗'
    else if (type === 'touch') what = details.perfect ? '完美落地' : '落地加速'
    text('stunt', what)
    text('plus', bad ? '' : '+' + printable(details.points))
    $('reward').classList.toggle('bad', bad)
    $('reward').classList.remove('hit')
    hide('reward', false)
    const seq = ++slide
    requestAnimationFrame(() => {
      if (seq === slide) $('reward').classList.add('hit')
    })
  }
  function event(kind, state, extra) {
    sound.effect(kind, extra)
    input.pulse(kind, extra)
    if (message[kind]) celebrate(kind, extra)
    if (kind === 'line') {
      text('place', extra.rank === 1 ? '率先冲线' : '第 ' + extra.rank + ' 名冲线')
      text('splitScore', extra.time.toFixed(2) + ' 秒　+' + printable(extra.points))
      const pb = extra.improved && extra.best > 0
      const close = extra.entry?.gap != null && extra.entry.gap < 0.377
      const cup = s.cup.rider
      const place = cup.wins ? '总榜第 ' + cup.place + ' · ' + cup.wins + ' 胜' : ''
      if (extra.leaderChanged && cup.place === 1) text('place', '登上总榜第一')
      hide('pb', !(pb || close || place))
      if (pb) text('pb', '刷新纪录  −' + gain(extra.best - extra.time))
      else text('pb', close ? splitMargin(extra.entry) : place)
      flagEnd = s.clock + 2.62
    }
    if (kind === 'photo' && s.clock < flagEnd) {
      text('pb', splitMargin(extra.entry))
      hide('pb', false)
    }
    if (kind === 'coast') toast(s.route.area.name + ' · ' + s.route.name, 2341)
    if (kind === 'finish' || kind === 'report' || kind === 'pause' || kind === 'restart') {
      presentation.invalidate()
      if (kind === 'restart') {
        rewardEnd = flagEnd = priorityEnd = 0
        cueKey = ''
        input.empty()
        stage.rig.reset()
        toast('')
      }
      overlay()
    }
    mark()
  }
  function hint() {
    const next = s.next
    const remains = (next?.at ?? total) - s.d
    const pad = device === 'pad'
    const touch = !pad && (device === 'touch' || innerWidth <= 703)
    const boost = pad ? '扣住 RT 冲刺' : touch ? '按住冲刺' : '按住 W 冲刺'
    const jump = pad ? '按 A' : touch ? '点起跳' : '按空格'
    const roll = canTrick(s) && !s.flips && (s.vy > 0 || s.lift > 4.43)
    const goal = next ? next.z - s.lane : 0
    const curve = s.corner
    const bend = curve.bend
    const atRamp = next?.type === 'ramp' && remains < 37 && !s.air
    const warning =
      next?.type === 'hurdle' && remains < 47 && Math.abs(goal) < next.width * 0.5 + 0.576 && !s.air
    let tag = '',
      detail = ''
    if (s.since < 1.989) {
      tag = '抢第一'
      detail = boost + '超车'
    } else if (warning) {
      tag = '路障'
      detail = jump + '跳过'
    } else if (next?.alternate && remains < 68 && remains > 28 && !s.air) {
      tag = '双线'
      detail = next.alternate.z < next.z ? '左冲刺 · 右起跳' : '左起跳 · 右冲刺'
    } else if (atRamp && insidePlate(next, s.lane)) {
      tag = '冲刺带'
      detail = '保持路线'
    } else if (atRamp && s.pump > 0.3) {
      tag = '蓄力'
      detail = '保持路线'
    } else if (atRamp && canPreload(s)) {
      tag = '跳台'
      detail = jump + '助跳'
    } else if (atRamp) {
      tag = '跳台'
      detail = Math.abs(goal) < next.width * 0.5 ? '对准箭头' : goal > 0 ? '向右靠' : '向左靠'
    } else if (s.air && roll && s.tricks < 3) {
      tag = '空中'
      detail = pad ? '再按 A 翻转' : touch ? '再点一次翻转' : '再按空格翻转'
    } else if (remains < 53 && next?.type === 'gate' && Math.abs(goal) > 0.934 && s.since < 36) {
      tag = goal > 0 ? '向右' : '向左'
      detail = '穿过金色旗门'
    } else if (s.since < 9 && !s.air && !interacted) {
      tag = '超车'
      detail = boost
    } else if (
      bend &&
      !curve.spent &&
      !s.air &&
      curve.count < 3 &&
      s.since < 161 &&
      bend.at - s.d < 65 &&
      next?.type !== 'hurdle'
    ) {
      tag = curve.valid ? '压弯' : bend.side < 0 ? '向左' : '向右'
      detail = curve.valid ? '稳住内线' : '贴青色弯道'
    } else if (s.grace > 0.53 && !s.charged && !s.air && s.energy > 8 && s.since > 7.8) {
      tag = '尾流'
      detail = boost + '超车'
    } else if (s.draft > 0.662 && s.energy > 18 && !s.charged && !s.air && s.since < 58) {
      tag = '尾流'
      detail = boost
    } else if (next?.type === 'line' && remains < 120) {
      tag = '计时线'
      detail = s.energy > 5 && !s.charged ? boost : '还剩 ' + Math.ceil(remains) + ' 米'
    }
    const key = tag + detail
    if (cueKey !== key) {
      cueKey = key
      hide('target', !tag)
      text('cue', tag)
      text('hint', detail)
      $('target').classList.toggle('warn', warning)
      $('target').classList.toggle('bend', tag === '压弯' || detail === '贴青色弯道')
    }
    text(
      'jumpText',
      s.spin ? '翻转中' : s.air ? (roll ? '再按翻转' : '按住展翼') : s.pump ? '蓄力中' : '起跳展翼',
    )
    text('brakeText', s.air ? '俯冲' : '刹车')
    $('jump').classList.toggle('call', warning || (canPreload(s) && !s.pump) || roll)
  }
  const marks = [...q('#ruler i')]
  function paint() {
    if (!stage || s.pause || s.phase === 'finish') return
    display.paint()
    if (device !== mode()) {
      device = mode()
      body.dataset.controller = device
      const face = device === 'pad'
      for (const [selector, key] of [
        ['turbo', face ? 'RT' : 'W'],
        ['brake', face ? 'LT' : 'S'],
        ['jump', face ? 'A' : '空格'],
      ]) {
        $(selector).querySelector('kbd').textContent = key
      }
    }
    text('speed', Math.round(s.v * 3.6))
    text('level', Math.round(s.energy))
    text('position', s.rank)
    text('venue', s.route.name)
    text('order', digits(s.route.i + 1))
    text('distance', printable(game.left) + ' m')
    text('points', shortScore(s.score, innerWidth < 788))
    $('tally').classList.toggle('large', s.score >= 100000)
    text('clock', timecode(s.clock - s.splitAt))
    text('delta', gap(s))
    $('delta').classList.toggle('ahead', s.rank === 1)
    hide('chainTime', s.count < 1)
    if (s.count) fill('remain', s.comboTimer / 5.219)
    text('multiplier', '× ' + s.multiplier)
    text('chain', s.count > 0 ? s.count + ' 连击' : '总分')
    const ready = s.grace > 0
    text(
      'charge',
      ready
        ? '尾流就绪'
        : s.draft > 0.43
          ? '尾流充能'
          : s.charged
            ? '冲刺中'
            : s.energy < 3
              ? '蓄能中'
              : '冲刺能量',
    )
    $('rpm').classList.toggle('wake', ready)
    hide('tow', s.wheel <= 0.012)
    if (s.wheel > 0.012) fill('tow', s.wheel)
    fill('energy', s.energy * 0.01)
    fill('bar', 1 - game.left / splitLength)
    for (let i = 0; i < marks.length; i++) {
      const r = clamp((s.pack[i].d - s.split * splitLength) / splitLength)
      marks[i].style.left = (r * 100).toFixed(2) + '%'
    }
    body.toggleAttribute('data-boost', s.charged)
    hide('aero', !s.air || s.airTime < 0.16)
    if (s.air) text('flightMetres', Math.floor(s.airMeters) + ' m')
    hide('reward', s.clock >= rewardEnd)
    hide('split', s.clock >= flagEnd)
    if (!clean) hint()
    body.toggleAttribute('data-crossed', s.clock < flagEnd)
  }
  function getControls() {
    const result = input.pad()
    if (stage && reverse !== result.back) {
      reverse = result.back
      stage.rig.back(reverse)
    }
    return result
  }
  function progress(done, task) {
    if (failed) return
    text('amount', Math.round(done * 100) + '%')
    text('preparing', task)
    fill('loaded', done)
  }
  function ready(world) {
    stage = world
    display.redraw()
    overlay()
    if (earlyLeap !== null) {
      leap(earlyLeap)
      earlyLeap = null
    }
    hide('load', true)
    paint()
    mark()
  }
  function fail(e) {
    if (failed) return
    failed = true
    sound.quiet()
    console.error(e)
    hide('load', true)
    hide('hud', true)
    hide('pad', true)
    hide('stop', true)
    hide('failure', false)
    text('error', e?.message?.slice(0, 430) || '请开启浏览器硬件加速，重新载入赛道。')
  }
  const support = document.fullscreenEnabled
  for (const el of q('[data-act=full]')) el.hidden = !support
  document.addEventListener('fullscreenchange', () => {
    for (const button of q('[data-act=full]'))
      setIcon(button.firstElementChild, document.fullscreenElement ? 'restore' : 'full')
  })
  document.addEventListener('visibilitychange', () => {
    input.empty()
    if (document.hidden) {
      before = s.pause
      sound.quiet()
    } else if (!before) mark()
  })
  window.addEventListener('pagehide', () => sound.quiet())
  engrave()
  audioLabel()
  hide('target', true)
  return {
    action,
    display,
    ready,
    progress,
    fail,
    event,
    paint,
    getControls,
    get frozen() {
      return saving || s.pause || (s.phase === 'finish' && !game.celebrating) || failed
    },
    get failed() {
      return failed
    },
    get photo() {
      return saving
    },
    get airborne() {
      return smooth(0.07, 2.017, s.lift)
    },
  }
}
