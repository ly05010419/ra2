import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { createNavigator, shoreClearance } from '../../src/gameplay/navigation.js'
import { ground } from '../../src/engine/kit.js'

const point = (x, z) => new T.Vector3(x, 0, z)
const footprint = (x0, z0, x1, z1) => new T.Box3(new T.Vector3(x0, 0, z0), new T.Vector3(x1, 40, z1))

describe('shoreClearance', () => {
  it('is positive inland on the base', () => {
    expect(shoreClearance(0, 0)).toBeGreaterThan(200)
  })
  it('is negative far out at sea', () => {
    expect(shoreClearance(4000, 4000)).toBeLessThan(0)
  })
})

describe('createNavigator', () => {
  const open = createNavigator(new Map(), [])

  it('accepts open ground and rejects the sea', () => {
    expect(open.passable(0, 0, 35)).toBe(true)
    expect(open.passable(4000, 4000, 35)).toBe(false)
  })

  it('keeps clear of parked units', () => {
    const parking = [{ position: point(0, 0), radius: 35 }]
    expect(open.passable(50, 0, 35, parking)).toBe(false)
    expect(open.passable(200, 0, 35, parking)).toBe(true)
  })

  it('drives straight when the line is clear', () => {
    const goal = point(200, 0)
    expect(open.findRoute(point(0, 0), goal, 35)).toEqual([goal])
  })

  it('routes around an obstacle with clear legs', () => {
    const blocked = createNavigator(new Map([[1, footprint(80, -120, 120, 120)]]), [])
    const start = point(0, 0),
      goal = point(250, 0)
    expect(blocked.clearLine(start, goal, 35)).toBe(false)
    const route = blocked.findRoute(start, goal, 35)
    expect(route.length).toBeGreaterThan(1)
    expect(route.at(-1)).toBe(goal)
    let from = start
    for (const waypoint of route) {
      expect(blocked.clearLine(from, waypoint, 35)).toBe(true)
      from = waypoint
    }
  })

  it('treats walls as barriers', () => {
    const wall = [[ground(1024, 400), ground(1024, 800)]]
    const walled = createNavigator(new Map(), wall)
    const [a, b] = wall[0]
    const middle = a.clone().lerp(b, 0.5)
    expect(walled.passable(middle.x, middle.z, 10)).toBe(false)
  })

  it('gives up with an empty route when the goal is unreachable', () => {
    const boxedIn = createNavigator(new Map([[1, footprint(-2000, -2000, 2000, -60)], [2, footprint(-2000, 60, 2000, 2000)], [3, footprint(-2000, -60, -60, 60)], [4, footprint(60, -60, 2000, 60)]]), [])
    expect(boxedIn.findRoute(point(0, 0), point(600, 600), 10)).toEqual([])
  })
})
