import { Box3 } from 'three'
import { vec } from '../engine/kit.js'
import { soviet } from '../faction.js'

// Several Allied buildings use distinct render poses for their individual sections.
// Each tower and each power station remains independently selectable.
const definitions = soviet
  ? [
      ['建造厂', 60],
      ['兵营', 61],
      ['核弹发射井', 73],
      ['船厂', 75],
      ...[74, 80, 81, 82].map(id => ['科技钻油井', id]),
      ['战车工厂', 62],
      ['矿石精炼厂', 63],
      ['雷达站', 65],
      ['能量球装置', 66],
      ['作战实验室', 67],
      ['磁能反应炉', 48],
      ['核电站', 50],
      ...[68, 69, 70, 71, 72].map(id => ['磁能塔', id]),
    ]
  : [
      ['建造厂', 40, 41, 42, 43],
      ['战车工厂', 44, 45, 46, 47],
      ['发电厂', 48],
      ['发电厂', 50],
      ['矿石精炼厂', 65, 66, 67, 78],
      ['兵营', 79],
      ['船厂', 72],
      ...[83, 84, 85, 86, 87].map(id => ['防御塔', id]),
    ]

export function createBuildingSelection() {
  const marker = document.querySelector('#building-marker')
  const navigation = document.querySelector('#factions')
  const performancePanel = document.querySelector('#performance')
  const byPose = new Map()
  const buildings = definitions.map(([name, ...ids]) => {
    const building = { name, bounds: new Box3(), parts: [], levels: new Map() }
    for (const id of ids) byPose.set(id, building)
    return building
  })
  const point = vec()
  let selected

  function register(mesh, box) {
    const building = byPose.get(mesh.userData.pose)
    if (!building) return
    building.parts.push(mesh)
    building.bounds.union(box)
    // Keep narrow spires separate from broad foundations when projecting the roofline.
    const level = Math.floor(box.max.y / 16)
    if (!building.levels.has(level)) building.levels.set(level, box.clone())
    else building.levels.get(level).union(box)
  }

  function pick(picker) {
    let nearest = Infinity
    selected = null
    for (const building of buildings) {
      if (!building.parts.length || !picker.ray.intersectsBox(building.bounds)) continue
      const hit = picker.intersectObjects(building.parts, false)[0]
      if (hit && hit.distance < nearest) {
        nearest = hit.distance
        selected = building
      }
    }
    if (selected) marker.textContent = selected.name
  }

  function update(screen, view) {
    if (!selected) return
    const center = screen(selected.bounds.getCenter(point))
    let top = Infinity
    for (const { min, max } of selected.levels.values()) {
      for (const x of [min.x, max.x]) {
        for (const z of [min.z, max.z]) {
          const p = screen(point.set(x, max.y, z))
          if (p.z >= -1 && p.z <= 1) top = Math.min(top, p.y)
        }
      }
    }
    marker.hidden =
      !Number.isFinite(top) ||
      center.y < view.y ||
      top > view.y + view.h ||
      center.x < view.x ||
      center.x > view.x + view.w
    if (marker.hidden) return
    // Reserve room for the raised end of the bar as well as the nameplate.
    const margin = 55
    let x = Math.max(view.x + margin, Math.min(view.x + view.w - margin, center.x))
    let y = Math.max(view.y + margin, top + 8)
    const panel = performancePanel.getBoundingClientRect()
    if (!performancePanel.hidden && x + margin > panel.left && y - margin < panel.bottom) {
      if (panel.left > view.x + 2 * margin) x = panel.left - margin
      else y = panel.bottom + margin
    }
    const nav = navigation.getBoundingClientRect()
    if (x + margin > nav.left && x - margin < nav.right) y = Math.max(y, nav.bottom + margin)
    marker.style.left = Math.round(x) + 'px'
    marker.style.top = Math.round(y) + 'px'
  }

  function clear() {
    selected = null
    marker.hidden = true
  }
  return {
    register,
    pick,
    update,
    clear,
    get active() {
      return !!selected
    },
  }
}
