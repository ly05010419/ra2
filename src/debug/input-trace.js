export const inputTrace = (() => {
  const events = []
  let shown = false,
    sequence = 0,
    frameTime = 0,
    frameDuration = 0
  let panel, status
  function add(event, data = {}) {
    events.push({ n: ++sequence, t: Math.round(performance.now() * 10) / 10, event, ...data })
    if (events.length > 1500) events.shift()
    if (event === 'result' && shown) {
      updateStatus(data)
      console.info('[潮汐前哨] 选择结果', data)
    }
  }
  function updateStatus(data) {
    status.textContent = data
      ? `最近一次${data.box ? '框选' : '点选'} · 命中 ${data.selected.length} 个单位`
      : '日志会自动记录操作。复现后点保存日志。'
  }
  function toggle() {
    if (!panel) {
      panel = document.createElement('section')
      panel.id = 'input-trace'
      panel.innerHTML =
        '<header>输入日志 <button type="button" class="trace-close" aria-label="关闭日志">×</button></header><p></p><button type="button" class="trace-save">保存日志</button>'
      document.body.append(panel)
      status = panel.querySelector('p')
      panel.querySelector('.trace-close').onclick = toggle
      panel.querySelector('.trace-save').onclick = () => {
        add('save')
        const data = { build: __TIDAL_BUILD__, viewport: [innerWidth, innerHeight], events }
        const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
        const link = document.createElement('a')
        link.href = url
        link.download = 'tidal-selection-log-' + Date.now() + '.json'
        link.click()
        setTimeout(() => URL.revokeObjectURL(url), 2000)
      }
    }
    shown = !shown
    panel.hidden = !shown
    if (shown) updateStatus(events.findLast(entry => entry.event === 'result'))
  }
  function pointer(event, drag) {
    if (!drag && event.type !== 'pointerdown') return
    add(event.type, {
      x: event.clientX,
      y: event.clientY,
      button: event.button,
      buttons: event.buttons,
      id: event.pointerId,
      target: event.target?.id || event.target?.tagName,
      mode: drag?.mode,
      moved: drag?.moved,
      lag: Math.round(performance.now() - event.timeStamp),
      frameMs: Math.round(frameDuration),
    })
  }
  return {
    add,
    toggle,
    pointer,
    frame(now) {
      frameDuration = frameTime ? now - frameTime : 0
      frameTime = now
    },
  }
})()
