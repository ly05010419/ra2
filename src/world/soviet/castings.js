import * as T from 'three'
import { part, tube, vec } from '../../engine/kit.js'
import { local } from '../buildings/utilities/shared.js'
import { radial } from '../buildings/machinery.js'

export const steel = 0x9b9792,
  silver = 0xd4d0ca,
  iron = 0x605e5c,
  shadow = 0x2a2928,
  red = 0xe21713,
  primer = 0x99533d,
  ivory = 0xffeed7
const head = new T.SphereGeometry(1, 8, 5)
export function stud(g, x, y, z, r = 4, c = silver) {
  part(g, head, c, x, y, z, r, r, r)
}
export function fasteners(g, y, radius, n, r = 5) {
  const row = local(g, 0, y, 0)
  radial(row, n, 0, p => {
    tube(p, iron, 0, 0, radius, r * 1.35, 2.7, 1, 12)
    tube(p, silver, 0, r * 0.54, radius, r, r, 1, 6)
  })
}
export function rod(g, c, a, b, r, end = r, n = 18) {
  const delta = b.clone().sub(a)
  const mid = a.clone().lerp(b, 0.5)
  const mesh = tube(g, c, mid.x, mid.y, mid.z, r, delta.length(), end / r, n)
  mesh.quaternion.setFromUnitVectors(vec(0, 1, 0), delta.normalize())
  return mesh
}
