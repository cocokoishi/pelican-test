import { client } from './ui/client.js'
import { installAssets } from './lib/stock.js'
import { world } from './trail/world.js'
const app = client()
const { game, canvas, ui } = app
let previous = 0
function frame(now) {
  if (ui.failed) return
  const dt = previous ? Math.min(0.12, Math.max(0, (now - previous) * 0.001)) : 0
  previous = now
  try {
    app.update(dt)
    requestAnimationFrame(frame)
  } catch (e) {
    ui.fail(e)
  }
}
async function launch() {
  const assets = document.getElementById('media')
  installAssets(JSON.parse(assets.textContent))
  assets.remove()
  await Promise.allSettled([
    document.fonts.load('700 32px "Astra Heavy"'),
    document.fonts.load('16px "Astra Sans"'),
  ])
  const scene = await world(canvas, game.state, ui.progress, ui.fail)
  if (ui.failed) return
  app.ready(scene)
  document.addEventListener('visibilitychange', () => {
    previous = 0
  })
  requestAnimationFrame(frame)
}
launch().catch(ui.fail)
