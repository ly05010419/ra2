// Mouse, pen and touch gestures on the canvas: select, order, orbit and pan.

import { inputTrace } from '../debug/input-trace.js'
const BUTTON_MASKS = [1, 4, 2]
const SELECT_THRESHOLD = 3
const DRAG_THRESHOLD = 5
const TRACED_EVENTS = [
  'pointerdown',
  'pointermove',
  'pointerup',
  'pointercancel',
  'gotpointercapture',
  'lostpointercapture',
  'mouseup',
]

/**
 * Middle drags pan, right buttons order (a right drag orbits), Alt + left
 * orbits in the model view and pans in the coast view, left selects.
 */
export function gestureMode(button, altKey, modelView) {
  if (button === 1) return 'pan'
  if (button === 2) return 'order'
  if (altKey) return modelView ? 'rotate' : 'pan'
  return 'select'
}

export function createPointerInput({ canvas, rig, tactics, reveal, inspectOnly = () => false }) {
  let drag = null

  for (const event of TRACED_EVENTS) window.addEventListener(event, e => inputTrace.pointer(e, drag), true)

  function cancelDrag() {
    drag = null
    tactics.cancel()
  }
  canvas.onpointerdown = e => {
    if (e.button < 0 || e.button > 2 || !rig.pointInView(e.clientX, e.clientY)) return
    // A new press from the same pointer replaces a stale gesture left behind
    // by a window switch or a release outside the browser.
    if (drag) {
      if (drag.pointer !== e.pointerId || ((e.buttons & drag.mask) !== 0 && e.button !== drag.button)) return
      cancelDrag()
    }
    reveal()
    const point = { x: e.clientX, y: e.clientY }
    const mode = inspectOnly() && e.button !== 1 ? 'rotate' : gestureMode(e.button, e.altKey, rig.state.model)
    drag = {
      start: point,
      last: point,
      mode,
      moved: false,
      pointer: e.pointerId,
      button: e.button,
      mask: BUTTON_MASKS[e.button],
      mouse: e.pointerType === 'mouse',
    }
    inputTrace.add('gesture', { mode, point, pointer: e.pointerId })
    try {
      canvas.setPointerCapture(e.pointerId)
    } catch (error) {
      // Window listeners still receive releases when capture is unavailable.
      inputTrace.add('capture unavailable', { name: error.name })
    }
  }
  canvas.onlostpointercapture = e => {
    if (drag?.pointer === e?.pointerId && e.buttons === 0) finishPointer(e)
  }
  canvas.onpointercancel = e => {
    if (drag?.pointer === e.pointerId) cancelDrag()
  }
  window.addEventListener('blur', cancelDrag)
  canvas.oncontextmenu = e => e.preventDefault()

  function movePointer(point) {
    if (point.x === drag.last.x && point.y === drag.last.y) return
    const wasMoved = drag.moved
    const threshold = drag.mode === 'select' ? SELECT_THRESHOLD : DRAG_THRESHOLD
    drag.moved ||= Math.hypot(point.x - drag.start.x, point.y - drag.start.y) > threshold
    if (drag.mode === 'select' && drag.moved) tactics.showBox(drag.start, point)
    if (drag.mode === 'rotate' || (drag.mode === 'order' && drag.moved)) {
      // A right drag starts orbiting from the press point once it moves.
      const previous = drag.mode === 'order' && !wasMoved ? drag.start : drag.last
      rig.orbit(point.x - previous.x, point.y - previous.y)
    }
    if (drag.mode === 'pan') rig.pan(drag.last, point)
    drag.last = point
  }
  function finishPointer(e) {
    if (!drag) return
    const point = { x: e.clientX, y: e.clientY }
    movePointer(point)
    const { start, mode, moved } = drag
    inputTrace.add('commit', { start, point, mode, moved, shift: e.shiftKey })
    drag = null
    if (mode === 'select') tactics.select(start, point, e.shiftKey, moved)
    if (mode === 'order' && !moved) tactics.order(point.x, point.y)
  }
  function trackPointer(e) {
    if (drag?.pointer !== e.pointerId) return
    if (drag.mouse && (e.buttons & drag.mask) === 0 && typeof e.buttons === 'number') finishPointer(e)
    else movePointer({ x: e.clientX, y: e.clientY })
  }
  canvas.onpointermove = trackPointer
  canvas.onpointerup = e => {
    if (drag?.pointer === e.pointerId) finishPointer(e)
  }
  // Releases and moves outside the canvas still belong to the gesture.
  window.addEventListener('pointermove', e => e.target !== canvas && trackPointer(e), true)
  window.addEventListener(
    'pointerup',
    e => e.target !== canvas && drag?.pointer === e.pointerId && finishPointer(e),
    true,
  )
  window.addEventListener('mouseup', e => drag?.mouse && drag.button === e.button && finishPointer(e), true)
  canvas.onwheel = e => {
    e.preventDefault()
    rig.zoomAt(e.clientX, e.clientY, e.deltaY)
  }
  return { isDragging: () => drag !== null }
}
