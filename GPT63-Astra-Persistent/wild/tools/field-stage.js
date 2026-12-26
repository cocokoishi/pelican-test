import { world } from '../trail/world.js'
import { ride } from '../trail/ride.js'
import { journal } from '../trail/journal.js'
import { installAssets } from '../lib/stock.js'

const db = JSON.parse(document.querySelector('#media').textContent)
installAssets(db)
const canvas = document.querySelector('canvas')
let stage
window.proof = async function (settings) {
  const { at = 0, leg = 0, opening = false, width, height, camera = 0, options = {}, orbit } = settings
  const tour = ride(journal())
  if (!opening) {
    tour.go(leg)
    tour.start(false)
  }
  tour.update(at)
  if (settings.leave) tour.action()
  if (settings.elapsed) tour.update(settings.elapsed)
  if (settings.override) Object.assign(tour.state, settings.override)
  const state = tour.state
  const initial = !stage
  canvas.style.width = width + 'px'
  canvas.style.height = height + 'px'
  const begin = performance.now()
  if (initial) {
    stage = await world(canvas, state, (_, text) => console.log(text))
  } else {
    await stage.sun.set(state.route.sky)
  }
  if (!initial || camera || orbit || Object.keys(options).length) {
    stage.fit(width, height)
    stage.rig.preset(camera)
    if (orbit) stage.rig.drag(...orbit)
    stage.draw(state, options)
  }
  const result = canvas.toDataURL('image/jpeg', 0.976).split(',')[1]
  const error = stage.gl.getContext().getError()
  if (error) throw Error('WebGL ' + error)
  return {
    result,
    phase: state.phase,
    distance: state.d,
    time: state.clock,
    elapsed: (performance.now() - begin) * 0.001,
    counts: stage.gl.info.render,
    screen: stage.shot.point?.toArray(),
    n: stage.gl.info.programs.length,
  }
}
