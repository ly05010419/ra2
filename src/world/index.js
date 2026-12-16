// The selected faction is in place. Register it before adding scenery.
import './calibration/registration.js'
import './vegetation/courtyard-trees.js'
import './ground/pavement.js'
import './ground/service-road.js'
import './ground/road-margins.js'
import './crew.js'
import './vegetation/woodland.js'
import './ground/embankment.js'
import './vegetation/dunes.js'
import './vegetation/understory.js'
import './ground/tide.js'
import './calibration/finishes.js'
import './calibration/panels.js'
import './calibration/profiles.js'
import './calibration/sections.js'
import './calibration/nursery.js'
import './vegetation/headland.js'

import { base } from '../engine/kit.js'
import { cellSize } from './buildings/footprints.js'
import { batch } from './batch.js'
import { growCanopies } from './vegetation/canopy.js'
growCanopies()
// Clear only vegetation rooted in a pad or overhanging its edge. Do this
// after growth to preserve the seed order in the rest of the woodland.
const wells = base.children.filter(g => g.userData.fieldWell)
if (wells.length) {
  for (const plant of [...base.children]) {
    const tree = plant.userData.crown || plant.userData.headlandTree
    if (!tree && !plant.userData.bush && !plant.geometry?.userData.liveIndices) continue
    const radius = cellSize + (tree ? 30 : plant.userData.bush ? 14 : 6)
    const { x, z } = plant.position
    if (wells.some(({ position }) => Math.abs(position.x - x) < radius && Math.abs(position.z - z) < radius))
      base.remove(plant)
  }
}
export const world = batch()
