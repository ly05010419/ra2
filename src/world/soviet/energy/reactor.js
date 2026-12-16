import { foundationScale } from '../../buildings/footprints.js'
import { box, sides, tube, vec } from '../../../engine/kit.js'
import { bevel } from '../parts.js'
import { hammerAndSickle } from '../emblem.js'
import {
  local,
  lathe,
  plate,
  drum,
  radial,
  steel,
  silver,
  iron,
  red,
  gun,
  chrome,
  brass,
  black,
  ring,
  stud,
  fasteners,
  rod,
  elbow,
  flange,
  panel,
  vents,
} from './shared.js'
const clay = 0xa55239,
  baseMetal = 0x95836d
function cylinder(g, h) {
  g.scale.y = h / 424
  for (const [a, b, r, c] of [
    [0, 14, 82, steel],
    [14, 34, 71, iron],
    [35, 286, 68, gun],
    [72, 128, 69, steel],
    [172, 230, 69, steel],
    [272, 287, 74, black],
    [287, 330, 81, steel],
    [331, 340, 60, iron],
    [340, 382, 52, chrome],
    [382, 424, 32, gun],
  ])
    drum(g, c, r, a, b)
  for (const y of [41, 71, 128, 172, 231, 269, 290, 328]) ring(g, iron, 0, y, 0, y > 280 ? 80 : 69, 2)
  radial(g, 4, 0.2, p => {
    plate(p, iron, 0, 149, 69, 34, 229, 13)
    for (const y of [49, 245]) stud(p, 0, y, 78, 7)
  })
  radial(g, 10, 0, p => {
    stud(p, 0, 310, 81, 9, silver)
    stud(p, 0, 360, 52, 6)
  })
  fasteners(g, 383, 44, 8, 4)
}
function jar(g) {
  plate(g, brass, 0, 147, 0, 288, 19, 277)
  for (const s of sides) for (const t of sides) stud(g, 129 * s, 156, 125 * t, 7)
  drum(g, brass, 130, 157, 184)
  drum(g, 0xff9200, 125, 183, 192)
  drum(g, 0xffea09, 107, 192, 195)
  ring(g, 0xfff945, 0, 196, 0, 94, 5)
  for (const y of [186, 331]) {
    lathe(
      g,
      steel,
      [
        [124, y - 16],
        [131, y - 16],
        [131, y + 16],
        [124, y + 16],
        [124, y - 16],
      ],
      96,
    )
    radial(g, 12, 0, p => stud(p, 0, y, 130, 8))
    for (const s of sides) ring(g, silver, 0, y + 16 * s, 0, 130, 1.8)
  }
  radial(g, 6, 0.22, p => {
    stud(p, 0, 449, 44, 10, chrome)
    drum(local(p, 0, 0, 70), brass, 16, 195, 222)
    rod(p, gun, vec(0, 211, 70), vec(0, 451, 44), 12, 9)
    for (const y of [225, 280, 318]) tube(p, steel, 0, y, 70 - (y - 211) * 0.108, 14, 18)
  })
  drum(g, gun, 19, 192, 516)
  drum(g, brass, 58, 514, 535)
  drum(g, iron, 46, 535, 576)
  fasteners(g, 576, 38, 10, 4)
  radial(g, 8, 0, p => stud(p, 0, 554, 47, 5))
  drum(g, brass, 33, 577, 581)
}
function gantry(g) {
  box(g, iron, 0, 384, 0, 150, 709, 174)
  for (let i = 0; i < 10; i++) {
    const y = 69 + i * 69
    panel(g, steel, 0, y, 88, 149, 67, 13)
    for (const s of sides) plate(g, steel, s * 76, y, 0, 9, 67, 173)
  }
  for (const x of [-61, 61]) panel(g, iron, x, 378, 98, 27, 699, 15)
  plate(g, steel, 0, 744, 0, 165, 33, 188)
  const cap = local(g, 0, 0, 0)
  cap.rotation.y = Math.PI / 2
  const grille = local(cap, 0, 835, 0)
  grille.rotation.x = -1.05
  vents(grille, red, 151, 204, 49, 3, 1, 10, 86)
  plate(grille, black, 0, 0, -52, 154, 200, 7)
  for (const s of sides)
    for (let i = 0; i < 8; i++) {
      const h = 109 - i * 12
      box(cap, red, s * 69, 755 + h * 0.5, -78 + 22 * i, 15, h, 23)
    }
  panel(cap, red, 0, 771, 91, 157, 47, 14, 6)
  panel(g, steel, -46, 661, 143, 65, 58, 143)
  panel(g, red, -46, 654, 226, 64, 46, 30, 7)
  panel(g, iron, 0, 404, 146, 69, 450, 55)
}
function door(g) {
  plate(g, red, 0, 145, -70, 177, 239, 178)
  for (const s of sides) {
    plate(g, 0x981916, s * 76, 154, -65, 11, 220, 172)
    panel(g, clay, s * 83, 143, -54, 28, 199, 151)
    plate(g, clay, s * 83, 248, 17, 50, 37, 77)
    stud(g, s * 84, 268, 16, 5)
  }
  for (const x of [-45, 45]) for (const z of [-122, -9]) stud(g, x, 266, z, 7)
  for (const s of sides) for (const y of [65, 135, 205]) stud(g, s * 99, y, -62, 5)
  const face = local(g, 0, 26, 95)
  face.rotation.x = -0.386
  panel(face, 0x898581, 0, 119, 0, 146, 232, 26, 10)
  hammerAndSickle(face, 0, 115, 16, 68, red, 52)
  for (const s of sides) {
    panel(face, clay, s * 92, 118, 0, 35, 237, 50, 5)
    for (const y of [68, 158]) stud(face, s * 92, y, 27, 6)
    plate(g, steel, 92 * s, 18, 98, 59, 35, 64)
  }
}
export function reactor(g) {
  g.scale.setScalar(foundationScale('NAPOWR', 640, 735))
  bevel(g, baseMetal, 0, -7, 0, 620, 36, 653, 620, 653, 61)
  for (const s of sides)
    for (const t of sides) {
      plate(g, steel, s * 281, 11, t * 298, 76, 37, 70)
      tube(g, steel, s * 282, 35, t * 301, 15, 12)
    }
  bevel(g, iron, 0, 29, -126, 536, 87, 332, 459, 307, 18)
  plate(g, iron, 34, 51, 53, 375, 33, 302)
  for (let i = 0; i < 12; i++) box(g, red, 46, 92, -94 + 27 * i, 338, 59, 14)
  plate(g, steel, 48, 125, 50, 390, 25, 332)
  for (const s of sides) for (const t of sides) stud(g, 48 + s * 179, 139, 50 + t * 149, 6)
  gantry(local(g, -198, 0, -218))
  for (let i = 0; i < 9; i++) plate(g, steel, 46, 163 + 47 * i, -199, 347, 45, 91)
  for (const x of [-78, 87, 201]) panel(g, iron, x, 356, -145, 27, 453, 19)
  for (const x of [20, 134]) panel(g, iron, x, 569, -196, 56, 187, 78, 6)
  plate(g, iron, 96, 590, -200, 232, 61, 65).rotation.z = -0.29
  const wing = local(g, 292, 0, -170)
  plate(wing, iron, 0, 444, 0, 212, 83, 121)
  plate(wing, steel, 0, 488, 0, 222, 22, 131)
  for (const s of sides) {
    const button = local(wing, s * 47, 0, 0)
    drum(button, iron, 48, 498, 509)
    drum(button, red, 40, 509, 532)
    ring(button, silver, 0, 519, 0, 40, 1.4)
    for (const t of sides) stud(wing, s * 98, 501, t * 53, 6)
  }
  rod(wing, iron, vec(-72, 260, 0), vec(85, 417, 0), 17)
  bevel(g, steel, -211, 29, 81, 182, 89, 187, 151, 160, 12)
  cylinder(local(g, -211, 118, 81), 443)
  cylinder(local(g, 239, 107, -42), 353)
  flange(g, -201, 580, -124, 51, [0, 0, 1])
  elbow(
    g,
    [
      [-211, 534, 81],
      [-211, 572, 81],
      [-211, 595, 59],
      [-207, 591, -21],
      [-201, 580, -125],
    ],
    31,
  )
  flange(g, 225, 467, -145, 46, [0, 0, 1])
  elbow(
    g,
    [
      [239, 433, -42],
      [239, 464, -49],
      [230, 472, -60],
      [225, 467, -158],
    ],
    26,
  )
  jar(local(g, 48, 0, 26))
  elbow(
    g,
    [
      [48, 578, 26],
      [48, 603, 16],
      [48, 612, -25],
      [43, 610, -112],
      [25, 610, -130],
      [-107, 610, -130],
    ],
    20,
  )
  elbow(
    g,
    [
      [-222, 660, -74],
      [-107, 660, -74],
      [-77, 642, -74],
      [-77, 579, -74],
    ],
    19,
    steel,
  )
  flange(g, -222, 660, -74, 36, [1, 0, 0])
  drum(local(g, -77, 0, -74), iron, 48, 127, 550)
  tube(g, steel, -77, 566, -74, 47, 33, 0.54, 8)
  tube(g, gun, -77, 519, -74, 57, 38, 1, 8)
  for (const y of [601, 664]) for (const x of [13, 141]) stud(g, x, y, -155, 7)
  door(local(g, -10, 0, 272))
  for (let i = 0; i < 5; i++) panel(g, red, -213, 116, 194 + i * 24, 101, 171, 13)
  plate(g, clay, -206, 89, 302, 40, 128, 42).rotation.x = -0.35
  flange(g, 234, 37, 252, 36)
  elbow(
    g,
    [
      [73, 176, 252],
      [176, 176, 252],
      [218, 161, 252],
      [234, 115, 252],
      [234, 42, 252],
    ],
    27,
  )
  flange(g, 92, 176, 252, 41, [1, 0, 0])
  for (const z of [-29, 32]) {
    const leg = local(g, 270, 77, z)
    leg.rotation.z = 0.7
    plate(leg, steel, 0, 0, 0, 45, 114, 42)
    for (const y of [-40, 40]) stud(leg, 24, y, 0, 6)
  }
  for (const z of [-218, -172]) {
    const bracket = local(g, 273, 0, z)
    plate(bracket, iron, 0, 167, 0, 38, 235, 29)
    plate(bracket, steel, -27, 286, 0, 49, 39, 29).rotation.z = -0.66
    for (const y of [63, 122, 217, 264]) stud(bracket, 20, y, 0, 6)
  }
  for (const x of [130, 220]) for (const z of [-80, 178]) stud(g, x, 139, z, 5)
}
