// Batch repeated components while retaining the original transforms.
import { soviet } from '../faction.js'
import * as T from 'three'
import { base, cube, scene } from '../engine/kit.js'
import { identifyPaint, stockGrades, stockList, stockNumber } from './calibration/finishes.js'
import { markSheets } from './calibration/panels.js'
export function batch() {
  base.updateMatrixWorld(true)
  const buckets = new Map()
  base.traverse(m => {
    if (!m.isMesh) return
    m.userData.stock = stockNumber(m)
    // All passes share the same ShaderMaterial. Color, finish family,
    // dimensions and paint response are stored per instance. The mesh
    // attribute layout alone determines whether two parts can be batched.
    const k = m.geometry.uuid
    if (!buckets.has(k)) buckets.set(k, [])
    buckets.get(k).push(m)
  })
  const world = new T.Group()
  for (const list of buckets.values()) {
    markSheets(list)
    const m = new T.InstancedMesh(list[0].geometry, list[0].material, list.length)
    const mobile = []
    const grades = new T.InstancedBufferAttribute(new Float32Array(list.length * 2), 2)
    m.geometry.setAttribute('stock', grades)
    list.forEach((obj, i) => {
      const idx = obj.userData.stock
      grades.setXY(
        i,
        idx,
        obj.userData.pour !== undefined
          ? 32 + obj.userData.pour
          : T.MathUtils.clamp(stockGrades[stockList[idx]] || 0, -5, 5),
      )
      m.setMatrixAt(i, obj.matrixWorld)
      const tint = obj.material.color.clone().convertLinearToSRGB()
      if (obj.userData.aggregate) tint.multiplyScalar(obj.userData.aggregate)
      // Instance colors are floating point. Pack the finish family above the
      // normal 0..1 red range to keep mixed batches on a single draw call.
      const asset = obj.userData.asset || ''
      const family = /^车辆 [123]$/.test(asset)
        ? 2
        : /^车辆 [45]$/.test(asset)
          ? 3
          : /^车辆/.test(asset)
            ? 4
            : /^能源站/.test(asset)
              ? 5
              : /^(精炼区|营房庭院|车库地基)/.test(asset)
                ? 6
                : /^(车库|装配厂|精炼厂|营房)/.test(asset)
                  ? 1
                  : 0
      tint.r += family * 2 + (obj.userData.bush || 0) * 16
      const pose = obj.userData.pose || 0
      tint.g += pose * 2
      if ((pose >= 32 && pose <= 37) || (pose >= 52 && pose <= 58) || (soviet && (pose === 78 || pose === 79)))
        mobile.push(i)
      tint.b += identifyPaint(obj, family) * 2
      m.setColorAt(i, tint)
    })
    m.userData.mobile = mobile
    m.userData.terrain = list.every(part => part.userData.pose === 97)
    m.userData.paving = list.some(
      part => part.userData.pour !== undefined || (part.userData.pose >= 90 && part.userData.pose <= 95),
    )
    m.userData.vegetation =
      list.every(part => part.userData.pose >= 100) || (!m.userData.terrain && !!m.geometry.userData.liveIndices)
    m.userData.structures = list.every(part => {
      const id = part.userData.pose
      return (id >= 41 && id <= 50) || (id >= 52 && id <= 58) || (id >= 60 && id <= 75) || (id >= 78 && id <= 87)
    })
    const pose = list[0].userData.pose
    if (m.userData.structures && list.every(part => part.userData.pose === pose)) m.userData.structurePose = pose
    m.frustumCulled = false
    m.receiveShadow = true
    m.castShadow = list[0].geometry !== cube || list[0].scale.x < 2500
    world.add(m)
  }
  scene.remove(base)
  scene.add(world)
  return world
}
