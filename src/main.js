import { soviet } from './faction.js'
// Entry point: build the world, then wire the camera, input, UI and render loop.
import './world/index.js'
import * as T from 'three'

import { base, scene } from './engine/kit.js'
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
  other.searchParams.delete('dock')
  other.searchParams.delete('yard')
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
  if (soviet && options.has('yard')) {
    // Match the front and three-quarter views of the construction yard.
    const front = options.get('yard') === 'front'
    const yard = base.getObjectByName('装配厂 · 苏军建造厂')
    rig.state.fov = front ? 5 : 6
    rig.state.angle = front ? 1.153 : Math.PI / 4
    rig.state.pitch = front ? 0.445 : 0.443
    rig.state.zoom = front ? 3.6 : 3.63
    const right = new T.Vector3(Math.cos(rig.state.angle), 0, -Math.sin(rig.state.angle))
    rig.state.focus
      .copy(yard.position)
      .addScaledVector(right, front ? 17 : 13)
      .setY(front ? 81 : 77)
  }
  const tactics = createTactics(camera, rig.groundAt, rig.viewport, invalidate)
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
  createPointerInput({ canvas, rig, tactics, reveal: toolbar.reveal })

  const setView = modelView => {
    rig.state.model = modelView
    toolbar.showViewMode(modelView)
  }
  const dockButton = $('#dock')
  const reset = () => {
    rig.reset()
    dockButton.setAttribute('aria-pressed', 'false')
    dockButton.textContent = '船厂'
  }
  if (!soviet) {
    const dock = base.getObjectByName('盟军船厂')
    const viewDock = () => {
      // Vertical span and centre of the supplied 596 × 693 view in model units.
      rig.restore({
        fov: 5,
        angle: dock.rotation.y,
        pitch: Math.PI / 6,
        zoom: 1248 / (693 * dock.scale.x),
        focus: dock.localToWorld(new T.Vector3(34, 189, 0)),
      })
      setView(true)
      dockButton.setAttribute('aria-pressed', 'true')
      dockButton.textContent = '全景'
    }
    dockButton.hidden = $('#dock-divider').hidden = false
    dockButton.onclick = () => {
      if (dockButton.getAttribute('aria-pressed') === 'true') reset()
      else viewDock()
      dockButton.blur()
    }
    if (options.has('dock')) viewDock()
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
