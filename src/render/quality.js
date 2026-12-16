// Live rendering holds vertical resolution constant as the field of view widens.
const RENDER_HEIGHT = 1440

export function createQuality({ renderer, rig, button, modeLabel, fullQuality, invalidate }) {
  let full = fullQuality
  let liveWidth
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
    rig.update()
    const { w, h } = rig.viewport()
    liveWidth = Math.round((RENDER_HEIGHT * w) / h)
    renderer.setSize(full ? innerWidth : liveWidth, full ? innerHeight : RENDER_HEIGHT, false)
  }
  /** Flip the mode; `beforeResize` runs once the flag has changed. */
  function toggle(beforeResize) {
    full = !full
    beforeResize()
    updateLabels()
    resize()
  }
  const drawViewport = () => (full ? rig.viewport() : { x: 0, y: 0, w: liveWidth, h: RENDER_HEIGHT })
  return { isFull: () => full, updateLabels, resize, toggle, drawViewport }
}
