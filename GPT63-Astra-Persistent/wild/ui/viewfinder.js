const $ = (id) => document.getElementById(id)
export function printSize(width, height) {
  const factor = 3840 / Math.max(width, height)
  return { width: Math.round(width * factor), height: Math.round(height * factor) }
}
export function cameraDesk({ mark, toast, change, saveCopy, stamp, snap, sound }) {
  let opened = false,
    settings = {}
  const panel = $('viewfinder')
  const format = () => {
    if (!opened) return
    const { width, height } = printSize(innerWidth, innerHeight)
    $('format').textContent = width + ' × ' + height + ' · PNG'
  }
  const toggle = () => {
    opened = !opened
    panel.hidden = !opened
    format()
    if (opened) reset()
    change()
  }
  function update() {
    const a = Number($('aperture').value)
    const f = Number($('focus').value)
    const ev = Number($('ev').value)
    const focus = f > 0 ? 0.253 * Math.exp(0.00664 * f) : undefined
    const aperture = a < 0 ? undefined : 0.00015 * a
    $('dofVal').textContent = a < 0 ? '自动' : a + '%'
    $('focusVal').textContent = f > 0 ? focus.toFixed(focus < 9.99 ? 2 : 1) + ' m' : '自动'
    $('gainVal').textContent = (ev > 0 ? '+' : '') + ev.toFixed(2) + ' EV'
    settings = { focus, aperture, exposure: Math.pow(2, ev) }
    mark()
  }
  for (const id of ['ev', 'focus', 'aperture']) $(id).addEventListener('input', update)
  function reset() {
    $('focus').value = '0'
    $('ev').value = '0'
    $('aperture').value = '-1'
    update()
  }
  function grid() {
    $('thirds').hidden = !$('thirds').hidden
    $('grid').setAttribute('aria-pressed', String(!$('thirds').hidden))
  }
  window.addEventListener('resize', format)
  async function take(s) {
    $('shutterLabel').textContent = '成像中…'
    try {
      sound()
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))
      const link = await snap({ ...printSize(innerWidth, innerHeight), ...settings })
      saveCopy(link, '潮汐邮路-' + s.route.name + '-' + stamp() + '.png')
      toast('已生成无界面照片')
    } catch {
      toast('未能保存照片。请确认浏览器允许下载。', 3500)
    } finally {
      $('shutterLabel').textContent = '保存照片'
      mark()
    }
  }
  return {
    toggle,
    reset,
    take,
    grid,
    get opened() {
      return opened
    },
    get settings() {
      return settings
    },
  }
}
