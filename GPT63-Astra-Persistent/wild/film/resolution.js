// Percentages always refer to the original drawing buffer, including its
// device pixel ratio. Never feed the last scaled size back as the next base.
export const standardGraphics = Object.freeze({
  auto: true,
  floor: 65,
  ceiling: 100,
  target: 60,
  meter: false,
})
export const targets = [30, 60, 90, 120]
const bound = (n, a, b) => Math.max(a, Math.min(b, n))
const percent = (n, fallback) => (Number.isFinite(n) ? bound(Math.round(n / 5) * 5, 50, 100) : fallback)
export function graphicsOptions(value) {
  const ceiling = percent(value?.ceiling, standardGraphics.ceiling)
  return {
    auto: value?.auto !== false,
    floor: Math.min(ceiling, percent(value?.floor, standardGraphics.floor)),
    ceiling,
    target: targets.includes(value?.target) ? value.target : 60,
    meter: value?.meter === true,
  }
}

export function rasterSize(width, height, scale) {
  const factor = bound(scale, 50, 100) / 100
  return { width: Math.max(1, Math.round(width * factor)), height: Math.max(1, Math.round(height * factor)) }
}

// Count only intervals between two presented, unpaused race frames. An
// isolated shader build or tab switch must never lower the resolution.
// GPU times are asynchronous, and may not be exposed by the browser.
export function resolutionControl(initial) {
  let options = graphicsOptions(initial)
  let scale = options.ceiling,
    budget = 1000 / options.target
  let since = 0,
    frames = 0,
    longest = 0,
    elapsed = 0,
    late = 0,
    severe = 0
  let gpuTotal = 0,
    gpuSamples = 0,
    cpuTotal = 0,
    cpuSamples = 0
  let clean = 0,
    wait = 0,
    probeTime = 0,
    penalty = 0,
    warmup = 2
  let statsTime = 0,
    statsFrames = 0,
    slowest = 0
  const stats = { fps: 0, ms: 0, gpu: 0, cpu: 0, worst: 0, sample: 0, changes: 0, reason: 'start' }
  let epoch = 0
  function windowReset() {
    frames = longest = elapsed = late = severe = 0
    gpuTotal = gpuSamples = cpuTotal = cpuSamples = 0
  }
  function reset() {
    windowReset()
    clean = wait = probeTime = penalty = 0
    statsTime = statsFrames = slowest = 0
    warmup = 2
    epoch++
  }
  function setScale(next, why) {
    next = bound(next, options.floor, options.ceiling)
    if (next === scale) return false
    scale = next
    stats.changes++
    stats.reason = why
    epoch++
    clean = 0
    windowReset()
    // Give queued frames at the previous size time to drain.
    warmup = 2
    return true
  }
  function configure(value) {
    const next = graphicsOptions(value)
    const changed =
      next.auto !== options.auto ||
      next.floor !== options.floor ||
      next.ceiling !== options.ceiling ||
      next.target !== options.target
    options = next
    if (!changed) return false
    budget = 1000 / options.target
    reset()
    return setScale(options.auto ? scale : options.ceiling, 'setting')
  }
  function sample(ms, gpu = 0, cpu = 0) {
    if (!Number.isFinite(ms) || ms <= 0) return false
    // Outliers above two seconds are often backgrounding, breakpoints or a
    // laptop waking up. A series of slow real frames still adapts promptly.
    if (ms > 2000) {
      reset()
      return false
    }
    since += ms
    statsTime += ms
    statsFrames++
    slowest = Math.max(slowest, ms)
    if (statsTime >= 480) {
      stats.fps = (1000 * statsFrames) / statsTime
      stats.ms = statsTime / statsFrames
      stats.worst = slowest
      stats.sample++
      statsTime = statsFrames = slowest = 0
    }
    if (warmup) {
      warmup--
      return false
    }
    if (Number.isFinite(gpu) && gpu > 0.01 && gpu < 1500) {
      gpuSamples++
      gpuTotal += Math.min(gpu, budget * 5)
    }
    if (Number.isFinite(cpu) && cpu > 0 && cpu < 1500) {
      cpuSamples++
      cpuTotal += Math.min(cpu, budget * 5)
    }
    const use = Math.min(ms, 5 * budget)
    elapsed += use
    longest = Math.max(longest, use)
    frames++
    if (ms > budget * 1.09) late++
    if (ms > budget * 1.49) severe++
    // A GPU overwhelmed by a retina-sized viewport needs relief within
    // three consecutive missed frames. Regular load uses a longer window.
    const urgent = severe >= 3 && severe / frames >= 0.59
    if (!urgent && (elapsed < 277 || frames < 5)) return false
    const time = elapsed
    const trimmed = frames >= 6 ? (elapsed - longest) / (frames - 1) : elapsed / frames
    const device = gpuSamples ? gpuTotal / gpuSamples : 0
    const processor = cpuSamples ? cpuTotal / cpuSamples : 0
    const gpuKnown = gpuSamples >= 2
    const dropped = late >= 2 && late / frames >= 0.108 && trimmed > budget * 1.041
    const stable = late <= 1 && trimmed <= budget * 1.027
    stats.gpu = device
    stats.cpu = processor
    windowReset()
    if (!options.auto || options.floor === options.ceiling) return false
    // A slow simulation with plenty of measured GPU headroom cannot be
    // rescued by throwing away pixels. Keep the current resolution there.
    const cpuLimited = gpuKnown && device < budget * 0.68 && processor > budget * 1.06
    const pressure = (urgent || dropped || (gpuKnown && device > budget * 1.019)) && !cpuLimited
    if (pressure) {
      clean = 0
      if (since < wait && !urgent) return false
      const failedProbe = since < probeTime
      if (failedProbe) {
        penalty = Math.min(4, penalty + 1)
        probeTime = 0
      }
      const overload = Math.max(gpuKnown ? device / budget : 0, trimmed / budget)
      const step = overload > 2.19 ? 20 : overload > 1.53 ? 15 : overload > 1.237 ? 10 : 5
      wait = since + (urgent ? 118 : 233)
      return setScale(scale - (failedProbe && !urgent ? 5 : step), 'load')
    }
    if (!stable || cpuLimited || (gpuKnown && device > budget * 0.865)) {
      clean = 0
      return false
    }
    if (scale >= options.ceiling) {
      clean = 0
      if (since >= probeTime) penalty = 0
      return false
    }
    // At exactly 60 Hz, a frame interval alone cannot distinguish 5 ms of
    // work from 16 ms. Probe one rung, then back off if it was too much.
    const headroom = (gpuKnown && device < budget * 0.772) || trimmed < budget * 0.857
    clean += time
    const threshold = headroom ? 792 : 1560
    if (since < wait || clean < threshold * (1 + penalty * 0.94)) return false
    if (probeTime && since >= probeTime) penalty = Math.max(0, penalty - 1)
    probeTime = since + 1304
    wait = since + 287
    return setScale(scale + 5, 'room')
  }
  return {
    sample,
    reset,
    configure,
    stats,
    get settings() {
      return options
    },
    get epoch() {
      return epoch
    },
    get scale() {
      return scale
    },
  }
}
