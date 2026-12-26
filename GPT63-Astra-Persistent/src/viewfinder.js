import { frame, gate, magnify, reframe } from './framing.js'

const formats = [
  ['原幅', null],
  ['横屏', 16 / 9],
  ['竖屏', 9 / 16],
  ['方形', 1],
  ['宽银幕', 21 / 9],
]
const fingerSpan = (a, b, aspect) => Math.max(0.0001, Math.hypot((a.x - b.x) * aspect, a.y - b.y))
const middle = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

// Keep the original shot and the game untouched. Only the translucent
// mask moves during composition. No WebGL work runs until the shutter.
export function viewfinder(host, photo, aspect, onExit, expose, release) {
  const studio = document.createElement('div')
  studio.className = 'viewfinder'
  studio.innerHTML = `
    <div class="vfStrip">
      <button type="button" class="vfBack">‹ 返回快照</button>
      <span class="vfSize"></span>
      <button type="button" class="vfReset">复位</button>
    </div>
    <div class="vfWindow" tabindex="0" role="group" aria-label="取景框，方向键移动，加减键缩放" aria-describedby="vfNotes">
      <img draggable="false" alt="快门时的画面">
      <div class="vfSelection">
        <i></i><i></i><i></i><i></i>
      </div>
    </div>
    <div class="vfPanel">
      <div class="vfFormats" role="group" aria-label="画幅">${formats
        .map(([name], i) => `<button type="button" data-format="${i}">${name}</button>`)
        .join('')}</div>
      <label class="vfZoom">放大
        <input type="range" aria-label="取景放大倍数" min="1" max="4" step=".01" value="1">
        <span></span>
      </label>
      <p id="vfNotes">拖动取景框，滚轮或双指缩放。选区将重新渲染。</p>
      <div class="vfFooter">
        <label><input type="checkbox"> 无损 PNG</label>
        <div class="vfSave" aria-live="polite"><button type="button" class="printLarge vfRender">制作超清照片</button></div>
      </div>
    </div>`
  host.append(studio)
  const get = (q) => studio.querySelector(q)
  const lens = get('.vfWindow'),
    mask = get('.vfSelection'),
    size = get('.vfSize'),
    zoom = get('input[type=range]'),
    reset = get('.vfReset'),
    png = get('input[type=checkbox]'),
    print = get('.vfRender'),
    formatsUI = [...studio.querySelectorAll('[data-format]')]
  const fingers = new Map()
  let selected = 0,
    box = frame(aspect),
    active = true,
    busy = false,
    link = null
  lens.style.aspectRatio = String(aspect)
  lens.style.setProperty('--photo-ratio', aspect)
  get('img').src = photo
  function clearExport() {
    if (link) {
      release(link)
      link = null
    }
    print.hidden = false
    print.textContent = '制作超清照片'
  }
  function refresh(next) {
    if (busy || !active) return
    clearExport()
    box = next
    Object.assign(mask.style, {
      width: box.width * 100 + '%',
      height: box.height * 100 + '%',
      left: box.x * 100 + '%',
      top: box.y * 100 + '%',
    })
    zoom.value = box.scale.toFixed(2)
    get('.vfZoom span').textContent = box.scale.toFixed(2) + '×'
    const { width, height } = gate(box)
    size.textContent = width + ' × ' + height
    formatsUI.forEach((b, i) => b.setAttribute('aria-pressed', String(i === selected)))
  }
  formatsUI.forEach((button, i) => {
    button.onclick = () => {
      selected = i
      refresh(reframe(aspect, box, formats[i][1] || aspect))
    }
  })
  zoom.oninput = () => refresh(reframe(aspect, box, box.ratio, Number(zoom.value)))
  png.onchange = clearExport
  reset.onclick = () => {
    selected = 0
    refresh(frame(aspect))
  }
  function position(e) {
    const rect = lens.getBoundingClientRect()
    return { x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height }
  }
  function shift(dx, dy) {
    refresh(reframe(aspect, box, box.ratio, box.scale, dx, dy))
  }
  lens.onpointerdown = (e) => {
    if (busy || e.button !== 0 || fingers.size >= 2) return
    lens.setPointerCapture(e.pointerId)
    const p = position(e)
    if (
      !fingers.size &&
      (p.x < box.x || p.x > box.x + box.width || p.y < box.y || p.y > box.y + box.height)
    )
      refresh(frame(aspect, box.ratio, box.scale, p.x, p.y))
    fingers.set(e.pointerId, p)
  }
  lens.onpointermove = (e) => {
    if (busy || !fingers.has(e.pointerId)) return
    const prev = fingers.get(e.pointerId)
    const curr = position(e)
    fingers.set(e.pointerId, curr)
    if (fingers.size < 2) return shift(curr.x - prev.x, curr.y - prev.y)
    const other = [...fingers.values()].find((p) => p !== curr)
    const a = middle(prev, other)
    const b = middle(curr, other)
    const factor = fingerSpan(curr, other, aspect) / fingerSpan(prev, other, aspect)
    box = magnify(aspect, box, box.scale * factor, a.x, a.y)
    shift(b.x - a.x, b.y - a.y)
  }
  lens.onpointerup = lens.onpointercancel = lens.onlostpointercapture = (e) => fingers.delete(e.pointerId)
  lens.onwheel = (e) => {
    e.preventDefault()
    const p = position(e)
    refresh(magnify(aspect, box, box.scale * Math.exp(-e.deltaY * 0.0017), p.x, p.y))
  }
  lens.ondblclick = () => refresh(frame(aspect, box.ratio))
  lens.onkeydown = (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey || busy) return
    const step = e.shiftKey ? 0.05 : 0.01
    if (e.key === 'ArrowLeft') shift(-step, 0)
    else if (e.key === 'ArrowRight') shift(step, 0)
    else if (e.key === 'ArrowUp') shift(0, -step)
    else if (e.key === 'ArrowDown') shift(0, step)
    else if (['+', '=', '-'].includes(e.key))
      refresh(reframe(aspect, box, box.ratio, box.scale + (e.key === '-' ? -0.1 : 0.1)))
    else return
    e.preventDefault()
  }
  function lock(value) {
    busy = value
    fingers.clear()
    studio.classList.toggle('vfBusy', value)
    for (const ctrl of [reset, zoom, png, print, ...formatsUI]) ctrl.disabled = value
  }
  print.onclick = async () => {
    if (!active || busy) return
    lock(true)
    try {
      link = await expose(print, box, png.checked, () => !active)
      if (link && active) {
        print.hidden = true
        get('.vfSave').append(link)
        link.focus({ preventScroll: true })
      }
    } finally {
      if (active) lock(false)
    }
  }
  function close() {
    if (!active) return
    active = false
    clearExport()
    studio.remove()
  }
  get('.vfBack').onclick = () => {
    close()
    onExit()
  }
  refresh(box)
  lens.focus({ preventScroll: true })
  return close
}
