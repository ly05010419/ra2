import { crown as leafCrown } from './canopy.js'
// Continue the shelter belt around the west of the island. The lane
// remains open between the mature trees and the shorter dune scrub.
import { PI, R, base, beam, ground, group, part, vec } from '../../engine/kit.js'
import { cluster, shrub } from '../layout.js'
{
  let state = 373518
  const draw = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const foliage = [0x414923, 0x4a5429, 0x2d391f, 0x384325, 0x464a26]
  const leaves = cluster(76, draw)
  function stand(u, v, span, n) {
    for (let i = 0; i < n; i++) {
      const a = draw() * PI * 2,
        r = Math.sqrt(draw()) * span
      const x = u + Math.cos(a) * r,
        z = v + Math.sin(a) * r * 0.5
      const p = ground(x, z)
      if (Math.max(Math.abs(p.x), Math.abs(p.z)) > 1440) continue
      if (Math.abs(z - 76 - 0.00011 * (x - 390) ** 2) < 26) continue
      const c = foliage[Math.floor(draw() * foliage.length)]
      const w = 9 + draw() * 19
      const h = w * (0.62 + draw() * 0.74)
      leafCrown(base, c, p.x, h * 0.31 - 3, p.z, 0.71 * w, h * 0.66, w * 0.78)
      part(base, leaves, c, p.x, -1, p.z, w, h, w).rotation.y = a
      if (draw() > 0.16) continue
      const tree = group(x, z, a),
        height = 47 + draw() * 58
      tree.userData.headlandTree = true
      const fork = vec(13 * draw() - 5, height * 0.56, 5 - 9 * draw())
      beam(tree, 0x53432f, vec(0, -3, 0), fork, 3.8)
      for (let j = 0; j < 7; j++) {
        const yaw = 2.39996 * j,
          w1 = 9 + draw() * 12
        const tip = vec(Math.cos(yaw) * w1, height * (0.68 + (0.26 * j) / 6), Math.sin(yaw) * w1)
        beam(tree, 0x574833, fork, tip, 1.96)
        const tone = foliage[Math.floor(draw() * foliage.length)]
        leafCrown(tree, tone, tip.x, tip.y, tip.z, w1 * 0.85, w1 * 0.68, w1 * 0.87)
        part(tree, shrub, tone, tip.x, tip.y - 0.38 * w1, tip.z, w1, w1, w1).rotation.y = yaw
      }
    }
  }
  for (const spec of [
    [-146, 264, 139, 56],
    [-92, 433, 98, 33],
    [-280, 409, 158, 66],
    [-389, 543, 137, 45],
    [-225, 622, 163, 72],
    [-114, 769, 110, 41],
    [-365, 766, 107, 48],
    [-117, 991, 157, 51],
    [251, -94, 112, 35],
    [516, -111, 121, 37],
    [640, -90, 105, 27],
    [405, 1250, 154, 45],
    [716, 1281, 152, 55],
    [978, 1262, 96, 23],
  ])
    stand(...spec)
  // Wind scours out the hollow between the two sand ridges. Remove dead
  // runners at the base of each palm, retaining taller clumps on the lip.
  for (const m of [...base.children]) {
    if (!m.isMesh || m.position.y !== -2 || m.userData.bush || m.scale.y > 21) continue
    const u = (m.position.x - m.position.z) * R,
      v = (m.position.x + m.position.z) * R
    const distance = Math.min(Math.hypot((u - 309) / 103, (v + 693) / 76), Math.hypot((u - 449) / 103, (v + 481) / 91))
    if (distance < 0.84) base.remove(m)
    else if (distance < 1.17) m.scale.multiplyScalar(0.57 + 0.36 * (distance - 0.84))
  }
  // Two curved ridges of low sedge take root on the windward dune.
  const wisps = cluster(32, draw)
  for (const [x, v, span, z, sag, n] of [
    [1361, 220, 181, 83, -19, 187],
    [1161, 301, 218, 101, -14, 178],
  ]) {
    for (let i = 0; i < n; i++) {
      const t = draw(),
        a = 2 * PI * draw()
      const half = 7 + 22 * Math.sin(PI * t)
      const shift = half * (draw() - 0.5 + Math.sin(7 * t) * 0.33)
      const west = x + t * span + Math.cos(a) * 7
      const south = v + z * t + 4 * t * (1 - t) * sag + shift
      if ((t > 0.73 && draw() < 0.44) || Math.sin(33 * t) > draw() + 0.46) continue
      const p = ground(west, south),
        r = 2.1 + 3.7 * draw()
      const hue = [0x666935, 0x414923, 0x545e2e, 0x666932, 0x444e27][i % 5]
      part(base, wisps, hue, p.x, -1.7, p.z, r * 1.35, r * 1.64, r * 1.23).rotation.y = a
    }
  }
}
