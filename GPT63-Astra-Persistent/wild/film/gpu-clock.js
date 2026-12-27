// No gl.finish or synchronous GPU fence. Read an elapsed query only after
// the driver reports completion. Browsers without timer queries use RAF.
export function gpuClock(gl) {
  let ext = null
  try {
    ext = gl?.getExtension?.('EXT_disjoint_timer_query_webgl2')
  } catch {
    /* optional */
  }
  if (!ext || typeof gl.createQuery !== 'function') return null
  const queue = [],
    free = []
  let active = null,
    serial = 0,
    next = 0,
    disabled = false
  function retire() {
    while (queue.length) free.push(queue.shift())
  }
  function stop() {
    disabled = true
    if (active) {
      try {
        gl.endQuery(ext.TIME_ELAPSED_EXT)
      } catch {
        /* context lost */
      }
      free.push(active)
      active = null
    }
    retire()
    while (free.length) {
      try {
        gl.deleteQuery(free.pop().handle)
      } catch {
        /* context lost */
      }
    }
  }
  function begin(epoch) {
    if (disabled || active) return 0
    let ms = 0
    serial++
    try {
      const oldest = queue[0]
      if (
        oldest &&
        serial - oldest.serial >= 3 &&
        gl.getQueryParameter(oldest.handle, gl.QUERY_RESULT_AVAILABLE)
      ) {
        if (gl.getParameter(ext.GPU_DISJOINT_EXT)) retire()
        else {
          queue.shift()
          if (oldest.epoch === epoch) ms = gl.getQueryParameter(oldest.handle, gl.QUERY_RESULT) * 1e-6
          free.push(oldest)
        }
      }
      if (serial >= next && queue.length < 4) {
        const slot = free.pop() || { handle: gl.createQuery() }
        if (!slot.handle) {
          stop()
          return ms
        }
        slot.serial = serial
        slot.epoch = epoch
        gl.beginQuery(ext.TIME_ELAPSED_EXT, slot.handle)
        active = slot
        next = serial + 4
      }
    } catch {
      stop()
    }
    return ms
  }
  function end() {
    if (!active) return
    try {
      gl.endQuery(ext.TIME_ELAPSED_EXT)
      queue.push(active)
      active = null
    } catch {
      stop()
    }
  }
  return { begin, end, dispose: stop }
}
