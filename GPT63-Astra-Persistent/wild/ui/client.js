import { ride } from '../trail/ride.js'
import { browserJournal } from '../trail/journal.js'
import { acoustics } from '../lib/acoustics.js'
import { view } from './view.js'
export function client() {
  const book = browserJournal()
  const sound = acoustics(book)
  let dirty = true
  const mark = () => {
    dirty = true
  }
  const game = ride(book, (type, s, extra) => ui.event(type, s, extra))
  const ui = view({ game, book, sound, mark })
  const canvas = document.getElementById('coast')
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
    const stalled = ui.freeze
    if (!stalled) game.update(dt, ui.controls())
    if (!stalled || dirty) {
      dirty = false
      const shot = stage.draw(game.state, ui.options)
      ui.paint(shot)
      sound.tick(game.state, !ui.freeze && game.state.phase !== 'opening', shot?.config)
    }
  }
  window.addEventListener('resize', fit)
  window.addEventListener('pageshow', fit)
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    game.persist()
    ui.fail(Error('图形上下文已中断。重新载入后将从最近的进度继续。'))
  })
  return { book, game, ui, canvas, ready, fit, update }
}
