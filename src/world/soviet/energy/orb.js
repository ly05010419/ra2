import { foundationScale } from '../../buildings/footprints.js'
import * as T from 'three'
import { PI, box, part, sides, tube } from '../../../engine/kit.js'
import { bevel } from '../parts.js'
import {
  local,
  plate,
  drum,
  radial,
  steel,
  iron,
  gun,
  black,
  red,
  stud,
  fasteners,
  elbow,
  flange,
  ring,
  panel,
  vents,
} from './shared.js'
const dark = 0x322f35,
  blue = 0x112bf9
function cabinet(g, left) {
  bevel(g, iron, 0, 0, 0, 219, 583, 294, 219, 294, 14)
  plate(g, dark, 0, 431, 151, 154, 235, 10)
  if (left) {
    const louver = local(g, 119, 433, 0)
    louver.rotation.y = PI / 2
    panel(louver, iron, 0, 0, 0, 224, 261, 19, 7)
    plate(louver, black, 0, 0, 11, 190, 224, 9)
    for (let i = -4; i <= 4; i++) box(louver, gun, 0, i * 24, 25, 187, 8, 27).rotation.x = 0.51
    for (const s of sides) {
      plate(g, steel, 44 * s, 427, 168, 34, 237, 32)
      plate(g, blue, 44 * s, 427, 185, 16, 207, 8)
      for (const y of [318, 541]) stud(g, 44 * s, y, 185, 6)
    }
  } else for (let i = -4; i <= 4; i++) box(g, gun, 0, 433 + i * 26, 164, 139, 8, 32).rotation.x = 0.51
  for (const s of sides) {
    panel(g, iron, s * 91, 425, 151, 30, 286, 23, 5)
    plate(g, steel, s * 81, 584, 0, 44, 19, 273)
    for (const z of [-111, 0, 111]) tube(g, gun, s * 81, 608, z, 7, 48)
    elbow(
      g,
      [
        [s * 81, 592, -110],
        [s * 81, 621, -110],
        [s * 81, 627, -103],
        [s * 81, 627, 104],
        [s * 81, 620, 110],
        [s * 81, 592, 110],
      ],
      7,
      gun,
    )
    for (const t of sides) stud(g, s * 88, 572, t * 138, 7)
    panel(g, dark, s * 91, 149, 150, 31, 270, 24, 5)
    plate(g, iron, 0, 570, 151, 169, 32, 14)
    for (let i = 0; i < 6; i++) plate(g, steel, s * 108, 321 + i * 43, 126, 13, 41, 38)
    const strip = local(g, 107, 0, s * 51)
    plate(strip, black, 0, 157, 0, 19, 269, 51)
    plate(strip, gun, 0, 437, 0, 15, 243, 40)
    const slot = local(g, -112, 432, s * 48)
    plate(slot, black, 0, 0, 0, 18, 240, 33)
    plate(slot, blue, -12, 0, 0, 12, 199, 13)
    plate(slot, steel, -18, 0, 15, 15, 233, 13)
  }
  for (const z of [-115, 115]) {
    const trim = local(g, 113, 0, z)
    trim.rotation.y = PI / 2
    panel(trim, iron, 0, 435, 0, 42, 283, 15, 6)
    for (const y of [318, 369, 420, 471, 522]) stud(trim, 0, y, 8, 6)
  }
  plate(g, red, 0, 592, 0, 105, 19, 237)
  for (const s of sides) for (const t of sides) stud(g, s * 32, 602, t * 98, 8)
  plate(g, iron, 0, 289, 148, 192, 23, 21)
  const ramp = local(g, 0, 170, 269)
  ramp.rotation.x = -0.775
  panel(ramp, steel, 0, 0, 0, 203, 342, 36, 7)
  plate(ramp, black, 0, 0, 19, 168, 159, 7)
  vents(local(ramp, 0, 0, 35), red, 164, 147, 10, 6, 2, 9, 9)
  for (let i = 0; i < 10; i++) {
    const h = 248 - i * 24
    box(g, dark, 0, h / 2 + 12, 166 + 24 * i, 199, h, 25)
    for (const s of sides) {
      plate(g, gun, 98 * s, h / 2 + 8, 166 + 24 * i, 12, h, 25)
      stud(g, 105 * s, h - 11, 166 + 24 * i, 5)
    }
  }
  plate(g, steel, 0, 26, 388, 207, 39, 48).rotation.x = -0.55
}
function leads(g) {
  for (const y of [315, 459]) {
    flange(g, 112, y, 0, 51, [1, 0, 0])
    flange(g, 69, y, -148, 43, [0, 0, -1])
    elbow(
      g,
      [
        [116, y, 0],
        [166, y, 0],
        [208, y, -21],
        [218, y, -75],
        [218, y, -122],
        [204, y, -163],
        [113, y, -181],
        [69, y, -148],
      ],
      31,
    )
  }
  for (const z of [-65, 53]) {
    flange(g, 109, 170, z, 49, [1, 0, 0])
    elbow(
      g,
      [
        [109, 170, z],
        [164, 170, z],
        [199, 147, z],
        [207, 103, z],
        [207, 38, z],
      ],
      24,
    )
    flange(g, 207, 32, z, 46)
  }
  plate(g, steel, 176, 7, 0, 169, 31, 282)
  for (const s of sides) for (const t of sides) stud(g, 177 + 70 * s, 24, 125 * t, 7)
}
export function orb(g) {
  // The custom orb shares the conventional Soviet power plant footprint.
  g.scale.setScalar(foundationScale('NAPOWR', 1132, 626))
  plate(g, gun, 0, 9, 59, 991, 32, 562)
  for (let x = -3; x <= 3; x++)
    for (let z = -1; z <= 1; z++) {
      const pad = local(g, x * 137, 24, 64 + z * 181)
      plate(pad, iron, 0, 0, 0, 135, 7, 179)
      for (const s of sides) for (const t of sides) stud(pad, 58 * s, 4, 78 * t)
    }
  for (const s of sides) {
    const bank = local(g, s * 376, 0, -13)
    cabinet(bank, s < 0)
    if (s > 0) leads(bank)
    for (const z of [-114, 27]) {
      elbow(
        g,
        [
          [274 * s, 417, z],
          [229 * s, 414, z],
          [196 * s, 332, z],
          [129 * s, 244, z],
        ],
        17,
      )
      flange(g, 264 * s, 417, z, 28, [-s, 0, 0])
      elbow(
        g,
        [
          [275 * s, 138, z],
          [246 * s, 97, z],
          [139 * s, 99, z],
        ],
        26,
      )
    }
    plate(g, gun, 207 * s, 51, 105, 65, 58, 427)
    const terminal = local(g, s * 158, 0, 214)
    plate(terminal, black, 0, 47, 0, 76, 35, 105)
    drum(terminal, gun, 29, 57, 124)
    for (let i = 0; i < 5; i++) ring(terminal, steel, 0, 76 + i * 10, 0, 29, 2.4)
    drum(terminal, blue, 21, 124, 129)
  }
  drum(g, black, 153, 27, 191)
  for (const y of [67, 119, 164, 198]) {
    drum(g, iron, 182, y, y + 19)
    ring(g, steel, 0, y, 0, 181, 3)
  }
  radial(g, 18, 0, p => {
    tube(p, gun, 0, 119, 161, 9, 146)
    stud(p, 0, 210, 182, 6)
  })
  drum(g, gun, 173, 210, 230)
  fasteners(g, 231, 160, 20, 5)
  part(g, new T.SphereGeometry(210, 112, 72), 0x0717fe, 0, 390, 12)
}
