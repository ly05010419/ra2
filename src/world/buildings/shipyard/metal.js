import { PI, part, tube } from '../../../engine/kit.js'
import { local } from '../utilities/shared.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const steel = 0x9d9fa1,
  pearl = 0xc6c5c2,
  white = 0xe6e5df,
  graphite = 0x44484a,
  seam = 0x1c2226,
  zinc = 0x747a7e,
  enamel = 0x4165a1,
  navy = 0x273b63,
  gold = 0xe9a741,
  bronze = 0x916031
const stamping = new RoundedBoxGeometry(1, 1, 1, 1, 0.1)
stamping.userData.rolledEdge = true
export const plate = (g, c, x, y, z, w, h, d) => part(g, stamping, c, x, y, z, w, h, d)
export const drum = (g, c, r, bottom, top, taper = 1) =>
  tube(g, c, 0, (bottom + top) / 2, 0, r, top - bottom, taper, 64)
export function radial(g, count, start, build) {
  for (let i = 0; i < count; i++) {
    const pivot = local(g, 0, 0, 0)
    pivot.rotation.y = start + (2 * PI * i) / count
    build(pivot, i)
  }
}
