import { airships } from './render/airships.js'
import { soviet, studioModel, studioIds } from './faction.js'
// Entry point: build the world, then wire the camera, input, UI and render loop.
import './world/index.js'
import * as T from 'three'

import { base, scene } from './engine/kit.js'
import { isolateModel, unitMotion } from './render/uniforms.js'
import { lighting } from './render/materials.js'
import { bakeUnitShadows, makeUnitCasters } from './render/unit-shadows.js'
import { bake } from './render/bake.js'
import { makeCamera } from './view/camera.js'
import { createCameraRig } from './view/camera-rig.js'
import { inputTrace } from './debug/input-trace.js'
import { createTactics } from './gameplay/tactics.js'
import { createPerformanceHud } from './debug/performance-hud.js'
import { createFrameBenchmark } from './debug/frame-benchmark.js'
import { createQuality } from './render/quality.js'
import { createPointerInput } from './input/pointer.js'
import { bindKeyboard } from './input/keyboard.js'
import { createToolbar } from './ui/toolbar.js'
import { createLoop } from './app/loop.js'
import { installReferenceCapture, installStudies } from './debug/studies.js'
const $ = s => document.querySelector(s),
  canvas = $('canvas'),
  bar = $('#toolbar')
// Public builds (the Vercel deployment) hide the toolbar and stay on the
// fixed 2K real-time buffer; original quality is only for local work.
const PUBLIC_BUILD = __TIDAL_PUBLIC__

// Throw shader compile errors during the benchmark so failures are visible.
function failOnShaderErrors(renderer) {
  renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
    throw Error(
      [gl.getProgramInfoLog(program), gl.getShaderInfoLog(vertex), gl.getShaderInfoLog(fragment)]
        .filter(Boolean)
        .join('\n'),
    )
  }
}

// ?fps-check: select the tanks once, then alternate two move orders.
function createBenchmark(rig, tactics) {
  let targets
  return createFrameBenchmark(rig.setOrbitOffset, rig.reset, orderIndex => {
    const { x, y, w, h } = rig.viewport()
    const point = (u, v) => ({ x: x + w * u, y: y + h * v })
    if (orderIndex === 0) {
      tactics.select(point(0.41, 0.44), point(0.74, 0.82), false, true)
      targets = [
        [0.61, 0.5],
        [0.55, 0.66],
      ].map(([u, v]) => {
        const target = point(u, v)
        return rig.groundAt(target.x, target.y)
      })
    }
    tactics.orderTo(targets[orderIndex % targets.length])
  })
}

function start() {
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: false })
  const camera = makeCamera()
  const hud = createPerformanceHud()
  const options = new URLSearchParams(location.search)
  const current = $(soviet ? '#soviet' : '#allies')
  current.setAttribute('aria-current', 'page')
  current.removeAttribute('href')
  document.title = '潮汐前哨 · ' + current.textContent.trim() + '基地'
  const other = new URL(location.href)
  for (const id of Object.keys(studioIds)) other.searchParams.delete(id)
  other.searchParams.delete('dock')
  if (soviet) other.searchParams.delete('faction')
  else other.searchParams.set('faction', 'soviet')
  $(soviet ? '#allies' : '#soviet').href = other.href
  if (PUBLIC_BUILD) bar.style.display = 'none'
  if (options.has('fps-check')) failOnShaderErrors(renderer)

  // Shared frame flags: paused freezes time, dirty requests a redraw and
  // shadowDirty a unit shadow refresh.
  const session = { paused: options.has('paused'), dirty: true, shadowDirty: false }
  const invalidate = () => (session.dirty = true)
  const rig = createCameraRig(camera, invalidate)
  const tactics = createTactics(camera, rig.groundAt, rig.viewport, invalidate, airships)
  const quality = createQuality({
    renderer,
    rig,
    button: $('#qualityToggle'),
    modeLabel: $('#performance-mode'),
    fullQuality: !PUBLIC_BUILD && (options.has('quality') || !!$('#verify')),
    invalidate,
  })
  const toolbar = createToolbar(bar)

  window.onresize = quality.resize
  window.onpointermove = toolbar.reveal
  createPointerInput({ canvas, rig, tactics, reveal: toolbar.reveal, inspectOnly: () => isolateModel.value })

  const setView = modelView => {
    rig.state.model = modelView
    toolbar.showViewMode(modelView)
  }
  const yardFront = options.get('yard') === 'front'
  const details = soviet
    ? [
        ['kirov', '基洛夫空艇', 3.2, Math.PI / 4, 0.42, 206, new T.Vector3(0, 7, 0)],
        ['miner', '车辆 6', 3.2, Math.PI / 4, 0.5, 110, new T.Vector3(2, 20, 0)],
        ['light', '车辆 3', 3.2, Math.PI / 4, 0.52, 100, new T.Vector3(6, 17, 0)],
        ['tank', '车辆 1', 3.2, Math.PI / 4, 0.51, 108, new T.Vector3(7, 22, 0)],
        ['yard', '装配厂 · 苏军建造厂', 3.2, yardFront ? -0.38 : -Math.PI / 4, 0.47, 304, new T.Vector3(0, 72, 0)],
        ['tesla', '能源站 · 东侧磁能塔', 3.2, 0.4, 0.425, 1536, new T.Vector3(0, 502, 0)],
        // Keep the foreground tower clear of the lab stairs in the base view.
        ['lab', '作战实验室', 3.2, studioModel === 'lab' ? Math.PI / 4 : 0.71, 0.46, 1317, new T.Vector3(0, 370, 0)],
        ['reactor', '能源站 · 磁能反应炉', 3.3, 0.78, 0.46, 1402, new T.Vector3(0, 384, 0)],
        ['nuclear', '能源站 · 三塔核电站', 3.5, -0.21, 0.454, 1106, new T.Vector3(24, 231, 0)],
        ['orb', '能源站 · 能量球', 3.25, 0.78, 0.477, 1168, new T.Vector3(0, 255, 0)],
        ['radar', '雷达站 · 双碟天线', 3.3, studioModel === 'radar' ? 0 : -0.59, 0.42, 1402, new T.Vector3(0, 470, 0)],
        [
          'barracks',
          '营房 · 苏军兵营',
          3.4,
          studioModel === 'barracks' ? 0.51 : 0.73,
          0.356,
          1681,
          new T.Vector3(0, 603, 0),
        ],
        ['silo', '苏军发射井', 3.2, Math.PI / 4, 0.46, 825, new T.Vector3(0, 168, 0)],
        [
          'dock',
          '苏军船厂',
          4,
          Math.PI / 4,
          0.48,
          studioModel === 'dock' ? 1065 : 1550,
          new T.Vector3(10, studioModel === 'dock' ? 304 : 202, 0),
        ],
        ['launch', '苏军快艇', 3.2, 0.72, 0.58, 256, new T.Vector3(0, 61, 0)],
        ['cruiser', '苏军巡洋舰', 3.2, 0.72, 0.56, 295, new T.Vector3(0, 35, 0)],
        ['oil', '科技钻油井', 3.2, Math.PI / 4, 0.46, 695, new T.Vector3(0, 148, 0)],
        ['factory', '车库 · 战车工厂', 3.2, -Math.PI / 4, 0.497, 1200, new T.Vector3(0, 277, 0)],
        ['refinery', '精炼厂 · 熔炼车间', 28.7, 0.565, 0.415, 1254, new T.Vector3(0, 190, 0)],
      ]
    : [['dock', '盟军船厂', 5, 0, Math.PI / 6, 693, new T.Vector3(34, 189, 0)]]
  const factions = $('#factions')
  const dock = $('#dock')
  dock.hidden = false
  function leaveDetail() {
    isolateModel.value = false
    delete factions.dataset.detail
    dock.setAttribute('aria-pressed', 'false')
    dock.textContent = '船厂'
  }
  const reset = () => {
    leaveDetail()
    rig.reset()
  }
  for (const [id, name, fov, yaw, pitch, height, focus] of details) {
    function showDetail() {
      leaveDetail()
      isolateModel.value = studioModel === id
      if (isolateModel.value) tactics.clear()
      const model = id === 'kirov' ? airships[0] : base.getObjectByName(name)
      const target = model.localToWorld(focus.clone())
      let angle = model.rotation.y + yaw
      const motionIndex = model.userData.motionIndex
      if (motionIndex !== undefined) {
        const motion = unitMotion.value[motionIndex]
        target.applyMatrix4(motion)
        angle += Math.atan2(motion.elements[8], motion.elements[0])
      }
      rig.restore({
        maxZoom: motionIndex !== undefined ? 18 : id === 'kirov' ? 11 : undefined,
        fov,
        angle,
        pitch,
        zoom: 1248 / (height * model.scale.x),
        focus: target,
      })
      setView(true)
      factions.dataset.detail = id
      if (id === 'dock') {
        dock.setAttribute('aria-pressed', 'true')
        dock.textContent = '全景'
      }
    }
    if (id === 'dock')
      dock.onclick = () => {
        if (factions.dataset.detail === id) reset()
        else showDetail()
        dock.blur()
      }
    if (studioModel === id || (!studioModel && options.has(id))) showDetail()
  }
  const turn = step => {
    rig.turn(step)
    toolbar.showViewMode(true)
    toolbar.reveal()
  }
  const actions = {
    turn,
    setView,
    reset,
    toggleInputLog: inputTrace.toggle,
    togglePerformance: hud.toggle,
    toggleQuality: () => PUBLIC_BUILD || quality.toggle(() => (session.shadowDirty = true)),
    togglePause: () => {
      session.paused = !session.paused
      toolbar.showPaused(session.paused)
    },
  }
  toolbar.bind(actions)
  bindKeyboard({
    turnLeft: () => turn(-1),
    turnRight: () => turn(1),
    toggleView: () => setView(!rig.state.model),
    pressPause: toolbar.pressPause,
    reset,
    clearSelection: tactics.clear,
    toggleInputLog: inputTrace.toggle,
    togglePerformance: hud.toggle,
  })

  quality.resize()
  setView(true)
  quality.updateLabels()
  if (session.paused) toolbar.showPaused(true)

  // The review page can be opened in a background window with animation
  // callbacks throttled. Bake before enabling capture, independently of rAF.
  scene.overrideMaterial = lighting
  renderer.setScissorTest(false)
  const casters = makeUnitCasters()
  bake(renderer, camera)
  bakeUnitShadows(renderer, camera, casters, !quality.isFull())
  session.dirty = true
  window.tidalReady = true
  window.dispatchEvent(new Event('tidal-ready'))

  const benchmark = options.has('fps-check') ? createBenchmark(rig, tactics) : null
  createLoop({ renderer, camera, rig, tactics, hud, benchmark, casters, session, quality }).start()

  const context = { renderer, camera, casters, rig, session }
  installStudies(options, context)
  installReferenceCapture(context)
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
