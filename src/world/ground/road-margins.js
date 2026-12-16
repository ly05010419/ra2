import { soviet } from '../../faction.js'
// Concrete edging blocks remain exposed along the road and at the turn
// into the shop yard. Grass can come through chipped edges of the forms.
import { R, base, box, createRandom, ground, part, vec } from '../../engine/kit.js'
import { foliageMesh } from '../layout.js'
{
  const rand = createRandom(281409)
  function stone(u, v, h, w, d, light) {
    if (soviet && u > 800 && v < 470) return
    const center = ground(u - v, (u + v) * 0.5)
    const slab = box(base, light ? 0xada491 : 0x958773, center.x, 0.95, center.z, w / R, h, d / R)
    slab.rotation.set(rand() * 0.03 - 0.015, rand() * 0.056 - 0.028, rand() * 0.027 - 0.013)
    slab.userData.pose = 95
  }
  for (const [u, a, b] of [
    [658, 84, 493],
    [659, -247, 23],
    [819, 388, 599],
  ]) {
    const count = Math.floor((b - a) / 10)
    const pitch = (b - a) / count
    for (let j = 0; j < count; j++) {
      if (rand() < 0.067) continue
      const dy = rand() * 1.25
      stone(u + rand() * 1.4 - 0.7, a + (j + 0.5) * pitch, 2.1 + dy, 8.2, pitch - 0.83, rand() < 0.52)
    }
  }
  const jade = [0x656532, 0x7d7a43, 0x515326, 0x544f23]
  const tips = [[], [], [], []]
  function clump(u, v, radius, n) {
    const center = ground(u - v, (u + v) * 0.5)
    for (let i = 0; i < n; i++) {
      const k = rand() * 6.28,
        s = Math.sin(k),
        c = Math.cos(k)
      const start = center.clone().add(vec(s * rand() * radius, -1, c * rand() * radius))
      const rise = 2.6 + rand() * 9,
        reach = rand() * rise * 0.7
      const width = 0.23 + rand() * 0.56
      const tip = start.clone().add(vec(s * reach, rise, c * reach))
      const side = start.clone().add(vec(-c * width, 0, s * width))
      tips[Math.floor(rand() * tips.length)].push(...start.toArray(), ...side.toArray(), ...tip.toArray())
    }
  }
  for (const [u, a, b] of [
    [1199, -131, 598],
    [1093, 122, 598],
    [1200, 12, 124],
    [1446, -121, 580],
    [410, 79, 488],
  ]) {
    if (soviet && (u === 1093 || u === 1199 || u === 1200)) continue
    const n = Math.floor((b - a) * 0.15)
    for (let i = 0; i < n; i++) {
      let t = a + rand() * (b - a)
      if ((t > 0 && t < 130 && u === 1199) || (t < 16 && u === 1199)) continue
      for (let j = 0; j < 5; j++) clump(u + rand() * 6 - 3, t + rand() * 9 - 4, 2 + rand() * 3, 11)
    }
  }
  for (let i = 0; i < tips.length; i++) part(base, foliageMesh(tips[i]), jade[i], 0, 0, 0)
}
