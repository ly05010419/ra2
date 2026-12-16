// One entry per named paint on an assembly. Parts with the same paint
// share the parameters regardless of position, visibility or camera.
// Small, discrete changes in the condition of a fabricated part. The
// grade of a component is shared by all faces. Vegetation is grouped by
// root, never by individual leaves. New pieces start with a neutral grade.
import paintBook from '../../data/paint-book.json'
import stockGrades from '../../data/stock-grades.json'
import temperGrades from '../../data/temper-grades.json'
import lobeBook from '../../data/lobe-book.json'
import shelterBook from '../../data/shelter-book.json'
import milling from '../../data/milling.json'
import * as T from 'three'
export const stockList = ['ungraded'],
  stockMap = new Map(),
  lots = new Map()
export function stockNumber(o) {
  const pose = o.userData.pose || 0
  let name
  if (o.userData.bush) name = 'shrub/' + o.userData.bush
  else if (pose >= 100) name = 'crown/' + pose
  else if (pose >= 40 && pose <= 87) {
    const lot = [pose, o.material.color.getHexString()].join('/')
    const i = lots.get(lot) || 0
    lots.set(lot, i + 1)
    name = lot + '/' + i
  } else return 0
  if (stockMap.has(name)) return stockMap.get(name)
  const idx = stockList.length
  stockList.push(name)
  stockMap.set(name, idx)
  return idx
}
const paintNames = ['default'],
  paintNumbers = new Map()
const finishStride = 32
const paintRows = new Float32Array(1024 * finishStride)
export function identifyPaint(obj, finish) {
  const pose = obj.userData.pose || 0
  const id = pose >= 100 || (pose >= 32 && pose <= 37) ? 0 : pose
  const key = [id, finish, obj.material.color.getHexString()].join(':')
  if (paintNumbers.has(key)) return paintNumbers.get(key)
  const i = paintNames.length
  if (i >= 1024) throw Error('Too many surface finishes')
  paintNames.push(key)
  paintNumbers.set(key, i)
  if (paintBook[key]) paintRows.set(paintBook[key], finishStride * i)
  return i
}
export const samples = new T.DataTexture(paintRows, finishStride / 4, 1024, T.RGBAFormat, T.FloatType)
samples.needsUpdate = true

// Condition of the finished stock, shared by every face of one physical
// component. Four discrete grades control oxidation, direct sun response,
// grazing sheen, and the bluish reflection of the sky on the rolled sheet.
export function makeTemperMap() {
  const rows = Math.ceil(stockList.length / 128)
  const data = new Float32Array(128 * rows * 4)
  for (let i = 1; i < stockList.length; i++) {
    const grades = temperGrades[stockList[i]]
    if (!grades) continue
    if (grades.length !== 4 || !grades.every(v => Number.isInteger(v) && Math.abs(v) <= 4))
      throw Error('Invalid temper grade')
    data.set(
      grades.map(x => x * 0.25),
      4 * i,
    )
  }
  const map = new T.DataTexture(data, 128, rows, T.RGBAFormat, T.FloatType)
  map.needsUpdate = true
  return map
}

// Thirteen directions per source, 15 degrees for a vertical section
// and 30 degrees around the sheet. The azimuth wraps without a seam.
export function makeLobeMap() {
  const data = new Float32Array(13 * 1024 * 4)
  for (const [key, slot] of paintNumbers) {
    const values = lobeBook[key]
    if (!values) continue
    if (
      values.length !== 52 ||
      values[3] !== values[51] ||
      !values.every(v => Number.isInteger(v) && Math.abs(v) <= 24)
    )
      throw Error('Invalid angular reflectance')
    data.set(
      values.map(v => v / 255),
      slot * 52,
    )
  }
  const map = new T.DataTexture(data, 13, 1024, T.RGBAFormat, T.FloatType)
  map.needsUpdate = true
  return map
}
export function makeShelterMap() {
  const data = new Float32Array(9 * 1024 * 4)
  for (const [key, slot] of paintNumbers) {
    const values = shelterBook[key]
    if (!values) continue
    if (values.length !== 36 || !values.every((v, i) => Number.isInteger(v) && Math.abs(v) <= (i < 24 ? 10 : 21)))
      throw Error('Invalid side light response')
    data.set(
      values.map(v => v / 255),
      slot * 36,
    )
  }
  const map = new T.DataTexture(data, 9, 1024, T.RGBAFormat, T.FloatType)
  map.needsUpdate = true
  return map
}
export function makeMilledMap() {
  const rows = Math.ceil(stockList.length / 128)
  const data = new Float32Array(128 * rows * 16)
  for (let i = 1; i < stockList.length; i++) {
    const row = milling[stockList[i]]
    if (!row) continue
    if (row.length !== 16 || !row.every(v => Number.isInteger(v) && Math.abs(v) <= 12))
      throw Error('Invalid machining curve')
    data.set(
      row.map(v => v / 255),
      i * 16,
    )
  }
  const map = new T.DataTexture(data, 512, rows, T.RGBAFormat, T.FloatType)
  map.needsUpdate = true
  return map
}
export { stockGrades }
