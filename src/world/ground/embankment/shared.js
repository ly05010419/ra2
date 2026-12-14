// Helpers, palettes and the private random stream shared by the embankment sections.

// The local u and v distances follow the slab plan used by aprons.
import { R, vec } from '../../../engine/kit.js'
export const site = (u, v, h = -2) => vec((u - 1088) / R, h, (v - 64) / R)
export const shoulder = 633
// Keep this work independent of the planting and model seeds.
// One mutable LCG stream for every section: sections reseed it with
// stream.seed(n) and some continue it without reseeding, in import order.
export const stream = {
  state: 0x5f3d9,
  seed(n) {
    this.state = n
  },
  next() {
    this.state = (Math.imul(this.state, 1664525) + 1013904223) >>> 0
    return this.state / 4294967296
  },
}
export const sample = () => stream.next()
export const jitter = () => sample() - 0.5
export const natural = (a, r, h = 0) => vec(Math.cos(a) * r, h, Math.sin(a) * r)
export const tri = (p, a, b, c) => p.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
export const lowColors = [0x2d391f, 0x384325, 0x414923, 0x414923, 0x444e27]
export const grass = [0x666935, 0x7e8047, 0x6d6f49, 0x515326, 0x8d8a52]
