// Every batch carries a per-vertex `sheet` label. Ordinary stampings stay
// unmarked; only the special surfaces below receive negative labels.
import cureBook from '../../data/cure-book.json'
import * as T from 'three'
import { pours } from '../layout.js'
export function markSheets(list) {
  const mesh = list[0],
    geo = mesh.geometry,
    pos = geo.attributes.position
  const labels = new Float32Array(pos.count)
  geo.setAttribute('sheet', new T.BufferAttribute(labels, 1))
  // Negative labels mark special surfaces independently of assembly IDs.
  // A rooftop flag can share the roof's fit without losing its cloth motion.
  if (geo.userData.rolledEdge) labels.fill(-1.5)
  if (geo.userData.broadLeaf) labels.fill(-1)
  if (geo.userData.flagSpan) labels.fill(-2 - geo.userData.flagSpan)
}
export function makePanelMap() {
  const data = new Float32Array(8192 * 16)
  // Each index refers to a true pour, including its sides and corners.
  for (let i = 0; i < pours.length; i++) {
    const tile = pours[i]
    const row = cureBook[tile.key + '/' + tile.slab]
    if (!row) continue
    if (row.length !== 16 || !row.every(x => Number.isInteger(x) && Math.abs(x) <= 32))
      throw Error('Invalid curing mix')
    data.set(
      row.map(x => x / 255),
      16 * (4096 + i),
    )
  }
  const map = new T.DataTexture(data, 512, 64, T.RGBAFormat, T.FloatType)
  map.needsUpdate = true
  return map
}
