import record from './story.mp3'
import letter from './letter.webp'
import stills from './stills.json' with { type: 'json' }
import { stories } from './schedule.js'
import { fps, frames, shoot, shots, take } from './timeline.js'

const duration = frames / fps
const clamp = (t) => Math.max(0, Math.min(duration, t))
const pad = (n) => String(n).padStart(2, '0')
const stamp = (t) => Math.floor(t / 60) + ':' + pad(Math.floor(t % 60))
const svg = (path) => '<svg aria-hidden="true" viewBox="0 0 24 24">' + path + '</svg>'
const icons = {
  exit: '<path d="M19 12H4m6-6-6 6 6 6"/>',
  play: '<path fill="currentColor" d="M7 4l13 8-13 8z"/>',
  pause: '<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6m3-9q6 6 0 12"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  full: '<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6-5v5h-5"/>',
}
function button(id, title, icon) {
  return (
    '<button id="' +
    id +
    '" class="cinemaButton" title="' +
    title +
    '" aria-label="' +
    title +
    '">' +
    svg(icons[icon]) +
    '</button>'
  )
}
// The mix is our media clock. At uneven frame rates always show the camera
// position for the actual playhead, including after a seek or a tab change.
export function cinema(stage = null, trip = null, invalidate = () => {}) {
  const layer = document.createElement('section')
  layer.id = 'cinema'
  layer.hidden = true
  layer.setAttribute('aria-label', stage ? '一分钟环岛电影' : '一分钟配乐相册')
  layer.innerHTML = `
 <img id="cinemaStill" alt="" hidden>
 <div id="cinemaBar">
  ${button('cinemaExit', '返回奇遇 (Esc)', 'exit')}
  <div id="cinemaTitle"></div>
  <div class="cinemaRight">
   ${button('cinemaSave', '保存当前画面 (P)', 'download')}
   ${button('cinemaFull', '全屏 (F)', 'full')}
  </div>
 </div>
 <div id="cinemaControls">
  ${button('cinemaPlay', '暂停或继续 (空格)', 'pause')}
  <input id="cinemaSeek" type="range" min="0" max="60" value="0" step="0.01" aria-label="放映进度">
  <span id="cinemaTime">0:00 / 1:00</span>
  ${button('cinemaSound', '静音 (M)', 'sound')}
 </div>`
  document.body.appendChild(layer)
  const media = new Audio()
  media.id = 'cinemaMusic'
  media.preload = 'none'
  media.hidden = true
  layer.appendChild(media)
  const $ = (s) => layer.querySelector(s)
  const bar = $('#cinemaSeek'),
    still = $('#cinemaStill'),
    play = $('#cinemaPlay')
  let active = false,
    close,
    prior = -1,
    last = -1,
    fade,
    off = false,
    suspended = false,
    drawn = false
  const current = () => clamp(media.currentTime)
  function reveal() {
    layer.classList.remove('asleep')
    clearTimeout(fade)
    if (!media.paused && !off) fade = setTimeout(() => layer.classList.add('asleep'), 2590)
  }
  function setMuted(value) {
    media.muted = value
    const b = $('#cinemaSound')
    b.innerHTML = svg(icons[value ? 'mute' : 'sound'])
    b.title = value ? '开启声音 (M)' : '静音 (M)'
    b.setAttribute('aria-label', b.title)
  }
  function draw(invalidated = false) {
    if (!active) return
    const t = current()
    if (t === last && !invalidated) return
    last = t
    const id = stage ? shoot(stage, t * fps, trip.outfit) : take(t * fps).id
    drawn = true
    if (id !== prior) {
      const caption = stories[id]?.name ?? '最后一封信'
      $('#cinemaTitle').textContent = pad(id + 1) + '　' + caption
      if (!stage) {
        still.src = stills[id] || letter
        still.alt = caption
        still.hidden = false
      }
      prior = id
    }
    bar.value = t
    const text = stamp(t) + ' / 1:00'
    $('#cinemaTime').textContent = text
    bar.setAttribute('aria-valuetext', text)
  }
  function stop() {
    if (!active) return
    active = false
    media.pause()
    clearTimeout(fade)
    document.body.classList.remove('showing')
    layer.hidden = true
    invalidate()
    close?.()
    close = null
  }
  function resume() {
    if (media.ended) media.currentTime = 0
    media.play().catch((e) => {
      if (e.name === 'AbortError' || !active) return
      $('#cinemaTitle').textContent = '请点击播放键开始放映'
      reveal()
    })
  }
  function launch(whenDone) {
    if (!media.hasAttribute('src')) media.src = record
    close = whenDone
    prior = last = -1
    drawn = false
    suspended = off = false
    active = true
    layer.hidden = false
    document.body.classList.add('showing')
    media.currentTime = 0
    setMuted(media.muted)
    resume()
    play.focus({ preventScroll: true })
    if (!stage) draw()
    reveal()
  }
  function toggle() {
    if (media.paused) resume()
    else media.pause()
    reveal()
  }
  function transport() {
    play.innerHTML = svg(icons[media.paused ? 'play' : 'pause'])
    play.setAttribute('aria-label', media.paused ? '播放' : '暂停')
    if (active) reveal()
  }
  function seek(t) {
    media.currentTime = clamp(t)
    if (!stage) draw()
    reveal()
  }
  function skip(direction) {
    const index = take(current() * fps).id
    const next = Math.max(0, Math.min(shots.length - 1, index + direction))
    seek(shots[next].offset / fps)
  }
  function save() {
    if (!drawn) return
    const link = document.createElement('a')
    if (stage) {
      const { renderer, scene, camera } = stage
      renderer.render(scene, camera)
      link.href = renderer.domElement.toDataURL('image/jpeg', 0.97)
    } else link.href = still.src
    link.download =
      'Pelican-' +
      pad(prior + 1) +
      '-' +
      (stories[prior]?.name || '最后一封信') +
      (stage ? '.jpg' : '.webp')
    link.click()
  }
  async function full() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      $('#cinemaFull').hidden = true
    }
  }
  if (!document.fullscreenEnabled) $('#cinemaFull').hidden = true
  $('#cinemaExit').onclick = stop
  $('#cinemaPlay').onclick = toggle
  $('#cinemaFull').onclick = full
  $('#cinemaSave').onclick = save
  $('#cinemaSound').onclick = () => {
    setMuted(!media.muted)
    reveal()
  }
  bar.oninput = () => seek(+bar.value)
  layer.onpointermove = () => {
    if (!off) reveal()
  }
  layer.onpointerdown = () => {
    off = false
    reveal()
  }
  layer.onclick = (e) => {
    if (e.target === layer || e.target === still) {
      if (e.pointerType !== 'touch') toggle()
      else reveal()
    }
  }
  media.onended = stop
  media.onpause = media.onplay = transport
  if (!stage) media.ontimeupdate = () => draw()
  document.addEventListener('visibilitychange', () => {
    if (!active) return
    if (document.hidden) {
      suspended = !media.paused
      media.pause()
    } else if (suspended) {
      suspended = false
      resume()
    }
  })
  window.addEventListener(
    'keydown',
    (e) => {
      if (!active || e.altKey || e.metaKey || e.ctrlKey) return
      e.stopPropagation()
      if (e.key === 'Tab') {
        reveal()
        return
      }
      if (e.target === bar && e.key.startsWith('Arrow')) return
      if (e.key === 'Enter' && e.target.closest?.('button')) return
      const key = e.key.toLowerCase()
      const action = {
        escape: stop,
        ' ': toggle,
        arrowright: () => skip(1),
        arrowleft: () => skip(-1),
        m: () => setMuted(!media.muted),
        p: save,
        f: full,
        h: () => {
          off = !layer.classList.contains('asleep')
          layer.classList.toggle('asleep', off)
        },
      }[key]
      if (action) {
        e.preventDefault()
        if (!e.repeat) {
          if (key !== 'h') reveal()
          action()
        }
      }
    },
    true,
  )
  return {
    draw,
    launch,
    stop,
    get active() {
      return active
    },
  }
}
