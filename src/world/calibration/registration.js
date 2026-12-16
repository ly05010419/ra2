import { soviet } from '../../faction.js'
// Fixed IDs for registration against the concept. ID and height are only
// emitted by the diagnostic pass; render material and reference stay separate.
import { R, S, base, ground, vec } from '../../engine/kit.js'
import { terrain } from '../layout.js'
import { foundationScale } from '../buildings/footprints.js'

// Allied halls, roofs and loading aprons are separate root groups. Scale each
// set about its surveyed foundation centre to keep pipes and seams together.
const fits = new Map()
function foundation(ids, code, width, depth, x, z) {
  const fit = { pivot: vec(x, 0, z), scale: foundationScale(code, width, depth) }
  for (const id of ids) fits.set(id, fit)
}
foundation([40, 41, 42, 43], 'GACNST', 323, 330, -247, 231)
foundation([44, 45, 46, 47], 'GAWEAP', 373, 230, -115, -212)
foundation([48], 'GAPOWR', 137, 146, -122, 605)
foundation([50], 'GAPOWR', 136, 145, 331, 651)
foundation([65, 66, 67, 78], 'GAREFN', 308, 224, -707, -212)
foundation([79], 'GAPILE', 234, 153, -741, 198)

export function fitPoint(id, point) {
  const fit = fits.get(id)
  if (fit) point.sub(fit.pivot).multiplyScalar(fit.scale).add(fit.pivot)
  return point
}
function registerAssemblies() {
  const assets = {
    '装配厂 · 地台': 40,
    装配厂: 41,
    '装配厂 · 通风塔': 42,
    起重机: 43,
    车库: 44,
    '车库 · 风道 -61': 45,
    '车库 · 风道 61': 46,
    '车库 · 回风塔': 47,
    '能源站 A': 48,
    '能源站 B': 50,
    '精炼厂 · 排气塔': 65,
    '精炼厂 · 排气塔.001': 66,
    '精炼厂 · 装卸台': 67,
    '精炼厂 · 顶冠': 65,
    '精炼厂 · 顶冠.001': 66,
  }
  const centers = {
    709: 41,
    713: 41,
    579: 43,
    1167: 44,
    686: 78,
    717: 67,
    333: 79,
    504: 48,
    503: 48,
    793: 50,
    790: 50,
    70: 83,
    975: 84,
    1440: 85,
    1498: 86,
    510: 87,
  }
  for (const o of base.children) {
    const u = Math.round(1024 + (o.position.x - o.position.z) * R),
      v = Math.round(576 + (o.position.x + o.position.z) * R * S)
    let id = assets[o.userData.asset] || 0
    if (o.isGroup) {
      const vehicle = o.children.find(x => x.userData.asset?.startsWith('车辆 '))
      if (vehicle) id = 51 + Number(vehicle.userData.asset.split(' ')[1])
      else if (u === 975 && v < 500) id = 47
      else if (centers[u] && o !== terrain) id = centers[u]
    }
    if (!id) continue
    o.traverse(q => {
      if (q.isMesh) q.userData.pose = id
    })
    adjustAssembly(o, id)
    if (o.userData.crown) continue
    if (id >= 83 && id <= 87) {
      // These circular pads are modelled with a radius of 49.
      o.scale.multiplyScalar(foundationScale('NASAM', 98 * o.scale.x, 98 * o.scale.z))
    } else if (fits.has(id)) {
      fitPoint(id, o.position)
      o.scale.multiplyScalar(fits.get(id).scale)
    }
  }
}
function adjustAssembly(o, id) {
  // Transform around the model's own ground anchor so corrections remain
  // valid under a complete orbit, including the occluded side.
  const pose = assemblyPoses[id]
  if (!pose) return
  const [x, y, dx, dy, height, scale, yaw] = pose
  const pivot = ground(x, y)
  const foot = o.position.y
  o.position
    .sub(pivot)
    .multiply(vec(scale, height, scale))
    .applyAxisAngle(vec(0, 1, 0), yaw)
    .add(ground(x + dx, y + dy))
  if (id >= 52 && id <= 58) o.position.y = 0.48 + (foot - 0.48) * height
  o.rotation.y += yaw
  o.scale.multiply(vec(scale, height, scale))
}
export const assemblyPoses = {
  41: [713, 601, -1.64, 1.18, 1.0018, 1.0274647, 0.0006],
  42: [640, 492, 0.42, -2.32, 1.0114, 0.989526, 0.006],
  43: [579, 598, -1.41, -0.73, 1.0027, 0.9991612, -0.0575],
  44: [1060, 441, 5.33, -0.25, 0.9861441, 0.9999298, 0.0091],
  45: [929, 422, 4.45, -1.53, 1.0137451, 0.8943244, 0.0079],
  46: [1015, 382, 2.49, -0.67, 1.005506, 0.9842795, -0.0067],
  47: [975, 410, -1.86, 0.09, 1.0036, 1.0193371, -0.0115],
  48: [504, 742, 0.4, 0.25, 1.0025, 0.9736059, -0.008],
  50: [793, 919, -0.52, 0.09, 1.00651, 0.9634502, -0.0179],
  65: [570, 235, 0.51, -3.51, 0.9739, 0.9851652, 0.0286],
  66: [644, 197, 0.85, -1.1, 0.9821, 0.9963531, 0.0124],
  67: [717, 273, 0.77, -0.52, 1.0030546, 0.9869013, 0.014],
  78: [686, 252, 3.44, -1.99, 1.0176, 1.0039187, 0.0506],
  79: [333, 397, -1.32, 1.44, 0.9968, 1.0004, -0.0009],
  52: [911, 831, 0.05, 6.28, 1, 1, -0.0661],
  53: [1144, 714, 0.86, 7.3, 1, 1, -0.0123],
  54: [1380, 594.5, -1.87, 4.82, 1, 1, -0.0523],
  55: [977, 746, -1.52, -0.71, 1.0364, 0.9808, -0.0099],
  56: [1208.5, 628, -2.97, 0.52, 1.0436, 0.9875, -0.0568],
  57: [784.5, 174.5, -4.5, 2.32, 0.9823, 0.9226, 0.028],
  58: [845, 207, -7.01, -1.21, 1.0074, 1.0138, -0.0058],
  83: [70, 582, -1.68, -0.5, 0.9424, 0.9674, 0.0027],
  84: [975, 593, 1.18, -0.07, 1.0131, 0.9654, -0.0155],
  85: [1440, 390, 1.02, 5.98, 0.9508, 0.9806, -0.1092],
  86: [1498, 642, -1.08, 4.24, 0.9469, 0.9777, 0.2696],
  87: [510, 805, -1.91, 2.8, 1.0097, 0.9958, -0.1341],
}
if (!soviet) registerAssemblies()
