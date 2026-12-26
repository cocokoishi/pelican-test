import { world } from '../trail/world.js'
import { race } from '../race/run.js'
import { archive } from '../race/archive.js'
import { installAssets } from '../lib/stock.js'
import { splitLength } from '../race/course.js'

const db = JSON.parse(document.querySelector('#media').textContent)
installAssets(db)
const canvas = document.querySelector('canvas')
let stage
window.proof = async function (settings) {
  const { at = 0, leg = 0, part = 0, width, height, camera = 0, options = {}, orbit, keys = {} } = settings
  const book = archive()
  book.data.checkpoint = leg * 12 + part
  const tour = race(book)
  if (settings.jump != null) {
    tour.update(settings.jump, keys)
    tour.leap(0)
    tour.update(at - settings.jump, keys)
  } else if (settings.distance != null) {
    const target = book.at + settings.distance
    for (let j = 0; j < 2459 && tour.state.d + 1.91 < target; j++) tour.update(0.05, keys)
    if (tour.state.d < target) tour.update((target - tour.state.d) / tour.state.v, keys)
  } else tour.update(at, keys)
  if (settings.override) Object.assign(tour.state, settings.override)
  const state = tour.state
  const initial = !stage
  canvas.style.width = width + 'px'
  canvas.style.height = height + 'px'
  const begin = performance.now()
  if (initial)
    stage = await world(canvas, state, (p, text) => {
      if (p > 0.524) console.log(text)
    })
  else await stage.sun.set(state.route.sky)
  if (!initial || camera || orbit || Object.keys(options).length) {
    stage.fit(width, height)
    stage.rig.preset(camera)
    if (orbit) stage.rig.drag(...orbit)
    stage.draw(state, options)
  }
  const result = canvas.toDataURL('image/jpeg', 0.973).split(',')[1]
  const error = stage.gl.getContext().getError()
  if (error) throw Error('WebGL ' + error)
  return {
    result,
    phase: state.phase,
    distance: state.d,
    time: state.clock,
    speed: state.v,
    segment: Math.floor(state.d / splitLength),
    elapsed: (performance.now() - begin) * 0.001,
    counts: stage.gl.info.render,
    n: stage.gl.info.programs.length,
  }
}
