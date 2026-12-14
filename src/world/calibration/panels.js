// The Blender batches combine many independent stampings into one draw.
// Recover their connectivity in model space. Joining split normals is for
// labelling alone: vertices, normals, triangles and draw order stay intact.
import cureBook from '../../data/cure-book.json'
import panelBook from '../../data/panel-book.json'
import * as T from 'three'
import { vec } from '../../engine/kit.js'
import { pours } from '../layout.js'
import { stockList } from './finishes.js'
const panelNames = ['unmarked']
export function markSheets(list) {
  const mesh = list[0],
    geo = mesh.geometry,
    pos = geo.attributes.position
  const labels = new Float32Array(pos.count)
  geo.setAttribute('sheet', new T.BufferAttribute(labels, 1))
  // Negative labels mark special surfaces independently of assembly IDs.
  // A rooftop flag can share the roof's fit without losing its cloth motion.
  if (geo.userData.broadLeaf) labels.fill(-1)
  if (geo.userData.flagSpan) labels.fill(-2 - geo.userData.flagSpan)
  const id = mesh.userData.pose
  if (list.length !== 1 || !mesh.userData.castStock || !(id >= 40 && id <= 87) || !geo.index) return
  const vertices = pos.array,
    indices = geo.index.array
  const parents = new Int32Array(pos.count).fill(-1)
  function root(k) {
    while (parents[k] !== k) {
      parents[k] = parents[parents[k]]
      k = parents[k]
    }
    return k
  }
  function join(a, b) {
    const u = root(a),
      v = root(b)
    if (u !== v) parents[Math.max(u, v)] = Math.min(u, v)
  }
  // Split vertices from the same machining seam have identical positions,
  // even where the angle-weighted normals or UV islands differ.
  const seams = new Map()
  for (const k of indices) {
    if (parents[k] !== -1) continue
    parents[k] = k
    const p = 3 * k
    const key =
      Math.round(vertices[p] * 1000) +
      ',' +
      Math.round(vertices[p + 1] * 1000) +
      ',' +
      Math.round(vertices[p + 2] * 1000)
    const other = seams.get(key)
    if (other === undefined) seams.set(key, k)
    else join(other, k)
  }
  for (let i = 0; i < indices.length; i += 3) {
    join(indices[i], indices[i + 1])
    join(indices[i], indices[i + 2])
  }
  const pieces = new Map(),
    a = vec(),
    b = vec(),
    c = vec()
  for (let i = 0; i < indices.length; i += 3) {
    const k = root(indices[i])
    let item = pieces.get(k)
    if (!item) {
      item = { area: 0, count: 0, mark: 0 }
      pieces.set(k, item)
    }
    a.fromBufferAttribute(pos, indices[i])
    b.fromBufferAttribute(pos, indices[i + 1]).sub(a)
    c.fromBufferAttribute(pos, indices[i + 2]).sub(a)
    item.area += b.cross(c).length() * 0.5
    item.count++
  }
  if (pieces.size < 2) return
  for (const [k, item] of pieces) {
    if (item.area < 36 || item.count < 8) continue
    if (panelNames.length >= 4096) throw Error('Too many panel groups')
    item.mark = panelNames.length
    panelNames.push(stockList[mesh.userData.stock] + '@' + k)
  }
  for (const i of indices) labels[i] = pieces.get(root(i)).mark
}
export function makePanelMap() {
  const data = new Float32Array(8192 * 16)
  for (let i = 1; i < panelNames.length; i++) {
    const values = panelBook[panelNames[i]]
    if (!values) continue
    if (values.length !== 16 || !values.every(x => Number.isInteger(x) && Math.abs(x) <= 23))
      throw Error('Invalid sheet response')
    data.set(
      values.map(x => x / 255),
      i * 16,
    )
  }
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
