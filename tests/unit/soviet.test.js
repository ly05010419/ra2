import { afterEach, expect, it, vi } from 'vitest'
import { cellSize } from '../../src/world/buildings/footprints.js'
import { Box3, Group, Vector3 } from 'three'
import { base, box, ground, PI } from '../../src/engine/kit.js'
import { pours } from '../../src/world/layout.js'
import { createSeaNavigator, shoreClearance } from '../../src/gameplay/navigation.js'
import { createTactics } from '../../src/gameplay/tactics.js'
import { unitMotion } from '../../src/render/uniforms.js'
import { homeFocus, homePitch, makeCamera, placeCamera } from '../../src/view/camera.js'
import '../../src/world/soviet/index.js'
import '../../src/world/crew.js'

vi.mock('../../src/faction.js', () => ({ soviet: true }))
afterEach(() => vi.unstubAllGlobals())

it.each([
  ['苏军发射井', 3],
  ['科技钻油井', 2],
  ['科技钻油井 · 西北', 2],
  ['科技钻油井 · 西南', 2],
  ['科技钻油井 · 东南', 2],
])('keeps the built foundation of %s at %i cells per side', (name, cells) => {
  base.updateMatrixWorld(true)
  const building = base.getObjectByName(name)
  const bounds = new Box3().setFromObject(building, true)
  const size = bounds.getSize(new Vector3())
  expect(size.x / cellSize).toBeCloseTo(cells, 4)
  expect(size.z / cellSize).toBeCloseTo(cells, 4)
  expect(building.scale.y).toBe(building.scale.x)
  for (const other of base.children) {
    if (other === building || !other.name || !other.isGroup) continue
    // Supply trucks use separate obstacles on opposite sides of the yard.
    const parts = other.name === '装配厂 · 物资场' ? other.children : [other]
    for (const part of parts) {
      expect(bounds.intersectsBox(new Box3().setFromObject(part, true)), other.name).toBe(false)
    }
  }
})

it('places all four corners of the shipyard and the three remote oil pads on the correct terrain', () => {
  const dock = base.getObjectByName('苏军船厂')
  const wells = base.children.filter(g => g.userData.fieldWell)
  expect(wells).toHaveLength(3)
  const craneHeight = new Box3().setFromObject(dock, true).max.y
  expect(craneHeight / cellSize).toBeCloseTo(3.54, 1)
  expect(dock.scale.x).toBe(dock.scale.y)
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const foot = dock.localToWorld(new Vector3(x * 274, 0, z * 274))
    expect(shoreClearance(foot.x, foot.z)).toBeLessThan(-51 * dock.scale.x)
    for (const well of wells) {
      const edge = well.position.clone().add(new Vector3(x * cellSize, 0, z * cellSize))
      expect(shoreClearance(edge.x, edge.z)).toBeGreaterThan(0)
    }
  }
})

it.each(['苏军快艇', '苏军巡洋舰'])('keeps the entire hull of %s off the beach and outside the dock berth', name => {
  const vessel = base.getObjectByName(name)
  const dock = base.getObjectByName('苏军船厂')
  base.updateMatrixWorld(true)
  let coast = -Infinity, clearance = Infinity
  const p = new Vector3()
  vessel.traverse(mesh => {
    if (!mesh.isMesh) return
    const points = mesh.geometry.attributes.position
    for (let i=0; i<points.count; i++) {
      p.fromBufferAttribute(points, i).applyMatrix4(mesh.matrixWorld)
      coast = Math.max(coast, shoreClearance(p.x, p.z))
      dock.worldToLocal(p).multiply(dock.scale)
      clearance = Math.min(clearance, Math.max(Math.abs(p.x), Math.abs(p.z)))
    }
  })
  expect(coast).toBeLessThan(-60)
  expect(clearance).toBeGreaterThan(cellSize * 2)
  expect(clearance).toBeLessThan(cellSize * 4)
})

it.each([
  ['苏军快艇', 1610, 70],
  ['苏军巡洋舰', 2195, 525],
])('sails %s around the pier and keeps picking and the waterline in sync', (name, u, v) => {
  const markers = []
  const element = () => ({ style: {}, append: marker => markers.push(marker) })
  vi.stubGlobal('document', { querySelector: element, createElement: element })
  const camera = makeCamera()
  placeCamera(camera, homeFocus, PI / 4, homePitch, 1)
  const tactics = createTactics(camera, null, () => ({ x: 0, y: 0, w: 2048, h: 1152 }), () => {})
  const boat = base.getObjectByName(name)
  const dock = base.getObjectByName('苏军船厂')
  const { radius, frame } = boat.userData.vessel
  const motion = unitMotion.value[boat.userData.motionIndex].identity()
  const position = () => boat.position.clone().applyMatrix4(motion)
  const sea = createSeaNavigator(dock)
  const pick = point => {
    const p = point.clone().setY(12).project(camera)
    const cursor = { x: 1024 * (1 + p.x), y: 576 * (1 - p.y) }
    tactics.select(cursor, cursor, false, false)
    expect(markers.filter(m => !m.hidden).map(m => m.className)).toEqual(['unit-marker vessel'])
  }
  pick(boat.position)
  tactics.orderTo(ground(1024, 576))
  tactics.orderTo(dock.position)
  expect(tactics.advance(1 / 60)).toBe(false)
  const goal = ground(u, v)
  expect(sea.clearLine(boat.position, goal, radius, [])).toBe(false)
  tactics.orderTo(goal)
  let steps = 0
  while (steps++ < 1200 && tactics.advance(1 / 60)) {
    const p = position()
    expect(sea.passable(p.x, p.z, radius)).toBe(true)
    expect(p.applyMatrix4(frame).length()).toBeLessThan(1e-6)
  }
  expect(position().distanceTo(goal)).toBeLessThan(1e-6)
  tactics.clear()
  pick(goal)
  motion.identity()
  frame.copy(boat.matrixWorld).invert()
})

it('leaves a navigable sea channel to the far side of the island', () => {
  base.updateMatrixWorld(true)
  const sea = createSeaNavigator(base.getObjectByName('苏军船厂'))
  const ship = base.getObjectByName('苏军巡洋舰')
  const { radius } = ship.userData.vessel
  const goal = new Vector3(-1450, 0, 1450)
  const route = sea.findRoute(ship.position, goal, radius, [])
  expect(route.at(-1)).toEqual(goal)
  let from = ship.position
  for (const point of route) {
    expect(sea.clearLine(from, point, radius, [])).toBe(true)
    from = point
  }
})

it('paves the whole gap from the factory to the vehicle park without overlapping pours', () => {
  for (const [u, v] of [[1000, 60], [1150, 60], [1150, 270], [1150, 530]]) {
    expect(pours.filter(({ a, b, c, d }) => u >= a && u < b && v >= c && v < d)).toHaveLength(1)
  }
})

it('keeps the airship and its selection bar above the yard after a move order', () => {
  const markers = []
  const element = () => ({ style: {}, append: marker => markers.push(marker) })
  vi.stubGlobal('document', { querySelector: element, createElement: element })
  const camera = makeCamera()
  placeCamera(camera, homeFocus, PI / 4, homePitch, 1)
  const ship = new Group()
  box(ship, 0xffcc66, 0, 0, 0, 260, 70, 70)
  ship.position.copy(ground(128, 558)).setY(321)
  ship.updateMatrixWorld()
  const tactics = createTactics(camera, null, () => ({ x: 0, y: 0, w: 2048, h: 1152 }), () => {}, [ship])
  const p = ship.position.clone().project(camera)
  const cursor = { x: 1024 * (1 + p.x), y: 576 * (1 - p.y) }
  tactics.select(cursor, cursor, false, false)
  const marker = markers.at(-1)
  expect(marker.hidden).toBe(false)
  const goal = base.getObjectByName('装配厂 · 苏军建造厂').position.clone()
  tactics.orderTo(goal)
  for (let i = 0; i < 600; i++) tactics.advance(1 / 60)
  tactics.updateMarkers(performance.now())
  expect(ship.position.distanceTo(goal.setY(321))).toBeLessThan(0.01)
  expect(parseFloat(marker.style.top)).toBeLessThan(576 * (1 - goal.project(camera).y))
  expect(parseFloat(marker.style.left)).toBeGreaterThan(cursor.x + 100)
  tactics.clear()
  expect(marker.hidden).toBe(true)
})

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
