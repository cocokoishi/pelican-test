import { T } from '../shape.js'
import { routes, LEG } from '../routes.js'
import { stories } from '../encounters/schedule.js'
import { table } from './table.js'
import { page, flatSpread } from './paper.js'
import { documentFile, jpeg } from './pdf.js'
import { leaves, spread, step, lastFace } from './turn.js'

const format = (i) => String(i).padStart(2, '0')
const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>'
const down =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>'
const tabs = ['封面', ...routes.map((r) => format(r.i + 1) + '　' + r.name), '封底 · 旅程统计']
const smooth = (k) => k * k * (3 - 2 * k)
const clamp = (x) => Math.min(1, Math.max(0, x))
function save(file, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}
export function keepsake(renderer, trip, invalidate) {
  let active = false,
    stage,
    face = 0,
    textures = new Map(),
    motion = null,
    dirty = false,
    loading = false
  let exit = null,
    serial = 0,
    grip = null,
    job = false,
    hideTimer
  const root = document.createElement('section')
  root.hidden = true
  root.id = 'folio'
  root.setAttribute('aria-label', '环岛纪念册')
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-modal', 'true')
  root.innerHTML = `
 <div id="leafArea" aria-label="点击或左右滑动翻页"></div>
 <div id="folioBar">
  <button id="folioExit" title="合上纪念册 (Esc)">${arrow}<span>合上纪念册</span></button>
  <b>Pelican</b>
  <div>
   <button id="folioPhoto" title="保存本页">${down}<span>保存本页</span></button>
   <button id="folioPDF" title="导出完整纪念册 PDF">${down}整本 PDF</button>
  </div>
 </div>
 <div id="folioFoot">
   <button id="leafPrev" aria-label="上一页">${arrow}</button>
   <select aria-label="跳至指定邮路" id="folioIndex">${tabs.map((s, i) => '<option value="' + i + '">' + s + '</option>').join('')}</select>
   <button id="leafNext" aria-label="下一页">${arrow}</button>
 </div>
 <div id="folioMessage" role="status" hidden></div>
 <div id="folioLive" aria-live="polite"></div>`
  document.body.appendChild(root)
  const $ = (s) => root.querySelector(s)
  const area = $('#leafArea'),
    status = $('#folioMessage'),
    index = $('#folioIndex')
  const portrait = () => innerWidth / innerHeight < 1.03
  function say(message, delay = 2000) {
    clearTimeout(hideTimer)
    status.hidden = false
    status.textContent = message
    if (delay > 0) hideTimer = setTimeout(() => (status.hidden = true), delay)
  }
  function note() {
    $('#leafNext').disabled = face === lastFace
    $('#leafPrev').disabled = face === 0
    index.value = spread(face)
    const part = face > 0 && face < lastFace && portrait() ? (face % 2 ? ' · 剧照' : ' · 信件') : ''
    const i = spread(face) - 1
    let caption = tabs[spread(face)] + part
    if (i >= 0 && i < routes.length) {
      const delivered = trip.progress >= (i + 1) * LEG
      if (!portrait() || face % 2) caption += '。' + stories[i].name + '。' + stories[i].note
      if (!portrait() || !(face % 2))
        caption +=
          '。致' +
          routes[i].to +
          '。' +
          (delivered ? routes[i].letter : '送达后可拆信。') +
          '已收集 ' +
          trip.score(i) +
          ' 枚邮戳。'
    } else if (face === 49)
      caption +=
        '。共骑行 ' +
        (trip.progress / 1000).toFixed(2) +
        ' 公里。送达 ' +
        Math.floor(trip.progress / LEG) +
        ' 封信。'
    $('#folioLive').textContent = caption
    area.dataset.face = face
  }
  function get(key) {
    if (key === null) return Promise.resolve(null)
    if (!textures.has(key)) {
      const build = page(key, trip).then((canvas) => {
        const texture = new T.CanvasTexture(canvas)
        texture.colorSpace = T.SRGBColorSpace
        texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4)
        return texture
      })
      textures.set(key, build)
    }
    return textures.get(key)
  }
  function purge(all = false) {
    for (const [key, pending] of textures)
      if (all || Math.abs(key - face) > 4) {
        textures.delete(key)
        pending
          .then((t) => {
            t.dispose()
            t.image.width = t.image.height = 1
          })
          .catch(() => {})
      }
  }
  async function prepare(from, to, handle = null) {
    if (loading || motion) return
    loading = true
    const token = serial,
      views = leaves(from, to)
    try {
      const surfaces = {}
      for (const [role, key] of Object.entries(views)) {
        if (role === 'reverse') continue
        surfaces[role] = await get(key)
        if (!active || token !== serial) return
      }
      stage.lay(surfaces)
      if (from !== to) motion = { from, to, phase: 0, elapsed: 0, handle, ended: false }
      else {
        purge()
        note()
      }
      dirty = true
    } catch {
      if (token === serial) say('无法展开这一页，请重新打开纪念册。')
    } finally {
      if (token === serial) loading = false
    }
  }
  function go(to, handle = null) {
    if (!active || loading || motion || to === face) return
    if (!job) status.hidden = true
    prepare(face, to, handle)
  }
  function stepBy(direction, handle = null) {
    go(step(face, direction, portrait()), handle)
  }
  function close() {
    if (!active) return
    serial++
    active = false
    root.hidden = true
    motion = grip = null
    document.body.classList.remove('reading')
    stage.clear()
    purge(true)
    loading = job = false
    clearTimeout(hideTimer)
    invalidate()
    exit?.()
    exit = null
  }
  async function open(returnTo) {
    if (active) return
    exit = returnTo
    stage ??= table()
    active = true
    serial++
    face = 0
    motion = null
    grip = null
    job = loading = false
    dirty = true
    root.hidden = false
    document.body.classList.add('reading')
    document.querySelector('dialog').close()
    $('#folioExit').focus({ preventScroll: true })
    $('#folioPDF').disabled = $('#folioPhoto').disabled = false
    note()
    say('点击书封或向左滑动翻页', 2600)
    await document.fonts.ready
    if (active) await prepare(face, face)
  }
  function draw(dt, invalidated) {
    if (!dirty && !invalidated && !motion) return
    dirty = false
    let k = 0,
      from = face,
      to = face
    const m = motion
    if (m) {
      from = m.from
      to = m.to
      if (m.handle && !m.handle.up) {
        m.phase = m.handle.amount
      } else {
        if (!m.ended) {
          m.ended = true
          m.initial = m.phase
          m.goal = m.handle && m.handle.amount < 0.225 ? 0 : 1
          if (m.handle?.up && m.handle.amount > 0.75) m.initial = Math.max(m.initial, 0.62)
        }
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
        const duration = reduced ? 0.035 : 0.231 + 0.604 * Math.abs(m.goal - m.initial)
        m.elapsed += Math.min(0.075, dt)
        m.phase = m.initial + (m.goal - m.initial) * smooth(clamp(m.elapsed / duration))
        if (m.elapsed >= duration) {
          face = m.goal ? to : from
          motion = null
          note()
          prepare(face, face)
        }
      }
      k = m.phase
    }
    stage.draw(renderer, { from, to, k, portrait: portrait(), aspect: innerWidth / innerHeight })
  }
  async function exportFile(pdf) {
    if (job || loading || motion) return
    job = true
    const token = serial
    const cancelled = () => !active || token !== serial
    const n = spread(face)
    status.hidden = false
    $('#folioPhoto').disabled = $('#folioPDF').disabled = true
    try {
      const result = pdf
        ? await documentFile(
            (i) => flatSpread(i, trip),
            (i, count) => say('正在装订　' + i + ' / ' + count, 0),
            cancelled,
          )
        : await jpeg(await flatSpread(n, trip))
      if (result && !cancelled()) {
        save(result, pdf ? 'Pelican-环岛纪念册.pdf' : 'Pelican-' + tabs[n] + '.jpg')
        say(pdf ? '纪念册已装订' : '已保存本页')
      }
    } catch {
      if (!cancelled()) say('未能导出纪念册，请再次尝试。')
    } finally {
      if (token === serial) {
        job = false
        $('#folioPhoto').disabled = $('#folioPDF').disabled = false
      }
    }
  }
  area.onpointerdown = (e) => {
    if (grip || loading || motion || e.button !== 0) return
    grip = { id: e.pointerId, x: e.clientX, y: e.clientY, amount: 0, dir: 0, up: false }
    area.setPointerCapture(e.pointerId)
  }
  area.onpointermove = (e) => {
    if (grip?.id !== e.pointerId) return
    const delta = grip.x - e.clientX
    if (!grip.dir && Math.abs(delta) > 8) {
      grip.dir = Math.sign(delta)
      stepBy(grip.dir, grip)
    }
    if (grip.dir)
      grip.amount = clamp(
        (grip.dir * delta) / Math.max(124, Math.min(innerWidth * 0.59, innerHeight * 0.829)),
      )
  }
  function release(e) {
    const g = grip
    if (!g || e.pointerId !== g.id) return
    grip = null
    if (e.type !== 'pointerup') g.amount = 0
    else if (!g.dir) stepBy(face === 0 ? 1 : face === lastFace ? -1 : e.clientX < innerWidth * 0.5 ? -1 : 1)
    g.up = true
  }
  area.onpointercancel = area.onpointerup = area.onlostpointercapture = release
  $('#leafPrev').onclick = () => stepBy(-1)
  $('#leafNext').onclick = () => stepBy(1)
  $('#folioExit').onclick = close
  $('#folioPhoto').onclick = () => exportFile(false)
  $('#folioPDF').onclick = () => exportFile(true)
  index.onchange = () => {
    const i = +index.value
    go(i === 0 ? 0 : 2 * i - 1)
    index.blur()
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (!active || e.altKey || e.ctrlKey || e.metaKey) return
      e.stopPropagation()
      if (e.target === index && e.key !== 'Escape') return
      if (e.key === 'Tab' || e.key === 'Enter') return
      const action = {
        escape: close,
        n: close,
        arrowleft: () => stepBy(-1),
        arrowright: () => stepBy(1),
        ' ': () => stepBy(1),
        home: () => go(0),
        end: () => go(lastFace),
        p: () => exportFile(false),
      }[e.key.toLowerCase()]
      if (action) {
        e.preventDefault()
        if (!e.repeat) action()
      }
    },
    true,
  )
  return {
    draw,
    open,
    get busy() {
      return loading || !!motion
    },
    get active() {
      return active
    },
  }
}
