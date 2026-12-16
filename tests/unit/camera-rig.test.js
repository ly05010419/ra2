import * as T from 'three'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { H, W } from '../../src/engine/kit.js'
import { HOME_ANGLE, createCameraRig, sceneViewport, zoomStep } from '../../src/view/camera-rig.js'
import { homeFocus, homePitch, makeCamera } from '../../src/view/camera.js'

describe('pure camera helpers', () => {
  it('centres the scene on narrow screens and fills ultrawide screens', () => {
    expect(sceneViewport(1600, 1000)).toEqual({x:0,y:50,w:1600,h:900})
    expect(sceneViewport(3440, 1440)).toEqual({x:0,y:0,w:3440,h:1440})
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

  it.each([3360,3440,3520])('preserves framing and picks both edges at %i by 1440', width => {
    vi.stubGlobal('innerHeight', 1440)
    vi.stubGlobal('innerWidth', 2560)
    rig.update()
    const before = rig.groundAt(0,720)
    vi.stubGlobal('innerWidth', width)
    rig.update()
    expect(rig.groundAt((width-2560)/2,720).distanceTo(before)).toBeLessThan(1e-6)
    expect(rig.groundAt(0,720).distanceTo(rig.groundAt(width,720))).toBeCloseTo(1248*width/1440)
  })

  it.each([2560, 3360, 3440])('reaches 15° and 85° at width %i even at the edge', width => {
    vi.stubGlobal('innerWidth', width)
    vi.stubGlobal('innerHeight', 1440)
    const camera = makeCamera()
    rig = createCameraRig(camera, onChange)
    rig.state.focus.set(-1550, 0, 0)
    rig.state.zoom = 0.85
    rig.orbit(100, 0)
    expect(rig.state.angle).toBeCloseTo(HOME_ANGLE - 0.6)
    rig.orbit(0, 100000)
    expect(T.MathUtils.radToDeg(rig.state.pitch)).toBeCloseTo(85)
    rig.orbit(0, -100000)
    expect(T.MathUtils.radToDeg(rig.state.pitch)).toBeCloseTo(15)
    for (const x of [0, width]) {
      const corner = rig.groundAt(x, 0)
      expect(corner.length()).toBeLessThan(26000)
      expect(corner.project(camera).z).toBeLessThan(1)
    }
  })

  it('keeps the ocean in frame with the wide refinery lens at minimum pitch', () => {
    const camera = makeCamera()
    rig = createCameraRig(camera, onChange)
    rig.state.fov = 28.7
    rig.state.zoom = 0.85
    rig.state.focus.y = 110
    rig.orbit(0, -1000)
    const corner = rig.groundAt(0, 0)
    expect(corner.length()).toBeLessThan(26000)
    expect(corner.project(camera).z).toBeLessThan(1)
    rig.orbit(0, 1000)
    expect(camera.fov).toBe(28.7)
  })

  it('zooms towards the cursor point', () => {
    const before = rig.groundAt(W / 8, H / 8)
    rig.zoomAt(W / 8, H / 8, -300)
    expect(rig.state.zoom).toBeGreaterThan(1)
    expect(rig.groundAt(W / 8, H / 8).distanceTo(before)).toBeLessThan(1e-3)
  })

  it('allows closer inspection of long-lens models until reset', () => {
    rig.state.fov = 3.3
    rig.state.zoom = 3.97
    rig.zoomAt(W / 4, H / 4, -900)
    expect(rig.state.zoom).toBe(7)
    rig.reset()
    rig.zoomAt(W / 4, H / 4, -2000)
    expect(rig.state.zoom).toBe(4)
  })

  it('allows wheel zoom at vehicle scale without jumping back to the building limit', () => {
    rig.restore({...rig.snapshot(),fov:3.2,zoom:10.7,maxZoom:18})
    rig.zoomAt(W/4,H/4,-100)
    expect(rig.state.zoom).toBeGreaterThan(10.7)
    rig.reset()
    rig.zoomAt(W/4,H/4,-2000)
    expect(rig.state.zoom).toBe(4)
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
