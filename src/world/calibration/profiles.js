import { soviet } from '../../faction.js'
// Independent dimensions of complete assemblies. The same transform is used
// in the solar, canopy and opaque passes. Model-space changes are smooth
// across part boundaries. The height profile keeps every foot at grade.
import adjustments from '../../data/profile-adjustments.json'
import * as T from 'three'
import { base, ground } from '../../engine/kit.js'
import { assemblyPoses, fitPoint } from './registration.js'
const origins = new Map()
export const profileData = new Float32Array(256 * 16)
export const profileMap = new T.DataTexture(profileData, 4, 256, T.RGBAFormat, T.FloatType)
profileMap.needsUpdate = true
function registerProfile(id, point, height, species = 0) {
  const dims = adjustments[id] || Array(12).fill(0)
  profileData.set([point.x, point.z, height, species, ...dims], id * 16)
  origins.set(id, { point, height, species })
}
const pivots = {
  40: [688, 576, 16],
  41: [771, 573, 156],
  42: [630, 479, 119],
  43: [579, 598, 135],
  44: [1090, 461, 119],
  45: [922, 420, 117],
  46: [1008, 381, 117],
  47: [975, 422, 108],
  48: [504, 742, 145],
  50: [793, 919, 145],
  65: [570, 233, 168],
  66: [644, 195, 169],
  67: [717, 273, 45],
  78: [660, 239, 113],
  79: [366, 386, 94],
}
for (const [id, pose] of Object.entries(soviet ? {} : assemblyPoses)) {
  const [u, v, h] = pivots[id] || [pose[0], pose[1], Number(id) < 59 ? 57 : 74]
  const pivot = fitPoint(+id, ground(u + pose[2], v + pose[3]).setY(h))
  registerProfile(+id, pivot, pivot.y)
}
if (!soviet) registerProfile(40, fitPoint(40, ground(688, 576)), 16)
let treeId = 100
for (const g of base.children)
  if (g.userData.crown) {
    const { height, species } = g.userData.crown,
      id = treeId++
    registerProfile(id, g.position, height, species)
    g.traverse(o => {
      if (o.isMesh) o.userData.pose = id
    })
  }
