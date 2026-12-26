import { frame, gate } from './framing.js'
import { viewfinder } from './viewfinder.js'
import { T } from './shape.js'

// Render tiles of the frozen camera's original frustum. A small overlap
// keeps derivative-based edges and point sprites intact at each boundary.
export async function renderPrint(
  renderer,
  scene,
  source,
  { size = 3840, box, limit = 1280, progress = () => {}, cancelled = () => false } = {},
) {
  const camera = source.clone()
  const { width, height, fullWidth, fullHeight, left, top } = gate(box ?? frame(camera.aspect), size)
  const cols = Math.ceil(width / limit),
    rows = Math.ceil(height / limit)
  const tw = Math.ceil(width / cols),
    th = Math.ceil(height / rows)
  const pad = 18,
    rw = tw + 2 * pad,
    rh = th + 2 * pad
  const result = document.createElement('canvas')
  result.width = width
  result.height = height
  const ctx = result.getContext('2d', { alpha: false })
  if (!ctx) throw Error('Canvas unavailable')
  const target = new T.WebGLRenderTarget(rw, rh, {
    colorSpace: T.SRGBColorSpace,
    samples: Math.min(4, renderer.capabilities.maxSamples),
    generateMipmaps: false,
  })
  const bytes = new Uint8Array(4 * rw * rh),
    tile = ctx.createImageData(tw, th)
  try {
    for (let row = 0; row < rows; row++)
      for (let col = 0; col < cols; col++) {
        progress(row * cols + col + 1, rows * cols)
        // Allow a press of Escape to cancel even on a software renderer.
        await new Promise((resolve) => setTimeout(resolve, 16))
        if (cancelled()) return null
        if (renderer.getContext().isContextLost()) throw Error('Renderer unavailable')
        const x = col * tw,
          y = row * th
        camera.setViewOffset(fullWidth, fullHeight, left + x - pad, top + y - pad, rw, rh)
        const old = renderer.getRenderTarget(),
          shadows = renderer.shadowMap.autoUpdate
        try {
          renderer.shadowMap.autoUpdate = false
          renderer.setRenderTarget(target)
          renderer.render(scene, camera)
          renderer.readRenderTargetPixels(target, 0, 0, rw, rh, bytes)
        } finally {
          renderer.shadowMap.autoUpdate = shadows
          renderer.setRenderTarget(old)
        }
        for (let j = 0; j < th; j++) {
          const index = ((th + pad - 1 - j) * rw + pad) * 4
          tile.data.set(bytes.subarray(index, index + tw * 4), j * tw * 4)
        }
        ctx.putImageData(tile, x, y)
      }
    return result
  } finally {
    target.dispose()
  }
}

export function addPrintButton(renderer, scene, camera, state, clean) {
  const shot = camera.clone()
  return (dialog) => {
    const body = dialog.querySelector('#content')
    const title = dialog.querySelector('h2')
    const previousTitle = title.textContent
    const host = document.createElement('div')
    host.className = 'printActions'
    host.innerHTML = `<div class="printQuick">
      <div aria-live="polite"><button type="button" class="printLarge">制作超清原图 · 长边 3840 px</button></div>
      <button type="button" class="compose"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5"/><circle cx="12" cy="12" r="4"/></svg>自由取景</button>
    </div>`
    body.appendChild(host)
    const quick = host.querySelector('.printQuick')
    const button = host.querySelector('.printLarge')
    const edit = host.querySelector('.compose')
    const urls = new Set()
    const suffix = state.planet ? '-星球' : state.ridge ? '-越野' : state.flight ? '-飞邮' : ''
    const name = 'Pelican-' + state.route.name + suffix
    let closeStudio = null
    function release(link) {
      URL.revokeObjectURL(link.href)
      urls.delete(link.href)
      link.remove()
    }
    async function expose(target, box, png = false, abandoned = () => false) {
      const cancelled = () => !dialog.open || !host.isConnected || abandoned()
      try {
        const canvas = await renderPrint(renderer, scene, shot, {
          box,
          cancelled,
          progress: (n, max) => {
            target.textContent = '超清渲染中　' + n + ' / ' + max
          },
        })
        if (!canvas || cancelled()) return null
        target.textContent = '正在保存画面…'
        const file = await new Promise((resolve) =>
          canvas.toBlob(resolve, png ? 'image/png' : 'image/jpeg', 0.977),
        )
        if (cancelled()) return null
        if (!file) throw Error('Could not encode image')
        const a = document.createElement('a')
        a.href = URL.createObjectURL(file)
        urls.add(a.href)
        const dim = canvas.width + ' × ' + canvas.height
        a.download =
          name + (box ? '-' + canvas.width + 'x' + canvas.height : '-3840') + (png ? '.png' : '.jpg')
        a.textContent = box ? '保存 ' + (png ? 'PNG' : 'JPG') + ' ↓' : '保存超清原图　' + dim + ' ↓'
        a.setAttribute('aria-label', '保存超清原图 ' + dim + (png ? ' PNG' : ' JPEG'))
        return a
      } catch {
        if (!cancelled()) target.textContent = '超清渲染失败，点击重试'
        return null
      }
    }
    function restore() {
      // A close event can arrive after another dialog has been opened.
      if (host.isConnected) {
        quick.hidden = false
        title.textContent = previousTitle
        dialog.scrollTop = 0
        if (dialog.open) edit.focus({ preventScroll: true })
      }
    }
    // Let Space activate native buttons even when a flying rider is on hold.
    host.addEventListener('keydown', (event) => event.stopPropagation())
    edit.onclick = () => {
      quick.hidden = true
      title.textContent = '自由取景'
      dialog.scrollTop = 0
      closeStudio = viewfinder(host, clean, shot.aspect, restore, expose, release)
    }
    button.onclick = async () => {
      button.disabled = edit.disabled = true
      const link = await expose(button)
      if (link) button.replaceWith(link)
      button.disabled = edit.disabled = false
    }
    dialog.addEventListener(
      'close',
      () => {
        closeStudio?.()
        for (const url of urls) URL.revokeObjectURL(url)
        host.remove()
      },
      { once: true },
    )
  }
}
