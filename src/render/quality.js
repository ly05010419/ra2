// Two render modes: a fixed 2560 × 1440 real-time buffer, or the full window
// at device pixel ratio ("original quality") letterboxed to 16:9.
const RENDER_WIDTH = 2560
const RENDER_HEIGHT = 1440

export function createQuality({ renderer, rig, button, modeLabel, fullQuality, invalidate }) {
  let full = fullQuality
  function updateLabels() {
    const label = full ? '原画质' : '2K 实时'
    button.textContent = label
    button.setAttribute?.('aria-pressed', String(full))
    modeLabel.textContent = label
    invalidate()
  }
  function resize() {
    const ratio = full ? devicePixelRatio : 1
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio)
    renderer.setSize(full ? innerWidth : RENDER_WIDTH, full ? innerHeight : RENDER_HEIGHT, false)
    rig.update()
  }
  /** Flip the mode; `beforeResize` runs once the flag has changed. */
  function toggle(beforeResize) {
    full = !full
    beforeResize()
    updateLabels()
    resize()
  }
  const drawViewport = () => (full ? rig.viewport() : { x: 0, y: 0, w: RENDER_WIDTH, h: RENDER_HEIGHT })
  return { isFull: () => full, updateLabels, resize, toggle, drawViewport }
}
