import { presentation as createPresentation } from '../film/presentation.js'
import { race } from '../race/run.js'
import { localArchive } from '../race/archive.js'
import { acoustics } from '../lib/acoustics.js'
import { view } from './view.js'
export function client() {
  const book = localArchive()
  const sound = acoustics(book)
  const presentation = createPresentation(book)
  let dirty = true
  const mark = () => {
    dirty = true
  }
  const game = race(book, (type, state, detail) => ui.event(type, state, detail))
  const canvas = document.getElementById('coast')
  const ui = view({ game, book, sound, canvas, mark, presentation })
  let stage
  const ready = (world) => {
    stage = world
    presentation.ready(stage)
    ui.ready(stage)
  }
  function fit() {
    if (!stage) return
    presentation.invalidate()
    stage.fit(
      Math.max(1, canvas.clientWidth),
      Math.max(1, canvas.clientHeight),
      Math.min(2, window.devicePixelRatio || 1),
    )
    ui.display.redraw()
    mark()
  }
  function update(dt, ms = 1000 * dt) {
    if (ui.failed || !stage || document.hidden) return
    const keys = ui.getControls()
    const running = !ui.frozen
    if (!running) {
      presentation.idle()
      if (!dirty) return
    }
    const start = performance.now()
    if (running) presentation.begin(ms)
    try {
      if (running) game.update(dt, keys)
      dirty = false
      const shot = stage.draw(game.frame)
      ui.paint()
      sound.tick(game.frame, !ui.frozen, shot?.config, ui.airborne)
    } finally {
      if (running) presentation.end(performance.now() - start)
    }
  }
  document.addEventListener('visibilitychange', presentation.invalidate)
  window.addEventListener('pagehide', (e) => {
    if (!e.persisted) presentation.dispose()
  })
  window.addEventListener('resize', fit)
  window.addEventListener('pageshow', fit)
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    presentation.dispose()
    ui.fail(Error('图形上下文已中断。重新载入后将从上一条计时线继续。'))
  })
  return { book, game, ui, canvas, ready, fit, update, presentation }
}
