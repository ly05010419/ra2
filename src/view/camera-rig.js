// Orbit camera and viewport. Wider screens reveal more terrain on both sides.
import * as T from 'three'

import { H, PI, W, vec } from '../engine/kit.js'
import { homeFocus, homePitch, placeCamera } from './camera.js'
export const HOME_ANGLE = PI / 4
const MAX_PITCH = T.MathUtils.degToRad(85)
const MIN_PITCH = T.MathUtils.degToRad(15)
const MIN_ZOOM = 0.85
const MAX_ZOOM = 4
const MAX_FOCUS_DISTANCE = 1550
const ORBIT_PER_PIXEL = 0.006
const PITCH_PER_PIXEL = 0.005
const ZOOM_PER_WHEEL_UNIT = 0.0015

/** Preserve the original framing on narrow windows. */
export function sceneViewport(width, height) {
  const h = Math.min(height, (width * H) / W)
  return { x: 0, y: (height - h) / 2, w: width, h }
}

export const zoomStep = (zoom, deltaY, limit = MAX_ZOOM) =>
  T.MathUtils.clamp(zoom * Math.exp(-deltaY * ZOOM_PER_WHEEL_UNIT), MIN_ZOOM, limit)

export function createCameraRig(camera, onChange) {
  const homeFov = camera.fov
  const state = {
    model: true,
    fov: homeFov,
    angle: HOME_ANGLE,
    pitch: homePitch,
    zoom: 1,
    maxZoom: undefined,
    focus: homeFocus.clone(),
  }
  const groundPlane = new T.Plane(vec(0, 1, 0), 0),
    ray = new T.Raycaster()

  const viewport = () => sceneViewport(innerWidth, innerHeight)
  function pointInView(x, y) {
    const bounds = viewport()
    return x >= bounds.x && x <= bounds.x + bounds.w && y >= bounds.y && y <= bounds.y + bounds.h
  }
  function update() {
    const { w, h } = viewport()
    camera.aspect = w / h
    state.focus.clampLength(0, MAX_FOCUS_DISTANCE)
    state.pitch = T.MathUtils.clamp(state.pitch, MIN_PITCH, MAX_PITCH)
    // Keep the top ray at least 3° below horizontal, including the wide
    // refinery lens. The focus-plane scale stays fixed as the lens narrows.
    const maxFov = 2 * (T.MathUtils.radToDeg(state.pitch) - 3)
    camera.fov = Math.min(maxFov, Math.max(state.fov, 11 / state.zoom))
    // Extend depth only when the top of the frame would clip the ocean.
    const slope = Math.tan(T.MathUtils.degToRad(camera.fov / 2))
    const height = state.focus.y + (624 * Math.sin(state.pitch)) / (state.zoom * slope)
    const seaDepth = (height + 5) / (Math.sin(state.pitch) - slope * Math.cos(state.pitch))
    camera.far = Math.max(12000, seaDepth)
    placeCamera(camera, state.focus, state.angle, state.pitch, state.zoom)
    onChange()
  }
  function groundAt(x, y) {
    if (!pointInView(x, y)) return null
    const { w, h } = viewport()
    ray.setFromCamera(new T.Vector2((2 * x - innerWidth) / w, (innerHeight - 2 * y) / h), camera)
    return ray.ray.intersectPlane(groundPlane, new T.Vector3())
  }
  function reset() {
    state.maxZoom = undefined
    state.fov = homeFov
    state.angle = HOME_ANGLE
    state.pitch = homePitch
    state.zoom = 1
    state.focus.copy(homeFocus)
    update()
  }
  function orbit(dx, dy) {
    state.angle -= dx * ORBIT_PER_PIXEL
    state.pitch += dy * PITCH_PER_PIXEL
    update()
  }
  // Keep the ground point under the cursor fixed while dragging.
  function pan(from, to) {
    const a = groundAt(from.x, from.y),
      b = groundAt(to.x, to.y)
    if (a && b) {
      state.focus.add(a.sub(b))
      update()
    }
  }
  // Zoom towards the cursor: the ground point under it stays in place.
  function zoomAt(x, y, deltaY) {
    const a = groundAt(x, y)
    // Long-lens building views start close to the ordinary base zoom limit.
    state.zoom = zoomStep(state.zoom, deltaY, state.maxZoom ?? (state.fov < 6 ? 7 : MAX_ZOOM))
    update()
    const b = groundAt(x, y)
    if (a && b) {
      state.focus.add(a.sub(b))
      update()
    }
  }
  function turn(step) {
    state.model = true
    state.angle += (step * PI) / 4
    update()
  }
  function setOrbitOffset(offset) {
    state.angle = HOME_ANGLE + offset
    update()
  }
  const snapshot = () => ({ ...state, focus: state.focus.clone() })
  function restore(saved) {
    Object.assign(state, { ...saved, focus: state.focus.copy(saved.focus) })
    update()
  }
  // The fixed reference framing used by regression captures.
  function frameReference(offset) {
    Object.assign(state, {
      model: false,
      maxZoom: undefined,
      fov: homeFov,
      angle: HOME_ANGLE + offset,
      pitch: homePitch,
      zoom: 1,
    })
    state.focus.copy(homeFocus)
    update()
  }
  return {
    state,
    viewport,
    pointInView,
    update,
    groundAt,
    reset,
    orbit,
    pan,
    zoomAt,
    turn,
    setOrbitOffset,
    snapshot,
    restore,
    frameReference,
  }
}
