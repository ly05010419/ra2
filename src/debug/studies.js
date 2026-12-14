// Calibration hooks for fitting the scene to its reference frame, enabled by
// URL flags, and the fixed reference capture used by the regression tests.
import * as T from 'three'

import { H, W, ground, scene } from '../engine/kit.js'
import { assemblyPoses } from '../world/calibration/registration.js'
import { world } from '../world/index.js'
import { coating, intensity, pass, sunlight, time } from '../render/uniforms.js'
import { setLiveMaterials } from '../render/materials.js'
import { bakeUnitShadows } from '../render/unit-shadows.js'
import { bake } from '../render/bake.js'
import { drawWorld } from '../render/draw.js'
const CLEAR_COLOR = 0x090c10

/** `window.__tidalCaptureReferenceFrame(offset, ids)` renders the fixed W × H frame and returns its RGBA pixels. */
export function installReferenceCapture({ renderer, camera, casters, rig, session }) {
  window.__tidalCaptureReferenceFrame = (offset = 0, ids = false) => {
    const saved = {
      view: rig.snapshot(),
      ratio: renderer.getPixelRatio(),
      size: renderer.getSize(new T.Vector2()),
      time: time.value,
    }
    time.value = 0
    rig.frameReference(offset)
    renderer.setPixelRatio(1)
    renderer.setSize(W, H, false)
    renderer.setViewport(0, 0, W, H)
    renderer.setScissorTest(false)
    renderer.setClearColor(CLEAR_COLOR)
    renderer.clear()
    if (!ids && casters.children[0].geometry === casters.userData.fitted) {
      bakeUnitShadows(renderer, camera, casters)
      session.shadowDirty = true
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
    time.value = saved.time
    renderer.setPixelRatio(saved.ratio)
    renderer.setSize(saved.size.x, saved.size.y, false)
    rig.restore(saved.view)
    return pixels
  }
}

const capture = () => window.__tidalCaptureReferenceFrame()

// ?sunStudy: window.tidalFitLight(azimuth, elevation, diffuse, sky) re-bakes the sun.
function installSunStudy({ renderer, camera, casters }) {
  window.tidalFitLight = (a, b, d, s) => {
    intensity.value.set(d, s)
    if (a !== sunlight.value.x || b !== sunlight.value.y) {
      sunlight.value.set(a, b)
      renderer.setScissorTest(false)
      bake(renderer, camera, true)
      bakeUnitShadows(renderer, camera, casters)
    }
    return capture()
  }
}

// ?coatingStudy: window.fitCoating(values) replaces the calibrated coating table.
function installCoatingStudy() {
  window.fitCoating = values => {
    if (!values) return Array.from(coating.value)
    coating.value.set(values)
    return capture()
  }
}

// ?meshStudy: window.fitMeshes({id: [dx, dy, height, span, yaw]}) re-poses assemblies.
function installMeshStudy({ renderer, camera }) {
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
    return capture()
  }
}

const STUDIES = { sunStudy: installSunStudy, coatingStudy: installCoatingStudy, meshStudy: installMeshStudy }

/** Studies freeze time so every fitted frame is evaluated at the same instant. */
export function installStudies(options, context) {
  for (const [flag, install] of Object.entries(STUDIES)) {
    if (!options.has(flag)) continue
    context.session.paused = true
    install(context)
  }
}
