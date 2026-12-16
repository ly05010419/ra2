import { heavyTank } from './heavy.js'
import { miner, lightTank } from './vehicles.js'
import { PI } from '../../engine/kit.js'
import { assembly } from './parts.js'
import { tankScale } from '../vehicles/scale.js'

const heavy = tankScale(98.6, true)
const standard = tankScale(93)
const poses = [
  [915, 837, -0.04, heavy, heavyTank],
  [1145, 720, 0.06, heavy, heavyTank],
  [1020, 856, -0.04, standard, lightTank],
  [1100, 773, -0.04, standard, lightTank],
  [1266, 694, -0.04, standard, lightTank],
  [778, 176, PI / 2, 0.87, miner],
  [842, 207, PI / 2, 0.87, miner],
]
poses.forEach(([u, v, yaw, scale, build], i) => {
  const g = assembly(52 + i, '车辆 ' + (i + 1), u, v, yaw, build)
  g.scale.setScalar(scale)
  g.position.y = 0.48 - 0.4 * scale
  g.userData.motionIndex = i
  g.userData.tank = build !== miner
  g.userData.radius = Math.ceil((i < 2 ? 47 : 40) * scale)
})
