import { afterEach, expect, it, vi } from 'vitest'
import { base, ground, PI } from '../../src/engine/kit.js'
import { createTactics } from '../../src/gameplay/tactics.js'
import { unitMotion } from '../../src/render/uniforms.js'
import { homeFocus, homePitch, makeCamera, placeCamera } from '../../src/view/camera.js'
import '../../src/world/soviet/index.js'
import '../../src/world/crew.js'

vi.mock('../../src/faction.js', () => ({ soviet: true }))
afterEach(() => vi.unstubAllGlobals())

it('assigns each Soviet vehicle a distinct slot shared by lighting, selection and shadows', () => {
  const vehicles = base.children.filter(g => g.name.startsWith('车辆 '))
  expect(vehicles).toHaveLength(7)
  expect(vehicles.filter(g => g.userData.tank)).toHaveLength(5)
  vehicles.forEach((g, i) => {
    expect(g.name).toBe('车辆 ' + (i + 1))
    const ids = new Set()
    g.traverse(o => {
      if (o.isMesh) ids.add(o.userData.pose)
    })
    expect([...ids]).toEqual([52 + i])
  })
})

it.each([1, 2, 3, 4, 5, 6, 7])('can pick and drive Soviet vehicle %i from its original bay', id => {
  const markers = []
  const element = () => ({ style: {}, append: m => markers.push(m) })
  vi.stubGlobal('document', { querySelector: element, createElement: element })
  const camera = makeCamera()
  placeCamera(camera, homeFocus, PI / 4, homePitch, 1)
  const tactics = createTactics(
    camera,
    null,
    () => ({ x: 0, y: 0, w: 2048, h: 1152 }),
    () => {},
  )
  const vehicle = base.getObjectByName('车辆 ' + id)
  const p = vehicle.position.clone().setY(23).project(camera)
  const cursor = { x: 1024 * (1 + p.x), y: 576 * (1 - p.y) }
  tactics.select(cursor, cursor, false, false)
  expect(markers[id - 1].hidden).toBe(false)
  expect(markers.filter(m => !m.hidden)).toHaveLength(1)
  const motion = unitMotion.value[id - 1].identity()
  tactics.orderTo(id <= 5 ? ground(1090, 800) : ground(950, 260))
  for (let i = 0; i < 80; i++) tactics.advance(1 / 60)
  const position = vehicle.position.clone().applyMatrix4(motion)
  expect(position.distanceTo(vehicle.position)).toBeGreaterThan(30)
})

it.each([2, 3])('lets crew member %i walk off the loading apron and back up', id => {
  const markers = []
  const element = () => ({ style: {}, append: m => markers.push(m) })
  vi.stubGlobal('document', { querySelector: element, createElement: element })
  const camera = makeCamera()
  const yard = base.getObjectByName('装配厂 · 苏军建造厂')
  camera.fov = 6
  placeCamera(camera, yard.position.clone().setY(77), PI/4, 0.443, 3.63)
  const tactics = createTactics(camera, null, () => ({ x: 0, y: 0, w: 2048, h: 1152 }), () => {})
  const worker = base.getObjectByName('Crew ' + id)
  const start = worker.position.clone()
  expect(start.y).toBeGreaterThan(5)
  const p = start.clone().setY(start.y + 16).project(camera)
  const cursor = { x: 1024 * (1 + p.x), y: 576 * (1 - p.y) }
  tactics.select(cursor, cursor, false, false)
  expect(markers[id + 6].hidden).toBe(false)
  const motion = unitMotion.value[id + 6].identity()
  const walk = goal => {
    tactics.orderTo(goal)
    for (let i = 0; i < 160; i++) tactics.advance(1 / 60)
    return start.clone().applyMatrix4(motion)
  }
  const exit = start.clone().setY(0)
  exit.x += 88
  const road = walk(exit)
  expect(road.x).toBeCloseTo(exit.x)
  expect(road.y).toBeCloseTo(0.452)
  expect(walk(start.clone().setY(0)).distanceTo(start)).toBeLessThan(0.01)
})
