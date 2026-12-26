import { addPrintButton } from './print.js'
// Draw the current WebGL frame and route record onto a print-style keepsake.
export function photograph(renderer, scene, camera, state) {
  renderer.render(scene, camera)
  const photo = renderer.domElement
  const paper = document.createElement('canvas'),
    ctx = paper.getContext('2d')
  const width = (paper.width = Math.max(1024, Math.min(photo.width + 100, 2980)))
  const unit = width / 1200,
    pad = 31 * unit
  const imageHeight = Math.round(((width - 2 * pad) * photo.height) / photo.width)
  paper.height = Math.round(imageHeight + pad + 181 * unit)
  ctx.fillStyle = '#fff9ea'
  ctx.fillRect(0, 0, width, paper.height)
  ctx.drawImage(photo, pad, pad, width - 2 * pad, imageHeight)
  ctx.translate(pad, pad + imageHeight)
  ctx.scale(unit, unit)
  ctx.fillStyle = '#13334a'
  ctx.font = '58px Ride, sans-serif'
  ctx.fillText('Pelican', 14, 86)
  ctx.font = 'bold 33px sans-serif'
  ctx.fillText(state.route.name, 271, 81)
  ctx.font = 'bold 20px sans-serif'
  ctx.fillStyle = '#567082'
  ctx.fillText(
    'NO. ' +
      ('0' + (state.route.i + 1)).slice(-2) +
      '    /    ' +
      state.region.name +
      '     ·     ' +
      (state.d / 1000).toFixed(2) +
      ' KM',
    18,
    132,
  )
  ctx.save()
  ctx.translate(1033, 86)
  ctx.rotate(-0.21)
  ctx.strokeStyle = '#e6522c'
  ctx.fillStyle = '#e6522c'
  ctx.textAlign = 'center'
  ctx.lineWidth = 3
  for (const r of [60, 67]) {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.font = '29px Ride,sans-serif'
  ctx.fillText(state.planet ? 'STAR' : state.ridge ? 'HILL' : 'AIR', 0, -10)
  ctx.fillText('MAIL', 0, 23)
  ctx.lineWidth = 2
  for (const i of [-1, 0, 1]) {
    ctx.beginPath()
    ctx.moveTo(-39, i * 9)
    ctx.bezierCurveTo(-135, 28 + i * 9, -156, -31 + i * 9, -239, i * 9)
    ctx.stroke()
  }
  ctx.restore()
  const thumb = document.createElement('canvas')
  thumb.width = Math.min(720, Math.round((760 * photo.width) / photo.height))
  thumb.height = Math.round((thumb.width * photo.height) / photo.width)
  thumb.getContext('2d').drawImage(photo, 0, 0, thumb.width, thumb.height)
  const clean = photo.toDataURL('image/jpeg', 0.96)
  return {
    mountPrint: addPrintButton(renderer, scene, camera, state, clean),
    small: thumb.toDataURL('image/jpeg', 0.78),
    print: paper.toDataURL('image/jpeg', 0.955),
    clean,
  }
}
