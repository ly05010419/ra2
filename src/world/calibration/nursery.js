// Coordinates, heights and canopy spans for individual coastal shrubs.
// Each row applies to the complete plant, including its inner crown.
import nurseryPlan from '../../data/nursery-plan.json'
import * as T from 'three'
import { base } from '../../engine/kit.js'
const nurseryRows = new Float32Array(2048 * 8)
export const nurseryMap = new T.DataTexture(nurseryRows, 2, 2048, T.RGBAFormat, T.FloatType)
nurseryMap.needsUpdate = true
{
  const list = new Map()
  for (const mesh of base.children) {
    if (!mesh.userData.bush) continue
    const p = mesh.position
    const key = Math.round(p.x * 10) + '_' + Math.round(p.z * 10)
    const id = list.get(key) || list.size + 1
    if (id >= 2048) throw Error('Insufficient nursery capacity')
    list.set(key, id)
    mesh.userData.bush = id
    const row = 8 * id
    const growth = nurseryPlan[id] || [0, 0, 0, 0, 0, 0]
    nurseryRows.set([p.x, p.z, ...growth], row)
  }
}
