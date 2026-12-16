import { reactor } from './energy/reactor.js'
import { nuclear } from './energy/nuclear.js'
import { orb } from './energy/orb.js'
import { PI } from '../../engine/kit.js'
import { tower } from './energy/tesla.js'
import { assembly } from './parts.js'

assembly(48, '能源站 · 磁能反应炉', 365, 757, 0, reactor)
assembly(50, '能源站 · 三塔核电站', 752, 916, PI / 4 + 0.21, nuclear)
assembly(66, '能源站 · 能量球', 170, 645, 0, orb)
for (const [i, [x, y]] of [
  [70, 582],
  [1320, 448],
  [1440, 390],
  [1498, 642],
  [558, 842],
].entries())
  assembly(68 + i, i === 3 ? '能源站 · 东侧磁能塔' : '能源站 · 磁能塔', x, y, 0, tower)
