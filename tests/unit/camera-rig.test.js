import * as T from 'three'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { H, W } from '../../src/engine/kit.js'
import { HOME_ANGLE, createCameraRig, letterbox, minimumPitch, zoomStep } from '../../src/view/camera-rig.js'
import { homeFocus, homePitch, makeCamera } from '../../src/view/camera.js'

describe('pure camera helpers', () => {
  it('raises the lowest pitch as the camera zooms out or moves to the edge', () => {
    expect(minimumPitch(24, 0, 0.85)).toBeGreaterThan(minimumPitch(24, 0, 4))
    expect(minimumPitch(24, 1500, 1)).toBeGreaterThan(minimumPitch(24, 0, 1))
  })
  it('centres a 16:9 letterbox', () => {
    expect(letterbox(0.5, 2000, 1000)).toEqual({ x: (2000 - W / 2) / 2, y: (1000 - H / 2) / 2, w: W / 2, h: H / 2 })
  })
  it('clamps zoom between 0.85 and 4', () => {
    expect(zoomStep(1, -100000)).toBe(4)
    expect(zoomStep(1, 100000)).toBe(0.85)
    expect(zoomStep(1, -100)).toBeGreaterThan(1)
  })
})

describe('createCameraRig', () => {
  let rig, onChange
  beforeEach(() => {
    vi.stubGlobal('innerWidth', W / 2)
    vi.stubGlobal('innerHeight', H / 2)
    onChange = vi.fn()
    rig = createCameraRig(makeCamera(), onChange)
    rig.update()
  })

  it('starts at the home view and reports changes', () => {
    expect(rig.state.angle).toBe(HOME_ANGLE)
    expect(rig.state.pitch).toBe(homePitch)
    expect(onChange).toHaveBeenCalled()
  })

  it('maps the view centre to the focus on the ground', () => {
    const hit = rig.groundAt(W / 4, H / 4)
    expect(hit.distanceTo(homeFocus)).toBeLessThan(1e-6)
    expect(rig.groundAt(-10, -10)).toBeNull()
  })

  it('orbits and clamps the pitch', () => {
    rig.orbit(100, 0)
    expect(rig.state.angle).toBeCloseTo(HOME_ANGLE - 0.6)
    rig.orbit(0, 100000)
    expect(rig.state.pitch).toBe(1.48)
  })

  it('zooms towards the cursor point', () => {
    const before = rig.groundAt(W / 8, H / 8)
    rig.zoomAt(W / 8, H / 8, -300)
    expect(rig.state.zoom).toBeGreaterThan(1)
    expect(rig.groundAt(W / 8, H / 8).distanceTo(before)).toBeLessThan(1e-3)
  })

  it('keeps the yard lens through zooming and restores the default lens on reset', () => {
    const camera=makeCamera()
    const home = camera.fov
    const lens=createCameraRig(camera,onChange)
    lens.state.zoom=3.63
    lens.state.fov=6
    lens.update()
    const saved=lens.snapshot()
    lens.zoomAt(W/4,H/4,3000)
    expect(camera.position.distanceTo(lens.state.focus)).toBeLessThan(camera.far)
    lens.restore(saved)
    expect(camera.fov).toBe(6)
    lens.reset()
    expect(camera.fov).toBe(home)
  })

  it('pans so the dragged ground point follows the cursor', () => {
    const from = { x: W / 4, y: H / 4 },
      to = { x: W / 4 + 40, y: H / 4 }
    const grabbed = rig.groundAt(from.x, from.y)
    rig.pan(from, to)
    expect(rig.groundAt(to.x, to.y).distanceTo(grabbed)).toBeLessThan(1e-3)
  })

  it('turns in 45° steps and resets home', () => {
    rig.state.model = false
    rig.turn(2)
    expect(rig.state.model).toBe(true)
    expect(rig.state.angle).toBeCloseTo(HOME_ANGLE + Math.PI / 2)
    rig.reset()
    expect(rig.state.angle).toBe(HOME_ANGLE)
    expect(rig.state.focus.distanceTo(homeFocus)).toBeLessThan(1e-9)
  })

  it('restores a snapshot after the reference framing', () => {
    rig.orbit(50, 20)
    rig.zoomAt(W / 4, H / 4, -200)
    const saved = rig.snapshot()
    rig.frameReference(Math.PI)
    expect(rig.state.angle).toBeCloseTo(HOME_ANGLE + Math.PI)
    expect(rig.state.model).toBe(false)
    rig.restore(saved)
    expect(rig.state.angle).toBe(saved.angle)
    expect(rig.state.zoom).toBe(saved.zoom)
    expect(rig.state.focus.distanceTo(saved.focus)).toBeLessThan(1e-9)
  })

  it('offsets the orbit for the benchmark', () => {
    rig.setOrbitOffset(1)
    expect(rig.state.angle).toBe(HOME_ANGLE + 1)
  })

  it('keeps the focus within the island', () => {
    rig.state.focus.set(10000, 0, 0)
    rig.update()
    expect(rig.state.focus.length()).toBeCloseTo(1550)
    expect(rig.state.focus).toBeInstanceOf(T.Vector3)
  })
})
