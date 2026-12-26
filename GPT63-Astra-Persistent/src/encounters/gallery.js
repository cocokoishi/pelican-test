import stills from './stills.json' with { type: 'json' }
import { duration, stories } from './schedule.js'
import { regions } from '../routes.js'
const $ = (s) => document.querySelector(s)
const number = (i) => String(i).padStart(2, '0')
const control = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'
const groups = regions
  .map(
    (r, j) =>
      '<section><h4>' +
      r.name +
      '</h4>' +
      stories
        .slice(j * 3, j * 3 + 3)
        .map(
          (story) =>
            '<button data-story="' +
            story.i +
            '"><small>' +
            number(story.i + 1) +
            '</small>' +
            story.name +
            '</button>',
        )
        .join('') +
      '</section>',
  )
  .join('')

export function gallery(open, trip, options) {
  const dialog = $('dialog')
  const canPlay = !!trip
  let position = 0,
    before = false
  const fade = document.createElement('div')
  fade.id = 'storyFade'
  document.body.appendChild(fade)
  function choose(i) {
    const book = $('#storyBook')
    position = (i + stories.length) % stories.length
    const story = stories[position],
      src = stills[position]
    const current = book.querySelector('[aria-current]')
    current?.removeAttribute('aria-current')
    const item = book.querySelector('[data-story="' + position + '"]')
    item.setAttribute('aria-current', 'true')
    const strip = $('#program')
    if (strip.scrollHeight > strip.clientHeight)
      strip.scrollTop = Math.max(0, item.offsetTop - strip.clientHeight * 0.45)
    const img = $('#storyImage')
    img.alt = story.name + ' · ' + story.route.name
    img.src = src
    $('#storyHeading').textContent = story.name
    $('#storyIndex').textContent = number(position + 1) + ' / 24'
    $('#storyRegion').textContent = regions[story.route.region].name + '　·　' + story.route.name
    $('#storyNote').textContent = story.note
    const save = $('#saveStill')
    save.href = src
    save.download = 'Pelican-' + number(position + 1) + '-' + story.name + '.webp'
  }
  function show(i = trip?.state().route.i ?? position, completed = 0) {
    const active = trip?.state().show
    const title =
      completed === 24
        ? '24 场奇遇已放映完毕'
        : completed
          ? '本场放映结束'
          : canPlay
            ? '沿途奇遇'
            : '环岛剧照'
    const trailer =
      options?.cinema && !canPlay
        ? '<button data-show="trailer" class="miniMovie">' +
          control('M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6m3-9q6 6 0 12') +
          '60 秒配乐相册' +
          '</button>'
        : ''
    const cinema =
      canPlay && options?.cinema
        ? `
      <nav class="filmStrip" aria-label="3D 电影放映">
        <button data-show="reels" title="三部有声电影连续放映">
          ${control('M3 9h18v11H3ZM3 9l-1-4 18-3 1 4ZM7 5l3 3m3-4 3 3M10 12l5 2.5-5 2.5Z')}
          <b>三部连映</b><small>2:07</small>
        </button>
        <button data-show="coast" title="晴湾启程 · 39 秒电影">骑行<small>0:39</small></button>
        <button data-show="air" title="飞邮小队 · 28 秒电影">飞邮<small>0:28</small></button>
        <button data-show="trailer" title="环岛奇遇 · 60 秒电影">奇遇<small>1:00</small></button>
      </nav>`
        : ''
    const actions = canPlay
      ? '<button class="accent" data-show="one">' +
        control('M7 4l13 8-13 8z') +
        '播放本场 · 34 秒</button><button data-show="all">连看 24 场</button>'
      : ''
    const guidance = canPlay
      ? '从选定场次开始，原速连看 13 分 36 秒。播放时可换镜头、拍照和变速。按 Esc 返回原来的位置。'
      : '剧照来自实时 3D 场景。用左右方向键或画面两侧的箭头翻页。'
    open(
      title,
      `
    <div id="storyBook">
     <section>
      ${cinema}
      <div class="still">
       <button type="button" id="enlarge" data-show="enlarge" title="放大或缩小剧照"><img id="storyImage" alt=""></button>
       <button type="button" class="turn previous" data-show="prev" title="上一张 (←)" aria-label="上一张">${control('M15 5l-7 7 7 7')}</button>
       <button type="button" class="turn forward" data-show="next" title="下一张 (→)" aria-label="下一张">${control('M9 5l7 7-7 7')}</button>
       <span id="storyIndex"></span>
      </div>
      <div aria-live="polite"><div class="storyCaption"><h3 id="storyHeading"></h3><small id="storyRegion"></small></div>
      <p id="storyNote"></p></div>
      <nav class="storyActions">${trailer}${actions}<a id="saveStill">下载剧照 ↓</a></nav>
      ${active ? '<nav class="storyActions"><button class="active" data-show="continue">继续放映</button><button data-show="stop">结束放映</button></nav>' : ''}
      <p id="storyGuide">${guidance}</p>
     </section>
     <aside id="program" aria-label="24 场奇遇">${groups}</aside>
    </div>`,
    )
    const book = $('#storyBook')
    book.addEventListener('click', (e) => {
      const b = e.target.closest('button')
      if (!b) return
      if (b.dataset.story != null) {
        choose(+b.dataset.story)
        dialog.scrollTop = 0
        return
      }
      switch (b.dataset.show) {
        case 'coast':
        case 'air':
        case 'reels':
        case 'trailer':
          dialog.close()
          options.cinema.launch(() => show(position), b.dataset.show)
          break
        case 'prev':
          choose(position - 1)
          break
        case 'next':
          choose(position + 1)
          break
        case 'enlarge':
          book.classList.toggle('expanded')
          dialog.scrollTop = 0
          break
        case 'continue':
          dialog.close()
          break
        case 'stop':
          stop()
          dialog.close()
          break
        case 'all':
        case 'one':
          if (!trip.state().show) before = options.paused
          trip.startShow(position, b.dataset.show === 'all')
          options.resetView()
          options.paused = false
          $('#arrived').hidden = true
          dialog.close()
          break
      }
    })
    choose(i)
  }
  function stop() {
    if (!trip?.stopShow()) return
    fade.style.opacity = 0
    options.paused = before
  }
  function finish(ended) {
    fade.style.opacity = 0
    options.paused = before
    show(ended.i, ended.count)
  }
  function shade(state) {
    if (state) {
      const edge = Math.min(state.seconds, duration - state.seconds)
      fade.style.opacity = Math.max(0, 1 - edge / 0.43)
    } else if (fade.style.opacity !== '0') fade.style.opacity = 0
  }
  dialog.addEventListener('keydown', (e) => {
    if (!$('#storyBook') || e.ctrlKey || e.altKey || e.metaKey) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      choose(position + (e.key === 'ArrowRight' ? 1 : -1))
    }
  })
  return { show, finish, stop, shade }
}

// The gallery uses the same pre-rendered views when no WebGL2 context is available.
export function fallback(cover, cinema) {
  document.body.classList.add('unavailable')
  const dialog = $('dialog')
  const album = gallery(
    (title, html) => {
      $('h2').textContent = title
      $('#content').innerHTML = html
      if (!dialog.open) dialog.showModal()
    },
    null,
    { cinema },
  )
  cover.querySelector('span').innerHTML =
    '此浏览器暂时无法启动 WebGL 2。启用硬件加速后可体验 3D 骑行。<button id="openStills">翻看 24 张环岛剧照</button>'
  $('#openStills').onclick = () => album.show()
  $('#close').innerHTML = control('M5 5l14 14M19 5L5 19')
  $('#close').onclick = () => dialog.close()
}
