import { PI } from '../engine/kit.js'
export function createFrameBenchmark(orbit, reset, order) {
  const panel = document.createElement('aside')
  panel.id = 'frame-benchmark'
  panel.style.cssText = 'left:auto;right:14px;bottom:72px;white-space:pre-line;font-variant-numeric:tabular-nums'
  document.body.append(panel)
  const phases = [
    { label: '默认机位', warmup: 5000, duration: 5000 },
    { label: '360° 旋转', warmup: 1000, duration: 8000, orbit: true },
    { label: '单位移动', warmup: 600, duration: 6000, move: true },
    { label: '旋转并移动', warmup: 600, duration: 8000, orbit: true, move: true },
  ]
  const results = []
  let index = 0,
    start = null,
    previous = null,
    times = [],
    movement = 0,
    nextOrder = 0
  function summarize(label) {
    const intervals = times.slice(1).map((time, i) => time - times[i])
    let minimum = Infinity
    for (let i = 0, end = 1; i < times.length; i++) {
      while (end < times.length && times[end] - times[i] < 1000) end++
      if (end < times.length) minimum = Math.min(minimum, (1000 * (end - i)) / (times[end] - times[i]))
    }
    const sorted = [...intervals].sort((a, b) => a - b)
    return {
      label,
      average: (1000 * intervals.length) / (times.at(-1) - times[0]),
      minimum,
      p95: sorted[Math.ceil(sorted.length * 0.95) - 1],
      movement,
    }
  }
  function show(status) {
    panel.textContent = [
      '帧率测试 · 最低值按 1 秒滚动窗口计算',
      ...results.map(
        row =>
          `${row.label}  平均 ${row.average.toFixed(1)}  最低 ${row.minimum.toFixed(1)} FPS  P95 ${row.p95.toFixed(1)} ms` +
          (row.movement ? `  移动 ${row.movement} 帧` : ''),
      ),
      status,
    ]
      .filter(Boolean)
      .join('\n')
  }
  function before(now) {
    const phase = phases[index]
    if (!phase || document.hidden) return
    if (start === null) {
      start = now
      show(phase.label + '测试中…')
    }
    const age = now - start
    if (phase.move && age >= nextOrder) {
      order(Math.round(nextOrder / 2600))
      nextOrder += 2600
    }
    if (phase.orbit) orbit(((age - phase.warmup) * PI) / 4000)
  }
  function after(now, moved) {
    const phase = phases[index]
    if (!phase || document.hidden || start === null) return
    if (previous !== null && now - previous > 1000) {
      start = null
      times = []
      movement = 0
      nextOrder = 0
      reset()
      previous = now
      return
    }
    previous = now
    if (now - start < phase.warmup) return
    times.push(now)
    if (moved) movement++
    if (now - start < phase.warmup + phase.duration) return
    results.push(summarize(phase.label))
    index++
    start = null
    times = []
    movement = 0
    nextOrder = 0
    reset()
    show(index === phases.length ? '测试完成' : '')
    if (index === phases.length) window.tidalFrameBenchmark = results
  }
  return { before, after }
}
