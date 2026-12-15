// Orbit camera state: angle, pitch, zoom and ground focus, plus the letterboxed
// viewport the 16:9 scene occupies inside the window.
import * as T from 'three'

import { H, PI, W, vec } from '../engine/kit.js'
import { homeFocus, homePitch, placeCamera } from './camera.js'
export const HOME_ANGLE = PI / 4
const MAX_PITCH = 1.48
const MIN_DRAG_PITCH = 0.24
const MIN_ZOOM = 0.85
const MAX_ZOOM = 4
const MAX_FOCUS_DISTANCE = 1550
const ORBIT_PER_PIXEL = 0.006
const PITCH_PER_PIXEL = 0.005
const ZOOM_PER_WHEEL_UNIT = 0.0015

/**
 * Lowest pitch at which the top corners of the view still fall on the
 * finite island mesh, for a camera focused `focusDistance` from the origin.
 */
export function minimumPitch(fov, focusDistance, zoom) {
  const half = (fov * PI) / 360
  const limit = 5100 - focusDistance
  return half + Math.asin(Math.min(0.97, (624 * Math.cos(half) * Math.hypot(1, W / H)) / (zoom * limit)))
}

/** Largest 16:9 rectangle centred in a window of the given size. */
export function letterbox(scale, width, height) {
  const w = scale * W,
    h = scale * H
  return { x: (width - w) / 2, y: (height - h) / 2, w, h }
}

export const zoomStep = (zoom, deltaY) =>
  T.MathUtils.clamp(zoom * Math.exp(-deltaY * ZOOM_PER_WHEEL_UNIT), MIN_ZOOM, MAX_ZOOM)

export function createCameraRig(camera, onChange) {
  const homeFov = camera.fov
  const state = {
    model: true,
    fov: homeFov,
    angle: HOME_ANGLE,
    pitch: homePitch,
    zoom: 1,
    focus: homeFocus.clone(),
    scale: 1,
  }
  const groundPlane = new T.Plane(vec(0, 1, 0), 0),
    ray = new T.Raycaster()

  const viewport = () => letterbox(state.scale, innerWidth, innerHeight)
  function pointInView(x, y) {
    const bounds = viewport()
    return x >= bounds.x && x <= bounds.x + bounds.w && y >= bounds.y && y <= bounds.y + bounds.h
  }
  function update() {
    state.scale = Math.min(innerWidth / W, innerHeight / H)
    state.focus.clampLength(0, MAX_FOCUS_DISTANCE)
    // Keep the far side of the island inside the frustum on long-lens views.
    camera.fov = Math.max(state.fov, 11 / state.zoom)
    const lowest = minimumPitch(camera.fov, state.focus.length(), state.zoom)
    state.pitch = T.MathUtils.clamp(state.pitch, lowest, MAX_PITCH)
    placeCamera(camera, state.focus, state.angle, state.pitch, state.zoom)
    onChange()
  }
  function groundAt(x, y) {
    if (!pointInView(x, y)) return null
    const s = state.scale
    ray.setFromCamera(new T.Vector2((2 * x - innerWidth) / (W * s), (innerHeight - 2 * y) / (H * s)), camera)
    return ray.ray.intersectPlane(groundPlane, new T.Vector3())
  }
  function reset() {
    state.fov = homeFov
    state.angle = HOME_ANGLE
    state.pitch = homePitch
    state.zoom = 1
    state.focus.copy(homeFocus)
    update()
  }
  function orbit(dx, dy) {
    state.angle -= dx * ORBIT_PER_PIXEL
    state.pitch = T.MathUtils.clamp(state.pitch + dy * PITCH_PER_PIXEL, MIN_DRAG_PITCH, MAX_PITCH)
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
    state.zoom = zoomStep(state.zoom, deltaY)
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
    Object.assign(state, { model: false, fov: homeFov, angle: HOME_ANGLE + offset, pitch: homePitch, zoom: 1 })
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
