import { soviet } from '../../faction.js'
// Orthogonal stations on each asset describe the distances between ribs,
// decks, and upright supports. Changing a dimension moves every piece of
// the assembly through that station. The same section is used from both
// sides of a wall, in both shadow passes and throughout the orbit.
import layout from '../../data/section-layout.json'
import bayOffsets from '../../data/bay-offsets.json'
import * as T from 'three'
import { base, vec } from '../../engine/kit.js'
export const stationData = new Float32Array(19 * 100 * 4)
export const stations = new T.DataTexture(stationData, 19, 100, T.RGBAFormat, T.FloatType)
stations.needsUpdate = true
{
  const bounds = new Map()
  base.updateMatrixWorld(true)
  base.traverse(mesh => {
    const id = mesh.userData.pose
    if (!mesh.isMesh || !id || id < 40 || id > 87) return
    if (!bounds.has(id)) bounds.set(id, new T.Box3())
    const box = bounds.get(id),
      geometry = mesh.geometry
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    box.union(geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld))
  })
  for (const [id, box] of bounds) {
    const first = 19 * id * 4
    box.min.y = 0
    const size = box.getSize(vec()).multiplyScalar(1 / 16)
    if (Math.min(size.x, size.y, size.z) < 0.1) continue
    stationData.set([...box.min.toArray(), 1, ...size.toArray(), 0], first)
    if (!soviet && layout[id]) {
      if (layout[id].length !== 51) throw Error('Incorrect station count')
      for (let j = 0; j < 17; j++) stationData.set(layout[id].slice(j * 3, j * 3 + 3), first + 8 + j * 4)
    }
  }
}

// Five or nine stations per axis describe the shared structural grid inside
// each assembly. Offsets are 3-D lengths in its frame, in X/Y/Z order.
export const bayCount = Object.values(bayOffsets)[0]?.length === 2187 ? 9 : 5
export const bayWidth = bayCount ** 3
export const bayData = new Float32Array(bayWidth * 100 * 4)
for (const [id, grid] of Object.entries(soviet ? {} : bayOffsets)) {
  if (!stationData[76 * id + 3] || grid.length !== 3 * bayWidth) throw Error('Incorrect bay grid')
  for (let j = 0; j < bayWidth; j++) {
    const point = grid.slice(3 * j, 3 * j + 3)
    if (point.some(x => !Number.isFinite(x) || Math.abs(x) > 4)) throw Error('Invalid support offset')
    if (Math.floor(j / bayCount) % bayCount === 0 && point[1] !== 0) throw Error('Base must stay level')
    bayData.set([...point, 1], (bayWidth * id + j) * 4)
  }
}
export const bayMap = new T.DataTexture(bayData, bayWidth, 100, T.RGBAFormat, T.FloatType)
bayMap.needsUpdate = true
