export function createPerformanceHud() {
  const panel = document.querySelector('#performance')
  const fields = Object.fromEntries(
    ['fps', 'interval', 'scene', 'total', 'shadow', 'resolution'].map(name => [
      name,
      document.querySelector('#performance-' + name),
    ]),
  )
  const integer = new Intl.NumberFormat('en-US')
  const frame = {
    sceneTriangles: 0,
    sceneCalls: 0,
    totalTriangles: 0,
    totalCalls: 0,
    shadowTriangles: 0,
    shadowCalls: 0,
    width: 0,
    height: 0,
  }
  let previous = null,
    intervals = 0,
    elapsed = 0,
    nextUpdate = 0,
    wasPaused = false
  function resetTiming() {
    previous = null
    intervals = 0
    elapsed = 0
    nextUpdate = 0
  }
  document.addEventListener?.('visibilitychange', resetTiming)

  function begin() {
    frame.sceneTriangles = 0
    frame.sceneCalls = 0
    frame.totalTriangles = 0
    frame.totalCalls = 0
    frame.shadowTriangles = 0
    frame.shadowCalls = 0
  }
  function record(kind, { triangles, calls }) {
    frame.totalTriangles += triangles
    frame.totalCalls += calls
    if (kind === 'scene') {
      frame.sceneTriangles = triangles
      frame.sceneCalls = calls
    } else if (kind === 'shadow') {
      frame.shadowTriangles = triangles
      frame.shadowCalls = calls
    }
  }
  function resolution(width, height) {
    frame.width = width
    frame.height = height
  }
  function count(triangles, calls) {
    return integer.format(triangles) + ' / ' + integer.format(calls)
  }
  function end(now, rendered, paused) {
    if (document.hidden) return
    const pauseChanged = paused !== wasPaused
    if (pauseChanged) {
      resetTiming()
      wasPaused = paused
    }
    if (!paused && rendered) {
      if (previous !== null && now > previous) {
        elapsed += now - previous
        intervals++
      }
      previous = now
    }
    if (now < nextUpdate) return
    nextUpdate = now + 500
    if (paused) {
      fields.fps.textContent = '暂停'
      fields.interval.textContent = '—'
    } else if (intervals) {
      fields.fps.textContent = ((1000 * intervals) / elapsed).toFixed(1) + ' FPS'
      fields.interval.textContent = (elapsed / intervals).toFixed(1) + ' ms'
      elapsed = 0
      intervals = 0
    } else {
      fields.fps.textContent = '— FPS'
      fields.interval.textContent = '—'
    }
    if (rendered) {
      fields.scene.textContent = count(frame.sceneTriangles, frame.sceneCalls)
      fields.total.textContent = count(frame.totalTriangles, frame.totalCalls)
      fields.shadow.textContent = frame.shadowCalls ? count(frame.shadowTriangles, frame.shadowCalls) : '未更新'
      fields.resolution.textContent = frame.width + ' × ' + frame.height
    }
  }
  return {
    begin,
    record,
    resolution,
    end,
    toggle() {
      panel.hidden = !panel.hidden
    },
  }
}
