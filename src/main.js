import './world/index.js'
import * as T from 'three'
import { H, PI, W, ground, scene, vec } from './engine/kit.js'
import { assemblyPoses } from './world/calibration/registration.js'
import { world } from './world/index.js'
import { coating, intensity, pass, sunlight, time } from './render/uniforms.js'
import { lighting, setLiveMaterials } from './render/materials.js'
import { bakeUnitShadows, makeUnitCasters } from './render/unit-shadows.js'
import { bake } from './render/bake.js'
import { drawWorld } from './render/draw.js'
import { homeFocus, homePitch, makeCamera, placeCamera } from './view/camera.js'
import { inputTrace } from './debug/input-trace.js'
import { createTactics } from './gameplay/tactics.js'
import { createPerformanceHud } from './debug/performance-hud.js'
import { createFrameBenchmark } from './debug/frame-benchmark.js'
const $ = s => document.querySelector(s),
  canvas = $('canvas'),
  bar = $('nav')
function start() {
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: false })
  const camera = makeCamera()
  const performanceHud = createPerformanceHud()
  const options = new URLSearchParams(location.search)
  if (options.has('fps-check')) {
    renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
      throw Error(
        [gl.getProgramInfoLog(program), gl.getShaderInfoLog(vertex), gl.getShaderInfoLog(fragment)]
          .filter(Boolean)
          .join('\n'),
      )
    }
  }
  let model = true,
    paused = options.has('paused'),
    zoom = 1,
    angle = PI / 4,
    pitch = homePitch,
    drag = null,
    timer,
    dirty = true
  const focus = homeFocus.clone()
  const groundPlane = new T.Plane(vec(0, 1, 0), 0),
    ray = new T.Raycaster()
  let scale = 1
  const viewport = () => {
    const w = scale * W,
      h = scale * H
    return { x: (innerWidth - w) / 2, y: (innerHeight - h) / 2, w, h }
  }
  const tactics = createTactics(camera, groundAt, viewport, () => {
    dirty = true
  })
  function pointInView(x, y) {
    const bounds = viewport()
    return x >= bounds.x && x <= bounds.x + bounds.w && y >= bounds.y && y <= bounds.y + bounds.h
  }
  function update() {
    scale = Math.min(innerWidth / W, innerHeight / H)
    // Limit low orbits so the top corners stay over the finite island mesh.
    focus.clampLength(0, 1550)
    const half = (camera.fov * PI) / 360
    const limit = 5100 - focus.length()
    const minPitch = half + Math.asin(Math.min(0.97, (624 * Math.cos(half) * Math.hypot(1, W / H)) / (zoom * limit)))
    pitch = T.MathUtils.clamp(pitch, minPitch, 1.48)
    placeCamera(camera, focus, angle, pitch, zoom)
    dirty = true
  }
  function groundAt(x, y) {
    if (!pointInView(x, y)) return null
    ray.setFromCamera(new T.Vector2((2 * x - innerWidth) / (W * scale), (innerHeight - 2 * y) / (H * scale)), camera)
    return ray.ray.intersectPlane(groundPlane, new T.Vector3())
  }
  function reset() {
    angle = PI / 4
    pitch = homePitch
    zoom = 1
    focus.copy(homeFocus)
    update()
  }
  function view(toModel) {
    model = toModel
    $('#coast').classList.toggle('active', !model)
    $('#orbit').classList.toggle('active', model)
  }
  function reveal() {
    bar.classList.remove('hidden')
    clearTimeout(timer)
    timer = setTimeout(() => bar.classList.add('hidden'), 2500)
  }
  const qualityButton = $('#qualityToggle')
  const renderWidth = 2560,
    renderHeight = 1440
  let shadowDirty = false
  let fullQuality = options.has('quality') || !!$('#verify')
  function updateQuality() {
    const label = fullQuality ? '原画质' : '2K 实时'
    qualityButton.textContent = label
    qualityButton.setAttribute?.('aria-pressed', String(fullQuality))
    $('#performance-mode').textContent = label
    dirty = true
  }
  function resize() {
    const ratio = fullQuality ? devicePixelRatio : 1
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio)
    renderer.setSize(fullQuality ? innerWidth : renderWidth, fullQuality ? innerHeight : renderHeight, false)
    update()
  }
  window.onresize = resize
  window.onpointermove = reveal
  for (const event of [
    'pointerdown',
    'pointermove',
    'pointerup',
    'pointercancel',
    'gotpointercapture',
    'lostpointercapture',
    'mouseup',
  ]) {
    window.addEventListener(event, e => inputTrace.pointer(e, drag), true)
  }
  const buttonMasks = [1, 4, 2]
  function cancelDrag() {
    drag = null
    tactics.cancel()
  }
  canvas.onpointerdown = e => {
    if (e.button < 0 || e.button > 2 || !pointInView(e.clientX, e.clientY)) return
    // A new press from the same pointer replaces a stale gesture left behind
    // by a window switch or a release outside the browser.
    if (drag) {
      if (drag.pointer !== e.pointerId || ((e.buttons & drag.mask) !== 0 && e.button !== drag.button)) return
      cancelDrag()
    }
    reveal()
    const point = { x: e.clientX, y: e.clientY }
    const mode =
      e.button === 1 ? 'pan' : e.button === 2 ? 'order' : e.altKey && model ? 'rotate' : e.altKey ? 'pan' : 'select'
    drag = {
      start: point,
      last: point,
      mode,
      moved: false,
      pointer: e.pointerId,
      button: e.button,
      mask: buttonMasks[e.button],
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
    const x = point.x - drag.last.x,
      y = point.y - drag.last.y
    if (x === 0 && y === 0) return
    const wasMoved = drag.moved
    const threshold = drag.mode === 'select' ? 3 : 5
    drag.moved ||= Math.hypot(point.x - drag.start.x, point.y - drag.start.y) > threshold
    if (drag.mode === 'select' && drag.moved) tactics.showBox(drag.start, point)
    const rotate = drag.mode === 'rotate' || (drag.mode === 'order' && drag.moved)
    if (rotate) {
      const previous = drag.mode === 'order' && !wasMoved ? drag.start : drag.last
      angle -= (point.x - previous.x) * 0.006
      pitch = T.MathUtils.clamp(pitch + (point.y - previous.y) * 0.005, 0.24, 1.48)
      update()
    }
    if (drag.mode === 'pan') {
      const a = groundAt(drag.last.x, drag.last.y),
        b = groundAt(point.x, point.y)
      if (a && b) {
        focus.add(a.sub(b))
        update()
      }
    }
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
  window.addEventListener(
    'pointermove',
    e => {
      if (e.target !== canvas) trackPointer(e)
    },
    true,
  )
  window.addEventListener(
    'pointerup',
    e => {
      if (e.target !== canvas && drag?.pointer === e.pointerId) finishPointer(e)
    },
    true,
  )
  window.addEventListener(
    'mouseup',
    e => {
      if (drag?.mouse && drag.button === e.button) finishPointer(e)
    },
    true,
  )
  canvas.onwheel = e => {
    e.preventDefault()
    const a = groundAt(e.clientX, e.clientY)
    zoom = T.MathUtils.clamp(zoom * Math.exp(-e.deltaY * 0.0015), 0.85, 4)
    update()
    const b = groundAt(e.clientX, e.clientY)
    if (a && b) {
      focus.add(a.sub(b))
      update()
    }
  }
  function turn(step) {
    model = true
    angle += (step * PI) / 4
    $('#coast').classList.remove('active')
    $('#orbit').classList.add('active')
    update()
    reveal()
  }
  $('#turnL').onclick = () => turn(-1)
  $('#turnR').onclick = () => turn(1)
  $('#home').onclick = reset
  $('#inputLog').onclick = inputTrace.toggle
  $('#performanceToggle').onclick = performanceHud.toggle
  qualityButton.onclick = () => {
    fullQuality = !fullQuality
    shadowDirty = true
    updateQuality()
    resize()
  }
  $('#orbit').onclick = () => view(true)
  $('#coast').onclick = () => view(false)
  $('#pause').onclick = () => {
    paused = !paused
    $('#pause').textContent = paused ? '播放' : '暂停'
  }
  $('#full').onclick = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
  document.onfullscreenchange = () => ($('#full').textContent = document.fullscreenElement ? '退出全屏' : '全屏')
  bar.onclick = e => {
    e.target.blur()
    reveal()
  }
  window.onkeydown = e => {
    if (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey || $('#inspect')) return
    if (e.code === 'KeyQ') turn(-1)
    if (e.code === 'KeyE') turn(1)
    if (e.code === 'KeyV') view(!model)
    if (e.code === 'Space') {
      e.preventDefault()
      $('#pause').click()
    }
    if (e.code === 'KeyR') reset()
    if (e.code === 'Escape') tactics.clear()
    if (e.code === 'F8') {
      e.preventDefault()
      inputTrace.toggle()
    }
    if (e.code === 'KeyP') performanceHud.toggle()
  }
  resize()
  view(true)
  updateQuality()
  if (paused) $('#pause').textContent = '播放'
  // The review page can be opened in a background window with animation
  // callbacks throttled. Bake before enabling capture, independently of rAF.
  scene.overrideMaterial = lighting
  renderer.setScissorTest(false)
  const casters = makeUnitCasters()
  bake(renderer, camera)
  bakeUnitShadows(renderer, camera, casters, !fullQuality)
  dirty = true
  window.tidalReady = true
  window.dispatchEvent(new Event('tidal-ready'))
  let benchmarkTargets
  const benchmark = options.has('fps-check')
    ? createFrameBenchmark(
        offset => {
          angle = PI / 4 + offset
          update()
        },
        reset,
        orderIndex => {
          const { x, y, w, h } = viewport()
          const point = (u, v) => ({ x: x + w * u, y: y + h * v })
          if (orderIndex === 0) {
            tactics.select(point(0.41, 0.44), point(0.74, 0.82), false, true)
            benchmarkTargets = [
              [0.61, 0.5],
              [0.55, 0.66],
            ].map(([u, v]) => {
              const target = point(u, v)
              return groundAt(target.x, target.y)
            })
          }
          tactics.orderTo(benchmarkTargets[orderIndex % benchmarkTargets.length])
        },
      )
    : null
  let last = performance.now()
  function frame(now) {
    inputTrace.frame(now)
    const frameInterval = Math.max(0, now - last)
    const dt = Math.min(0.08, frameInterval / 1000)
    last = now
    benchmark?.before(now)
    performanceHud.begin()
    const moved = !paused && dt > 0 && tactics.advance(dt)
    if (!paused) time.value += dt
    if (moved || shadowDirty) {
      renderer.setScissorTest(false)
      bakeUnitShadows(renderer, camera, casters, !fullQuality)
      shadowDirty = false
      performanceHud.record('shadow', renderer.info.render)
    }
    const rendered = dirty || !paused
    if (rendered) {
      renderer.setScissorTest(false)
      renderer.setClearColor(0x090c10)
      const { x, y, w, h } = fullQuality ? viewport() : { x: 0, y: 0, w: renderWidth, h: renderHeight }
      renderer.setViewport(x, y, w, h)
      if (fullQuality) {
        renderer.clear()
        renderer.setScissor(x, y, w, h)
        renderer.setScissorTest(true)
      } else {
        // The full-window 2K pass has opaque terrain under every camera ray.
        renderer.clear(false, true, false)
      }
      drawWorld(renderer, camera, performanceHud, fullQuality, zoom)
      dirty = false
    }
    performanceHud.end(now, rendered, paused)
    benchmark?.after(now, moved)
    tactics.updateMarkers(now)
    requestAnimationFrame(frame)
  }
  frame(last)

  if (new URLSearchParams(location.search).has('sunStudy')) {
    paused = true
    window.tidalFitLight = (a, b, d, s) => {
      intensity.value.set(d, s)
      if (a !== sunlight.value.x || b !== sunlight.value.y) {
        sunlight.value.set(a, b)
        renderer.setScissorTest(false)
        bake(renderer, camera, true)
        bakeUnitShadows(renderer, camera, casters)
      }
      return window.__tidalCaptureReferenceFrame()
    }
  }
  if (new URLSearchParams(location.search).has('coatingStudy')) {
    paused = true
    window.fitCoating = values => {
      if (!values) return Array.from(coating.value)
      coating.value.set(values)
      return window.__tidalCaptureReferenceFrame()
    }
  }
  if (new URLSearchParams(location.search).has('meshStudy')) {
    paused = true
    const parts = [],
      tint = new T.Color()
    for (const mesh of world.children)
      for (let i = 0; i < mesh.count; i++) {
        mesh.getColorAt(i, tint)
        const id = Math.floor(tint.g / 2)
        if (!assemblyPoses[id] || (id >= 52 && id <= 58) || id > 79) continue
        const matrix = new T.Matrix4()
        mesh.getMatrixAt(i, matrix)
        parts.push({ mesh, i, matrix, id })
      }
    window.fitMeshes = inputs => {
      const transforms = {}
      for (const [id, [dx, dy, height, span, yaw]] of Object.entries(inputs)) {
        const [x, y, a, b] = assemblyPoses[id],
          pivot = ground(x + a, y + b)
        transforms[id] = new T.Matrix4()
          .makeTranslation(ground(x + a + dx, y + b + dy))
          .multiply(new T.Matrix4().makeRotationY(yaw))
          .multiply(new T.Matrix4().makeScale(span, height, span))
          .multiply(new T.Matrix4().makeTranslation(pivot.negate()))
      }
      const scratch = new T.Matrix4()
      for (const { mesh, i, id, matrix } of parts) {
        mesh.setMatrixAt(i, scratch.multiplyMatrices(transforms[id], matrix))
        mesh.instanceMatrix.needsUpdate = true
      }
      renderer.setScissorTest(false)
      bake(renderer, camera)
      return window.__tidalCaptureReferenceFrame()
    }
  }
  window.__tidalCaptureReferenceFrame = (offset = 0, ids = false) => {
    const saved = {
      model,
      angle,
      pitch,
      zoom,
      focus: focus.clone(),
      ratio: renderer.getPixelRatio(),
      size: renderer.getSize(new T.Vector2()),
      time: time.value,
    }
    model = false
    angle = PI / 4 + offset
    pitch = homePitch
    zoom = 1
    focus.copy(homeFocus)
    time.value = 0
    update()
    renderer.setPixelRatio(1)
    renderer.setSize(W, H, false)
    renderer.setViewport(0, 0, W, H)
    renderer.setScissorTest(false)
    renderer.setClearColor(0x090c10)
    renderer.clear()
    if (!ids && casters.children[0].geometry === casters.userData.fitted) {
      bakeUnitShadows(renderer, camera, casters)
      shadowDirty = true
    }
    if (ids) {
      setLiveMaterials(false)
      pass.value = ids === true ? 3 : ids
      renderer.render(scene, camera)
      pass.value = 0
    } else drawWorld(renderer, camera)
    const gl = renderer.getContext(),
      pixels = new Uint8Array(W * H * 4)
    gl.finish()
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    model = saved.model
    angle = saved.angle
    pitch = saved.pitch
    zoom = saved.zoom
    focus.copy(saved.focus)
    time.value = saved.time
    renderer.setPixelRatio(saved.ratio)
    renderer.setSize(saved.size.x, saved.size.y, false)
    update()
    return pixels
  }
}
try {
  start()
} catch (err) {
  console.error(err)
  canvas.remove()
  bar.remove()
  const note = document.createElement('aside')
  note.textContent = 'Three.js error: ' + (err?.stack || err)
  note.style.cssText =
    'position:fixed;z-index:9999;inset:auto 12px 12px 12px;padding:12px;background:#ffe9b0;color:#15110a;font:13px monospace;white-space:pre-wrap;max-height:40vh;overflow:auto'
  document.body.append(note)
}
