// Constants and helpers shared by the power stations, ventilation tower and crane.
import * as T from 'three'

import { base, ground, part } from '../../../engine/kit.js'
export const metal = 0x6a7280,
  iron = 0x313640,
  polishedSteel = 0xbec9d9
const parts = new Map()
export function shared(key, make) {
  if (!parts.has(key)) parts.set(key, make())
  return parts.get(key)
}
export function local(g, x, y, z) {
  const node = new T.Group()
  node.position.set(x, y, z)
  g.add(node)
  return node
}
export function lathe(g, c, profile, n = 40) {
  const key = 'lathe' + n + '/' + profile.join('/')
  const geo = shared(
    key,
    () =>
      new T.LatheGeometry(
        profile.map(q => new T.Vector2(...q)),
        n,
      ),
  )
  return part(g, geo, c, 0, 0, 0)
}
export function assembly(u, v) {
  const foot = ground(u, v)
  return base.children.filter(g => g.isGroup && g.position.distanceToSquared(foot) < 0.001)
}
