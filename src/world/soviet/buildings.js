import { shipyard } from './shipyard.js'
import { silo } from './silo.js'
import { derrick } from './derrick.js'
import { laboratory } from './lab.js'
import { base, ground, PI } from '../../engine/kit.js'
import { assembly } from './parts.js'
import { constructionYard } from './yard.js'
import { refinery } from './refinery.js'
import { barracks } from './barracks.js'
import { radar } from './radar.js'
import { factory } from './factory.js'

assembly(60, '装配厂 · 苏军建造厂', 701, 586, PI / 2, constructionYard)
assembly(61, '营房 · 苏军兵营', 340, 387, 0, barracks)
assembly(62, '车库 · 战车工厂', 1062, 438, PI / 2, factory)
assembly(63, '精炼厂 · 熔炼车间', 667, 239, 0.11, refinery)
assembly(65, '雷达站 · 双碟天线', 1552, 473, PI / 4 - 0.66, radar)
assembly(67, '作战实验室', 1230, 315, 0, laboratory)
assembly(73, '苏军发射井', 1300, 590, 0, silo)
assembly(75, '苏军船厂', 1990, 313, -0.15, shipyard)
const oil = assembly(74, '科技钻油井', 491, 313, 0, derrick)

// Share geometry and paint with the base well. Separate poses keep the
// three remote pads independent for picking, navigation and shading.
for (const [id, corner, u, v] of [
  [80, '西北', -210, 381],
  [81, '西南', 207, 1014],
  [82, '东南', 1260, 1015],
]) {
  const well = oil.clone()
  well.name = oil.name + ' · ' + corner
  well.position.copy(ground(u, v)).setY(-1.65)
  well.userData.fieldWell = id
  well.traverse(mesh => {
    if (mesh.isMesh) mesh.userData.pose = id
  })
  base.add(well)
}
