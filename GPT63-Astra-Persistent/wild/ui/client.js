import { race } from '../race/run.js'
import { localArchive } from '../race/archive.js'
import { acoustics } from '../lib/acoustics.js'
import { view } from './view.js'
export function client() {
  const book = localArchive()
  const sound = acoustics(book)
  let dirty = true
  const mark = () => {
    dirty = true
  }
  const game = race(book, (type, state, detail) => ui.event(type, state, detail))
  const canvas = document.getElementById('coast')
  const ui = view({ game, book, sound, canvas, mark })
  let stage
  const ready = (world) => {
    stage = world
    ui.ready(stage)
  }
  function fit() {
    if (!stage) return
    stage.fit(
      Math.max(1, canvas.clientWidth),
      Math.max(1, canvas.clientHeight),
      Math.min(2, window.devicePixelRatio || 1),
    )
    mark()
  }
  function update(dt) {
    if (ui.failed || !stage || document.hidden) return
    const keys = ui.getControls()
    if (!ui.frozen) game.update(dt, keys)
    if (!ui.frozen || dirty) {
      dirty = false
      const shot = stage.draw(game.frame)
      ui.paint()
      sound.tick(game.frame, !ui.frozen, shot?.config, ui.airborne)
    }
  }
  window.addEventListener('resize', fit)
  window.addEventListener('pageshow', fit)
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    ui.fail(Error('图形上下文已中断。重新载入后将从上一条计时线继续。'))
  })
  return { book, game, ui, canvas, ready, fit, update }
}
