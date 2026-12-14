// The animation loop: advance units and time, refresh unit shadows when they
// move, and redraw only when something changed or time is running.

import { time } from '../render/uniforms.js'
import { bakeUnitShadows } from '../render/unit-shadows.js'
import { drawWorld } from '../render/draw.js'
import { inputTrace } from '../debug/input-trace.js'
const MAX_STEP_SECONDS = 0.08
const CLEAR_COLOR = 0x090c10

const frameStep = intervalMs => Math.min(MAX_STEP_SECONDS, Math.max(0, intervalMs) / 1000)

export function createLoop({ renderer, camera, rig, tactics, hud, benchmark, casters, session, quality }) {
  let last = performance.now()
  function frame(now) {
    inputTrace.frame(now)
    const dt = frameStep(now - last)
    last = now
    benchmark?.before(now)
    hud.begin()
    const moved = !session.paused && dt > 0 && tactics.advance(dt)
    if (!session.paused) time.value += dt
    if (moved || session.shadowDirty) {
      renderer.setScissorTest(false)
      bakeUnitShadows(renderer, camera, casters, !quality.isFull())
      session.shadowDirty = false
      hud.record('shadow', renderer.info.render)
    }
    const rendered = session.dirty || !session.paused
    if (rendered) draw()
    hud.end(now, rendered, session.paused)
    benchmark?.after(now, moved)
    tactics.updateMarkers(now)
    requestAnimationFrame(frame)
  }
  function draw() {
    const full = quality.isFull()
    renderer.setScissorTest(false)
    renderer.setClearColor(CLEAR_COLOR)
    const { x, y, w, h } = quality.drawViewport()
    renderer.setViewport(x, y, w, h)
    if (full) {
      renderer.clear()
      renderer.setScissor(x, y, w, h)
      renderer.setScissorTest(true)
    } else {
      // The full-window 2K pass has opaque terrain under every camera ray.
      renderer.clear(false, true, false)
    }
    drawWorld(renderer, camera, hud, full, rig.state.zoom)
    session.dirty = false
  }
  return { start: () => frame(last) }
}
