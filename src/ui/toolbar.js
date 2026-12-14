// The auto-hiding toolbar at the bottom of the window.
const HIDE_AFTER_MS = 2500
const $ = selector => document.querySelector(selector)

export function createToolbar(bar) {
  let timer
  function reveal() {
    bar.classList.remove('hidden')
    clearTimeout(timer)
    timer = setTimeout(() => bar.classList.add('hidden'), HIDE_AFTER_MS)
  }
  function showViewMode(modelView) {
    $('#coast').classList.toggle('active', !modelView)
    $('#orbit').classList.toggle('active', modelView)
  }
  const showPaused = paused => ($('#pause').textContent = paused ? '播放' : '暂停')
  const pressPause = () => $('#pause').click()

  function bind(actions) {
    $('#turnL').onclick = () => actions.turn(-1)
    $('#turnR').onclick = () => actions.turn(1)
    $('#home').onclick = actions.reset
    $('#inputLog').onclick = actions.toggleInputLog
    $('#performanceToggle').onclick = actions.togglePerformance
    $('#qualityToggle').onclick = actions.toggleQuality
    $('#orbit').onclick = () => actions.setView(true)
    $('#coast').onclick = () => actions.setView(false)
    $('#pause').onclick = actions.togglePause
    $('#full').onclick = () =>
      document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
    document.onfullscreenchange = () => ($('#full').textContent = document.fullscreenElement ? '退出全屏' : '全屏')
    bar.onclick = e => {
      e.target.blur()
      reveal()
    }
  }
  return { reveal, showViewMode, showPaused, pressPause, bind }
}
