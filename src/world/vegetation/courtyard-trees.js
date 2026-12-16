import { crown as leafCrown } from './canopy.js'
// The trees north of the barracks cast shadows across the paving. Each
// crown is an arrangement of leaf clusters with an independent branch frame.
import { PI, base, beam, createRandom, ground, group, part, vec } from '../../engine/kit.js'
import { cluster, shrub } from '../layout.js'
{
  const rand = createRandom(417)
  const bark = 0x42372a
  const crownColors = [0x262b17, 0x353a1e, 0x464a26, 0x4f5529]
  const fronds = cluster(360, rand)
  function shadeTree(u, v, h, w) {
    const tree = group(u, v, rand() * PI)
    tree.userData.crown = { height: h, species: 3 }
    const lean = vec(8 * rand() - 4, h * 0.84, 9 * rand() - 4)
    beam(tree, bark, vec(0, -3, 0), lean, 4.6)
    for (let i = 0; i < 13; i++) {
      const k = i * 2.39996
      const spread = w * (0.25 + 0.46 * rand())
      const t = i / 13
      const q = vec(Math.cos(k) * spread, h * (0.63 + 0.32 * t), Math.sin(k) * spread)
      const start = lean.clone().multiplyScalar(0.38 + t * 0.46)
      beam(tree, bark, start, q, 1.35)
      const size = w * (0.47 + rand() * 0.28) * (1 - 0.27 * t)
      const material = crownColors[(i + Math.floor(rand() * 3)) % 4]
      const core = leafCrown(tree, material, q.x, q.y, q.z, size * 0.84, size * 0.76, size * 0.78)
      core.rotation.y = k
      for (let j = 0; j < 2; j++) {
        const layer = part(tree, fronds, material, q.x, q.y - size * 0.16, q.z, size, size * 0.89, size)
        layer.rotation.set(rand() - 0.5, k + j * 1.9, rand() - 0.5)
      }
    }
  }
  for (const spec of [
    [-12, 411, 97, 46],
    [48, 367, 110, 41],
    [98, 336, 111, 40],
    [136, 319, 126, 37],
    [173, 295, 97, 37],
    [211, 272, 95, 40],
    [239, 251, 103, 34],
    [269, 221, 115, 31],
    [309, 205, 107, 34],
    [368, 200, 76, 26],
    [429, 269, 104, 23],
  ]) {
    shadeTree(spec[0], spec[1], spec[2] + (spec[0] < 270 ? 24 : 0), spec[3])
  }
  for (let i = 0; i < 145; i++) {
    const u = rand() * 340 - 8,
      v = 407 - u * 0.5 - rand() * 20
    const p = ground(u, v),
      r = rand() * 14 + 5
    part(base, shrub, crownColors[i % 4], p.x, -2, p.z, r, r * 1.5, r).rotation.y = i * 2.4
  }
}
