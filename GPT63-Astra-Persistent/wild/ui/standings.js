import { digits, routes, splits, splitsPerLeg } from '../race/course.js'
import { jersey } from '../race/peloton.js'
import { classification } from '../race/league.js'
const nicknames = ['你', '追风手', '飞跃手', '冲线手']
const $ = (name) => document.getElementById(name)
const set = (name, word) => {
  $(name).textContent = word
}
function node(name, text) {
  const el = document.createElement(name)
  if (text != null) el.textContent = String(text)
  return el
}
export function tourTime(n) {
  const tick = Math.max(0, Math.floor(n * 10 + 1e-6))
  return (
    Math.floor(tick / 36000) +
    ':' +
    digits(Math.floor(tick / 600) % 60) +
    ':' +
    digits(Math.floor(tick / 10) % 60) +
    '.' +
    (tick % 10)
  )
}
export function splitMargin(entry) {
  if (!entry || entry.gap == null) return ''
  const dt = entry.gap
  if (dt === 0) return '同时冲线'
  const tiny = dt < 0.001
  return (
    (entry.rank === 1 ? '领先' : '落后') + (tiny ? '不足 0.001' : ' ' + dt.toFixed(dt < 1 ? 3 : 2)) + ' 秒'
  )
}
export function gain(delta) {
  const ticks = Math.round(Math.max(0, delta) * 1000)
  if (ticks < 10) return ticks < 1 ? '不足 0.001 秒' : (ticks / 1000).toFixed(3) + ' 秒'
  if (ticks < 60000) return (ticks / 1000).toFixed(2) + ' 秒'
  const h = Math.floor(ticks / 3600000),
    minutes = Math.floor(ticks / 60000) % 60
  return (
    (h ? h + ' 小时 ' : '') + (minutes ? minutes + ' 分 ' : '') + ((ticks % 60000) / 1000).toFixed(1) + ' 秒'
  )
}
function ledgerRow(data, lead) {
  const row = node('li')
  row.dataset.racer = data.id
  row.append(node('b', data.wins ? data.place : '—'))
  const tag = node('span', jersey(data.id))
  row.append(tag, node('strong', nicknames[data.id]))
  const track = node('div')
  const meter = node('i')
  track.setAttribute('aria-hidden', 'true')
  meter.style.transform = 'scaleX(' + data.wins / Math.max(1, lead) + ')'
  track.append(meter)
  row.append(track, node('em', data.wins + ' 胜'))
  return row
}

function splitChart(results, index) {
  const route = routes[Math.floor(index / splitsPerLeg)]
  set('coastName', route.name + '　每次冲线名次')
  const history = $('splitPlaces')
  const items = []
  const start = route.i * splitsPerLeg
  for (let j = 0; j < splitsPerLeg; j++) {
    const lap = results[start + j]
    const item = node('li', lap ? lap.rank : '·')
    let hint = '第 ' + (start + j + 1) + ' 条计时线'
    if (lap) {
      const margin = splitMargin(lap)
      hint += '　第 ' + lap.rank + ' 名　' + lap.seconds.toFixed(3) + ' 秒　' + margin
      item.dataset.place = lap.rank
    }
    item.title = hint
    item.setAttribute('aria-label', hint)
    items.push(item)
  }
  history.replaceChildren(...items)
  const line = results[index]
  set('lastPosition', line ? '第 ' + line.rank + ' 名　' + line.seconds.toFixed(3) + ' 秒' : '')
  set('lastMargin', splitMargin(line))
}
export function showBoard(s, book) {
  const previous = !s.cup.count && book.data.previous
  const results = previous ? previous.results : s.results
  const stats = previous ? classification(results) : s.cup
  const end = s.phase === 'finish'
  const exists = !!stats.count
  $('sheet').hidden = !exists
  $('sheetButton').hidden = !exists || end
  $('stop').classList.toggle('stats', end)
  $('sheetButton').setAttribute('aria-expanded', 'false')
  set('sheetButton', '看总榜')
  if (!exists) return
  const panel = $('sheet')
  panel.scrollTop = 0
  const partial = results.length > stats.count
  const finished = end || previous
  const seconds = stats.seconds + (finished ? 0 : Math.max(0, s.clock - s.splitAt))
  const rank = stats.rider
  set('rankingName', previous ? '上一场总榜' : partial ? '已记录的赛段' : end ? '总成绩' : '总榜')
  set('personalRank', rank.wins ? '第 ' + rank.place + ' 名' : '暂无胜场')
  set('leagueCount', '已过 ' + stats.count + ' / ' + splits)
  set('tourTime', tourTime(seconds))
  set('timeLabel', partial ? '已记录用时' : finished ? '全程用时' : '累计用时')
  $('league').replaceChildren(...stats.table.map((x) => ledgerRow(x, stats.table[0].wins)))
  const index = results.findLastIndex(Boolean)
  splitChart(results, index)
  const fastest = book.data.fastest
  const pb = stats.complete && end && s.earlierBest > 0 && seconds < s.earlierBest
  const awarded = stats.complete && rank.place === 1
  const record = $('fastest')
  record.hidden = !fastest
  if (fastest) {
    record.textContent = pb
      ? '新纪录　快了 ' + gain(s.earlierBest - seconds)
      : '全程最佳 ' + tourTime(fastest) + '　夺冠 ' + book.data.titles + ' 次'
  }
  if (end) {
    set('title', awarded ? '全程冠军' : partial ? '全程冲线' : '总榜第 ' + rank.place + ' 名')
    set('checkpoint', '最高连击 ' + s.peak + '　全程最高分 ' + book.data.best.toLocaleString('en-US'))
  }
}
export function toggleBoard() {
  const enabled = $('stop').classList.toggle('stats')
  $('sheetButton').setAttribute('aria-expanded', String(enabled))
  set('sheetButton', enabled ? '看操作' : '看总榜')
}
