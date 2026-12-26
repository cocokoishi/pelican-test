import { T } from './shape.js'

// Render tiles of the frozen camera's original frustum. A small overlap
// keeps derivative-based edges and point sprites intact at each boundary.
export async function renderPrint(
  renderer,
  scene,
  source,
  { size = 3840, limit = 1280, progress = () => {}, cancelled = () => false } = {},
) {
  const camera = source.clone()
  const aspect = camera.aspect
  const width = Math.max(1, Math.round(size * Math.min(1, aspect)))
  const height = Math.max(1, Math.round(size * Math.min(1, 1 / aspect)))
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
        camera.setViewOffset(width, height, x - pad, y - pad, rw, rh)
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

export function addPrintButton(renderer, scene, camera, state) {
  const shot = camera.clone()
  return (dialog) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'printLarge'
    button.textContent = '制作超清原图 · 长边 3840 px'
    const body = dialog.querySelector('#content')
    const wrapper = document.createElement('div')
    wrapper.className = 'printActions'
    wrapper.setAttribute('aria-live', 'polite')
    wrapper.appendChild(button)
    body.appendChild(wrapper)
    let url = null
    const cancelled = () => !dialog.open || !wrapper.isConnected
    dialog.addEventListener(
      'close',
      () => {
        if (url) URL.revokeObjectURL(url)
        wrapper.remove()
      },
      { once: true },
    )
    button.onclick = async () => {
      button.disabled = true
      try {
        const canvas = await renderPrint(renderer, scene, shot, {
          cancelled,
          progress: (n, max) => {
            button.textContent = '超清渲染中　' + n + ' / ' + max
          },
        })
        if (!canvas || cancelled()) return
        button.textContent = '正在保存画面…'
        const file = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.977))
        if (cancelled()) return
        if (!file) throw Error('Could not encode image')
        const a = document.createElement('a')
        const name =
          'Pelican-' +
          state.route.name +
          (state.planet ? '-星球' : state.ridge ? '-越野' : state.flight ? '-飞邮' : '') +
          '-3840.jpg'
        url = URL.createObjectURL(file)
        a.href = url
        a.download = name
        a.textContent = '保存超清原图　' + canvas.width + ' × ' + canvas.height + ' ↓'
        wrapper.replaceChildren(a)
      } catch {
        if (cancelled()) return
        button.disabled = false
        button.textContent = '超清渲染失败，点击重试'
      }
    }
  }
}
