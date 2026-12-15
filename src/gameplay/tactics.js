import * as T from 'three'
import { PI, base, ground, vec } from '../engine/kit.js'
import { strides, unitMotion } from '../render/uniforms.js'
import { inputTrace } from '../debug/input-trace.js'
import { createNavigator } from './navigation.js'
export function createTactics(camera, groundAt, viewport, invalidate) {
  const overlay = document.querySelector('#tactics')
  const marquee = document.querySelector('#selection-box')
  const confirmation = document.querySelector('#move-marker')
  const selected = new Set()
  const scratch = vec()
  const box = new T.Box3()
  const units = []
  const obstacles = new Map()
  const decks = base.children.filter(g => g.userData.deckHeight)
  const aimBounds = new T.Box3()
  const toUnit = new T.Matrix4(),
    localMesh = new T.Matrix4()
  const aimPoint = vec()
  function selectionCorners(group) {
    aimBounds.makeEmpty()
    toUnit.copy(group.matrixWorld).invert()
    group.traverse(mesh => {
      if (!mesh.isMesh) return
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
      localMesh.multiplyMatrices(toUnit, mesh.matrixWorld)
      box.copy(mesh.geometry.boundingBox).applyMatrix4(localMesh)
      aimBounds.union(box)
    })
    if (aimBounds.isEmpty()) return []
    const corners = []
    for (const x of [aimBounds.min.x, aimBounds.max.x]) {
      for (const y of [aimBounds.min.y, aimBounds.max.y]) {
        for (const z of [aimBounds.min.z, aimBounds.max.z]) corners.push(vec(x, y, z).multiply(group.scale))
      }
    }
    return corners
  }
  const walls = [
    [ground(-90, 671), ground(745, 1088.5)],
    [ground(745, 1088.5), ground(1796, 563)],
  ]
  base.updateMatrixWorld(true)
  for (const group of base.children) {
    const tank = /^车辆 ([1-7])$/.exec(group.name)
    const crew = /^Crew ([1-6])$/.exec(group.name)
    if (tank || crew) {
      const index = tank ? Number(tank[1]) - 1 : Number(crew[1]) + 6
      const origin = group.position.clone()
      const marker = document.createElement('div')
      marker.className = 'unit-marker'
      marker.hidden = true
      overlay.append(marker)
      const unit = {
        index,
        origin,
        position: origin.clone(),
        heading: group.rotation.y,
        corners: selectionCorners(group),
        yaw: group.rotation.y,
        crew: !!crew,
        radius: group.userData.radius ?? (crew ? 10 : tank[1] >= 6 ? 51 : 35),
        tank: group.userData.tank ?? index < 3,
        height: crew ? 49 : 57,
        speed: crew ? 64 : 112,
        route: [],
        distance: 0,
        walking: 0,
        marker,
      }
      units.push(unit)
      if (crew) strides.value[index - 7].set(origin.x, origin.z, Math.cos(unit.yaw), Math.sin(unit.yaw))
      continue
    }
    group.traverse(mesh => {
      const id = mesh.userData.pose
      if (!mesh.isMesh || id < 41 || id > 87 || !id) return
      const geometry = mesh.geometry
      if (!geometry.boundingBox) geometry.computeBoundingBox()
      box.copy(geometry.boundingBox).applyMatrix4(mesh.matrixWorld)
      if (box.max.y < 12) return
      const key = mesh.userData.footprint ?? id
      if (!obstacles.has(key)) obstacles.set(key, box.clone())
      else obstacles.get(key).union(box)
    })
  }

  const { passable, findRoute } = createNavigator(obstacles, walls)
  function screen(p) {
    const bounds = viewport()
    scratch.copy(p).project(camera)
    return {
      x: bounds.x + ((scratch.x + 1) * bounds.w) / 2,
      y: bounds.y + ((1 - scratch.y) * bounds.h) / 2,
      z: scratch.z,
    }
  }
  function dragBox(a, b) {
    return {
      left: Math.min(a.x, b.x),
      top: Math.min(a.y, b.y),
      width: Math.abs(a.x - b.x),
      height: Math.abs(a.y - b.y),
    }
  }
  function showBox(a, b) {
    const rect = dragBox(a, b)
    for (const [key, value] of Object.entries(rect)) marquee.style[key] = value + 'px'
    marquee.hidden = false
  }
  function projectedBounds(unit) {
    if (!unit.corners.length) return null
    let left = Infinity,
      top = Infinity,
      right = -Infinity,
      bottom = -Infinity
    const sin = Math.sin(unit.yaw),
      cos = Math.cos(unit.yaw)
    for (const corner of unit.corners) {
      aimPoint.set(cos * corner.x + sin * corner.z, corner.y, cos * corner.z - sin * corner.x).add(unit.position)
      const p = screen(aimPoint)
      if (p.z < -1 || p.z > 1) continue
      left = Math.min(left, p.x)
      right = Math.max(right, p.x)
      top = Math.min(top, p.y)
      bottom = Math.max(bottom, p.y)
    }
    if (left === Infinity) return null
    const padding = unit.crew ? 5 : 6
    return { left: left - padding, right: right + padding, top: top - padding, bottom: bottom + padding }
  }
  function select(a, b, add, boxSelect) {
    marquee.hidden = true
    if (!add) selected.clear()
    const rect = dragBox(a, b)
    let hit,
      best = Infinity
    const candidates = []
    for (const unit of units) {
      const bounds = projectedBounds(unit)
      if (!bounds) continue
      candidates.push({ unit: unit.index, ...bounds })
      if (boxSelect) {
        if (
          bounds.left <= rect.left + rect.width &&
          bounds.right >= rect.left &&
          bounds.top <= rect.top + rect.height &&
          bounds.bottom >= rect.top
        )
          selected.add(unit)
        continue
      }
      if (b.x < bounds.left || b.x > bounds.right || b.y < bounds.top || b.y > bounds.bottom) continue
      const x = (2 * b.x - bounds.left - bounds.right) / (bounds.right - bounds.left)
      const y = (2 * b.y - bounds.top - bounds.bottom) / (bounds.bottom - bounds.top)
      const score = x * x + y * y
      if (score < best) {
        hit = unit
        best = score
      }
    }
    if (hit) {
      if (add && selected.has(hit)) selected.delete(hit)
      else selected.add(hit)
    }
    inputTrace.add('result', {
      start: a,
      end: b,
      rect,
      box: boxSelect,
      add,
      candidates,
      selected: [...selected].map(unit => unit.index),
    })
    updateMarkers(performance.now())
  }
  function parkingOutside(group) {
    return units
      .filter(unit => !group.includes(unit))
      .map(unit => ({ position: unit.route.at(-1) || unit.position, radius: unit.radius }))
  }
  function routeTo(unit, goal, bearing, idle, reserved = []) {
    const parking = [...idle, ...reserved]
    for (let i = 0; i < 75; i++) {
      const angle = i * 2.399963 + bearing,
        r = i ? 33 * Math.sqrt(i) : 0
      const point = goal.clone().add(vec(Math.sin(angle) * r, 0, Math.cos(angle) * r))
      if (!passable(point.x, point.z, unit.radius, parking)) continue
      const route = findRoute(unit.position, point, unit.radius, idle)
      if (route.length) return route
    }
    return []
  }
  let destination,
    expires = 0
  function confirmMove(goal) {
    destination = goal
    expires = performance.now() + 760
    invalidate()
  }
  function order(x, y) {
    orderTo(groundAt(x, y))
  }
  function orderTo(goal) {
    if (!goal || !passable(goal.x, goal.z, 2)) return
    if (!selected.size) {
      const tanks = units
        .filter(unit => unit.tank)
        .sort((a, b) => a.position.distanceToSquared(goal) - b.position.distanceToSquared(goal))
      for (const tank of tanks) {
        const direction = goal.clone().sub(tank.position)
        const route = routeTo(tank, goal, Math.atan2(direction.x, direction.z), parkingOutside([tank]))
        if (!route.length) continue
        tank.route = route
        confirmMove(goal)
        return
      }
      return
    }
    const formation = [...selected].sort((a, b) => b.radius - a.radius)
    const idle = parkingOutside(formation)
    const reserved = []
    const center = formation.reduce((sum, unit) => sum.add(unit.position), vec()).divideScalar(formation.length)
    const approach = goal.clone().sub(center)
    const bearing = Math.atan2(approach.x, approach.z)
    for (const unit of formation) {
      const route = routeTo(unit, goal, bearing, idle, reserved)
      if (!route.length) continue
      unit.route = route
      reserved.push({ position: route.at(-1), radius: unit.radius })
    }
    if (reserved.length) confirmMove(goal)
  }
  const axis = vec(0, 1, 0),
    offset = new T.Matrix4()
  function advance(dt) {
    let changed = false
    for (const unit of units) {
      const target = unit.route[0]
      if (!target && !unit.walking) continue
      changed = true
      if (target) {
        const dx = target.x - unit.position.x,
          dz = target.z - unit.position.z
        const angle = Math.atan2(dx, dz) - (unit.crew ? 0 : PI / 2)
        const gap = Math.atan2(Math.sin(angle - unit.yaw), Math.cos(angle - unit.yaw))
        unit.yaw += T.MathUtils.clamp(gap, -dt * 5, dt * 5)
        if (unit.crew || Math.abs(gap) < 1.02) {
          const length = Math.hypot(dx, dz),
            step = Math.min(length, dt * unit.speed)
          if (length > 0) {
            unit.position.x += (dx * step) / length
            unit.position.z += (dz * step) / length
            unit.distance += step
          }
          if (step === length) unit.route.shift()
        }
      }
      if (unit.crew) unit.walking = T.MathUtils.clamp(unit.walking + (target ? 1 : -1) * dt * 6, 0, 1)
      const matrix = unitMotion.value[unit.index]
      matrix.makeRotationAxis(axis, unit.yaw - unit.heading)
      offset.makeTranslation(-unit.origin.x, 0, -unit.origin.z)
      matrix.multiply(offset)
      if (unit.crew && decks.length) {
        unit.position.y = 0.452
        for (const deck of decks) unit.position.y = Math.max(unit.position.y, deck.userData.deckHeight(unit.position))
        matrix.elements[13] = unit.position.y - unit.origin.y
      }
      matrix.elements[12] += unit.position.x
      matrix.elements[14] += unit.position.z
      if (unit.crew) matrix.elements[3] = Math.sin(unit.distance * 0.156) * unit.walking * 5
    }
    return changed
  }
  function updateMarkers(now) {
    const bounds = viewport()
    overlay.style.clipPath = `inset(${bounds.y}px ${bounds.x}px)`
    for (const unit of units) {
      unit.marker.hidden = !selected.has(unit)
      if (unit.marker.hidden) continue
      const point = screen(unit.position)
      unit.marker.hidden = point.z < -1 || point.z > 1
      const size = Math.max(
        14,
        Math.abs(
          screen(
            unit.position
              .clone()
              .addScaledVector(vec(camera.matrixWorld.elements[0], 0, camera.matrixWorld.elements[2]), unit.radius),
          ).x - point.x,
        ) * 2.1,
      )
      unit.marker.style.left = point.x + 'px'
      unit.marker.style.top = point.y + 'px'
      unit.marker.style.width = size + 'px'
      unit.marker.style.height = size * 0.52 + 'px'
    }
    confirmation.hidden = !destination || now >= expires
    if (!confirmation.hidden) {
      const point = screen(destination)
      confirmation.style.left = point.x + 'px'
      confirmation.style.top = point.y + 'px'
      confirmation.style.opacity = Math.min(1, (expires - now) / 360)
    }
  }
  return {
    showBox,
    select,
    order,
    advance,
    updateMarkers,
    orderTo,
    cancel() {
      marquee.hidden = true
    },
    clear() {
      selected.clear()
      updateMarkers(performance.now())
    },
  }
}
