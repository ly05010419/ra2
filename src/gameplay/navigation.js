// Shared grid search with line-of-sight smoothing for land and sea routes.
import * as T from 'three'

import { R, vec } from '../engine/kit.js'
/** Signed distance (world units) from the mean shoreline; negative is in the sea. */
export function shoreClearance(x, z, atSea = false) {
  // Mean shoreline. Navigation leaves a margin for the surf displacement.
  const e = (x - z) * R,
    s = (x + z) * R
  const north = Math.max((s - 1.04 * e + 1255) * 0.693, (s - 0.29 * e + 954) * 0.96)
  const bluff = (0.155 * (s + 780) + 568 - e) * 0.988
  const bay = Math.max(
    Math.min((s - 0.32 * e + 529) * 0.952, (s - 1.3 * e + 1416) * 0.61),
    (s - 1.07 * e + 1146) * 0.683,
  )
  // The rocky point is a union in ocean-field.glsl. Ground traffic also
  // avoids the tip, leaving a strip that neither kind of unit can enter.
  const cove = Math.min(bay, (s - 0.48 * e + 727) * 0.902)
  const point = (s - 1.96 * e + 1646) * 0.455
  const headland = Math.min(north, Math.max(bluff, atSea ? Math.max(cove, point) : Math.min(cove, point)))
  const spit = Math.max(
    Math.min((1842 - 1.05 * e - s) * 0.69, (2733 - 1.98 * e - s) * 0.45, (1075 - 0.13 * e - s) * 0.992),
    (1947 - 1.34 * e - s) * 0.598,
  )
  return Math.min(headland, spit + (atSea ? 32 : 0), 1180 - e, 1750 - Math.abs(s), 1700 + e)
}

/**
 * obstacles: Map of world-space Box3 footprints; walls: [a, b] segments.
 * `parking` lists units ({ position, radius }) to keep clear of.
 */
export function createNavigator(obstacles, walls) {
  function passable(x, z, radius, parking = []) {
    if (shoreClearance(x, z) < radius + 17) return false
    for (const bounds of obstacles.values()) {
      const dx = Math.max(bounds.min.x - x, 0, x - bounds.max.x)
      const dz = Math.max(bounds.min.z - z, 0, z - bounds.max.z)
      if (dx * dx + dz * dz < (radius + 4) ** 2) return false
    }
    for (const [a, b] of walls) {
      const dx = b.x - a.x,
        dz = b.z - a.z
      const t = T.MathUtils.clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1)
      if (Math.hypot(x - a.x - t * dx, z - a.z - t * dz) < radius + 12) return false
    }
    return unoccupied(x, z, radius, parking)
  }
  return paths(passable, 23, 161, 3300)
}

function unoccupied(x, z, radius, parking) {
  return !parking.some(({ position, radius: other }) => Math.hypot(x - position.x, z - position.z) < radius + other + 7)
}

export function createSeaNavigator(dock) {
  // Leave a connected channel around the far corners of the island.
  const extent = 2800,
    step = 32
  const side = 2 * Math.ceil(extent / step) + 1
  const local = vec()
  const toDock = dock.matrixWorld.clone().invert()
  // Include the corner pillars and deck rim. The crane extends above the water.
  const halfDeck = 332 * dock.scale.x
  function passable(x, z, radius, parking = []) {
    if (Math.hypot(x, z) + radius > extent || shoreClearance(x, z, true) > -radius - 30) return false
    local.set(x, 0, z).applyMatrix4(toDock).multiply(dock.scale)
    const dx = Math.max(0, Math.abs(local.x) - halfDeck)
    const dz = Math.max(0, Math.abs(local.z) - halfDeck)
    return Math.hypot(dx, dz) >= radius + 6 && unoccupied(x, z, radius, parking)
  }
  return paths(passable, step, side, side * side)
}

function paths(passable, step, side, limit) {
  function clearLine(a, b, radius, parking) {
    const count = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / 10)
    for (let i = 1; i <= count; i++) {
      const t = i / count
      if (!passable(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, radius, parking)) return false
    }
    return true
  }
  function findRoute(start, goal, radius, parking) {
    if (clearLine(start, goal, radius, parking)) return [goal]
    const half = (side - 1) / 2
    const cell = p => Math.round(p.x / step) + half + (Math.round(p.z / step) + half) * side
    const point = key => vec(((key % side) - half) * step, 0, (Math.floor(key / side) - half) * step)
    const source = cell(start),
      target = cell(goal)
    const available = new Int8Array(side * side)
    const usable = (key, p) => {
      if (!available[key]) available[key] = passable(p.x, p.z, radius, parking) ? 1 : -1
      return available[key] === 1
    }
    const estimate = p => Math.hypot(p.x - goal.x, p.z - goal.z)
    const open = new Map([[source, estimate(start)]])
    const distance = new Map([[source, 0]]),
      previous = new Map()
    const neighbors = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]
    let visited = 0
    while (open.size && visited++ < limit) {
      let key,
        best = Infinity
      for (const [candidate, score] of open) {
        if (score < best) {
          key = candidate
          best = score
        }
      }
      open.delete(key)
      const p = key === source ? start : point(key)
      if ((key === target || estimate(p) < step * 1.55) && clearLine(p, goal, radius, parking)) {
        const chain = [goal]
        for (let k = key; k !== source; k = previous.get(k)) chain.push(point(k))
        chain.reverse()
        const route = []
        for (let i = 0, from = start; i < chain.length;) {
          let next = i + 1
          while (next < chain.length && clearLine(from, chain[next], radius, parking)) next++
          from = chain[next - 1]
          route.push(from)
          i = next
        }
        return route
      }
      for (const [dx, dz] of neighbors) {
        const column = (key % side) + dx,
          row = Math.floor(key / side) + dz
        if (column < 0 || column >= side || row < 0 || row >= side) continue
        const next = column + row * side,
          q = point(next)
        if (!usable(next, q) || !clearLine(p, q, radius, parking)) continue
        const cost = distance.get(key) + p.distanceTo(q)
        if (cost >= (distance.get(next) ?? Infinity)) continue
        distance.set(next, cost)
        previous.set(next, key)
        open.set(next, cost + estimate(q))
      }
    }
    return []
  }
  return { passable, clearLine, findRoute }
}
