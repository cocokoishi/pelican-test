import { resolutionControl } from './resolution.js'
import { gpuClock } from './gpu-clock.js'

// Keeps presentation measurements independent of the fixed 120 Hz race.
// Resize, photo readback, pause and a background tab aren't race frames.
export function presentation(book) {
  const control = resolutionControl(book.preferences.graphics)
  let stage = null,
    timer = null,
    live = false,
    scheduled = false,
    previousCPU = 0
  function ready(scene) {
    stage = scene
    timer = gpuClock(stage.gl?.getContext?.())
    stage.resolution?.(control.scale)
    invalidate()
  }
  function invalidate() {
    live = false
    previousCPU = 0
    control.reset()
  }
  function configure(next, persist = true) {
    const changed = control.configure(next)
    if (changed) stage?.resolution?.(control.scale)
    if (persist) book.setGraphics(control.settings)
  }
  function begin(ms) {
    const device = timer?.begin(control.epoch) ?? 0
    scheduled = true
    if (live && control.sample(ms, device, previousCPU)) stage.resolution?.(control.scale)
    live = true
  }
  function end(ms) {
    if (scheduled) timer?.end()
    scheduled = false
    previousCPU = ms
  }
  function idle() {
    if (live) invalidate()
  }
  function dispose() {
    timer?.dispose()
    timer = null
    invalidate()
  }
  return {
    control,
    ready,
    configure,
    invalidate,
    begin,
    end,
    idle,
    dispose,
    get metrics() {
      return stage?.metrics
    },
  }
}
