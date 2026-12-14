// Twin barracks dormitories with their arched entrances and side tanks.
import * as T from 'three'

// Twin dormitories share the same entrance profile. Each door is recessed
// into a short arched vestibule with a split shutter, sill and step.
import { PI, box, group, sides, tube } from '../../../engine/kit.js'
import {
  arch,
  bezel,
  blackened,
  brass,
  chrome,
  cobalt,
  enamel,
  gunmetal,
  hem,
  rib,
  roof,
  serviceEnd,
  steelwork,
} from './shared.js'
{
  const foundation = group(333, 397)
  box(foundation, 0x514f48, 0, 2.4, -41, 216, 4.8, 146)
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 4; j++) box(foundation, 0x666259, (i - 2.5) * 35.9, 5, -41 + (j - 1.5) * 36.3, 35.1, 1.1, 35.6)
  for (const s of sides) {
    const g = new T.Group()
    g.position.set(s * 51, 0, 0)
    foundation.add(g)
    const h = 37,
      r = 45,
      q = 1,
      d = 105
    roof(g, h, r, q, d, 4, 6, [0xd3dce2, 0xc6d0dd, 0xc2ced8])
    serviceEnd(g, d, 83, h)
    for (const z of [-17, -96]) {
      rib(g, h, r + 2, q, z, 9, enamel, steelwork)
      for (let i = 1; i < 12; i++) {
        const a = (i * PI) / 12
        tube(g, chrome, (r + 2) * Math.cos(a), h + (r + 2) * Math.sin(a), z, 0.9, 1.3, 1, 6).rotation.z = a - PI / 2
      }
    }
    rib(g, h, r + 1, q, -54, 2, gunmetal, steelwork)
    rib(g, h, r + 1, q, -d, 3, cobalt, gunmetal)
    box(g, enamel, 0, 84, -56, 16, 5, 109)
    box(g, chrome, 0, 87, -56, 14, 2, 108)
    for (const k of sides) {
      hem(g, 0xb9cbe0, k * 7, 87.6, -56, 108, 0.8)
      hem(g, 0x4871ac, k * 8.2, 84.6, -56, 109, 0.92)
    }
    for (let j = 0; j < 8; j++) {
      box(g, 0x969da7, 0, 88.25, -8 - j * 13.8, 6, 0.84, 1)
      for (const k of sides) tube(g, steelwork, k * 5, 88.3, -8 - j * 13.8, 0.65, 0.95, 1, 6)
    }
    for (const k of sides) {
      box(g, gunmetal, k * 44, 18, -53, 7, 30, 106)
      box(g, enamel, k * 46, 35, -52, 6, 6, 105)
      box(g, steelwork, k * 46, 38, -52, 7, 1.7, 105)
      box(g, steelwork, k * 44, 12, -52, 9, 10, 106)
      for (let j = 0; j < 5; j++) {
        const z = -12 - j * 20
        box(g, cobalt, k * 48, 23, z, 3.8, 26, 17)
        box(g, blackened, k * 50, 24, z, 1.4, 23, 11)
        box(g, 0x419879, k * 51, 24, z, 1.4, 19, 7)
        box(g, 0x6bb18c, k * 51.6, 24, z, 1, 18, 2)
        box(g, gunmetal, k * 50, 21, z + 9, 4, 30, 3)
      }
      box(g, steelwork, k * 40, 20, 1, 10, 30, 12)
      box(g, gunmetal, k * 40, 12, 4, 12, 13, 16)
      box(g, brass, k * 42, 34, 4, 8, 2, 10)
    }
    // The front arch is stepped in depth so that the lips catch the sun.
    rib(g, h, 46, 1, 0, 5, steelwork, gunmetal)
    bezel(g, brass, 0, h, 2.7, 46, 2.5, 1)
    bezel(g, gunmetal, 0, h, 3, 43.5, 8, 1)
    bezel(g, blackened, 0, h, 3.2, 35.5, 6, 1)
    arch(g, gunmetal, 0, 28, 5, 28, 10, 1, true)
    bezel(g, steelwork, 0, 28, 10.15, 27, 3, 1)
    arch(g, blackened, 0, 28, 10.4, 23, 0.9, 1, true)
    box(g, blackened, 0, 17, 9, 47, 24, 5)
    for (let j = 0; j < 15; j++) {
      const y = 8 + j * 2.7
      const span = Math.sqrt(21 * 21 - Math.max(0, y - 28) ** 2)
      for (const k of sides)
        box(g, j % 3 ? 0x535a5e : 0x666b70, (k * span) / 2, y, 11.8, span - 1.7, 1.6, 1.2).rotation.x = 0.24
    }
    box(g, gunmetal, 0, 27, 12.4, 2.1, 41, 2)
    for (const k of sides) {
      box(g, gunmetal, k * 24, 17, 9, 6, 24, 8)
      box(g, steelwork, k * 24, 28, 10, 6, 1.7, 7)
      box(g, cobalt, k * 31, 24, 5, 7, 18, 7)
    }
    box(g, 0x444442, 0, 6, 22, 53, 4, 25)
    box(g, steelwork, 0, 5, 34, 51, 2, 4)
    for (let i = -2; i <= 2; i++) box(g, 0xb28b43, i * 9, 8.35, 22, 4.7, 0.7, 21).rotation.y = -0.43
  }
  for (const z of [-46, -29, -12, 5]) {
    tube(foundation, 0x63594b, 110, 12, z, 6.6, 19, 1, 16)
    for (const y of [5, 14, 21]) tube(foundation, gunmetal, 110, y, z, 6.9, 1, 1, 16)
    tube(foundation, 0x958975, 110, 22, z, 6.2, 1.5, 1, 16)
    tube(foundation, blackened, 112, 23, z, 1, 1, 1, 8)
  }
}
