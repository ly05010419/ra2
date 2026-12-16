import { group } from '../../engine/kit.js'

// Keep the highly detailed metal parts in structure batches, separate from
// terrain primitives that use the cheaper real-time material.
const castings = new WeakMap()
export function assembly(id, name, u, v, yaw, build) {
  const g = group(u, v, yaw)
  g.name = name
  build(g)
  g.traverse(o => {
    if (!o.isMesh) return
    if (!castings.has(o.geometry)) castings.set(o.geometry, o.geometry.clone())
    o.geometry = castings.get(o.geometry)
    o.userData.pose = id
    o.userData.asset = name
  })
  return g
}
