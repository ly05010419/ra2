import { PI, beam, box, sides, tube, vec } from '../../engine/kit.js'
import { rail, ring, roof, rib, bezel } from '../buildings/architecture/shared.js'
import { local } from '../buildings/utilities/shared.js'
import {
  assembly,
  bevel,
  brass,
  coal,
  copper,
  drum,
  gate,
  grille,
  iron,
  lamp,
  pale,
  port,
  red,
  star,
  wine,
  zinc,
} from './parts.js'

import { constructionYard } from './yard.js'
import { barracks } from './barracks.js'
import { hammerAndSickle } from './emblem.js'

function factory(g) {
  bevel(g, iron, 0, 0, 0, 226, 10, 287, 220, 282, 16)
  box(g, 0x726961, 0, 45, -4, 184, 76, 252)
  box(g, coal, 0, 84, -4, 188, 8, 256)
  for (const s of sides) {
    const x = s * 94
    for (let i = 0; i < 6; i++) {
      const z = -110 + i * 42
      box(g, i % 2 ? wine : red, x, 43, z, 6, 62, 41)
      port(g, x + s * 3, 63, z, 32, 14, (s * PI) / 2)
      grille(g, x + s * 4, 33, z, 28, 21, (s * PI) / 2)
      beam(g, zinc, vec(x + s * 14, 10, z - 20), vec(x + s * 3, 81, z - 20), 6, 6)
      box(g, iron, x + s * 14, 16, z - 20, 14, 11, 10)
    }
    box(g, brass, x, 77, -4, 9, 3, 252)
    for (const y of [26, 39]) tube(g, copper, x + 13 * s, y, -4, 3.8, 252, 1, 12).rotation.x = PI / 2
    const pier = local(g, s * 77, 0, 124)
    bevel(pier, iron, 0, 0, 0, 53, 24, 58, 47, 51)
    bevel(pier, red, 0, 24, 0, 47, 86, 51, 39, 46)
    grille(pier, 0, 55, 26, 27, 42)
    box(pier, pale, 0, 105, 0, 47, 5, 54)
    box(pier, wine, 0, 113, 0, 49, 11, 55)
    box(pier, iron, 0, 121, 0, 33, 6, 38)
    for (const d of sides) box(pier, brass, d * 18, 64, 25, 2.4, 78, 4)
    tube(pier, lamp, 0, 127, 0, 3.1, 6)
  }
  gate(g, 123, 95, 75, 13)
  for (const s of sides) {
    box(g, red, s * 23, 46, 129, 44, 58, 4)
    for (let i = 0; i < 6; i++) box(g, wine, s * 23, 20 + 10 * i, 131, 43, 1, 1)
    box(g, iron, s * 44, 47, 132, 3, 60, 3)
    for (let i = 0; i < 8; i++) box(g, pale, s * 43, 22 + i * 7, 134, 1.4, 1.4, 1)
  }
  hammerAndSickle(g, 0, 48, 135, 25)
  box(g, wine, 0, 95, 123, 116, 39, 26)
  star(g, 0, 96, 137, 19, 0, brass)
  for (const s of sides) {
    for (let i = 0; i < 3; i++) box(g, brass, s * (34 - i * 3), 99 - i * 5, 137, 32 - i * 5, 2.6, 2)
    box(g, iron, s * 37, 6, 169, 18, 7, 91).rotation.x = 0.1
    for (let i = 0; i < 12; i++)
      box(g, i % 2 ? coal : brass, s * 45, 13.7 - i * 0.7, 130 + i * 7, 6, 1, 7).rotation.x = 0.1
  }
  for (const s of sides) {
    for (let j = 0; j < 4; j++) box(g, lamp, s * 44, 18 + 6 * j, 127, 2, 3, 2)
    for (let j = 0; j < 8; j++) box(g, zinc, s * 94, 18 + 6 * j, -130, 4, 2, 4)
    box(g, iron, s * 48, 48, -131, 72, 48, 5)
    grille(g, s * 48, 48, -135, 64, 43, PI)
    port(g, s * 48, 76, -132, 75, 11, PI)
  }
  box(g, 0x746d5e, 0, 5, 169, 66, 6, 92).rotation.x = 0.1
  for (let j = 0; j < 15; j++) {
    box(g, zinc, 0, 12.6 - j * 0.6, 126 + 6 * j, 65, 1, 2).rotation.x = 0.1
  }
  // The roof opens along a raised spine. Ribbed edge bands sit proud
  // of the rolled sheets and the bridge runs between two exhaust stacks.
  const hangar = local(g, 0, 0, 130)
  roof(hangar, 83, 95, 0.65, 262, 8, 12, [0xa4a3a0, 0x96948f, 0xb3aea5])
  for (const z of [0, -65, -131, -197, -262]) {
    rib(hangar, 83, 98, 0.65, z, 10, red, iron)
    bezel(hangar, pale, 0, 83, z + 5.3, 98, 2, 0.65)
  }
  for (const s of sides) {
    box(g, iron, s * 14, 148, -1, 26, 6, 264)
    box(g, red, s * 23, 152, -1, 6, 4, 263)
    for (let j = -15; j <= 15; j++) box(g, zinc, s * 10, 152, j * 8, 15, 2, 4)
    const x = s * 84
    drum(g, x, -92, [
      [iron, 87, 24, 76],
      [wine, 124, 23, 12],
      [zinc, 134, 21, 10, 0.79],
      [red, 151, 16, 27, 0.91],
      [pale, 167, 15, 8],
      [red, 178, 15, 14, 0.91],
      [iron, 188, 16, 6],
      [coal, 192, 13, 3],
    ])
    for (const h of [104, 116, 142, 163, 188]) ring(g, h < 142 ? iron : zinc, x, h, -92, h < 142 ? 24 : 16, 1.7)
    for (let j = -2; j <= 2; j++) box(g, zinc, x, 194, -92 + 4 * j, 18, 1.5, 1.6)
    box(g, iron, s * 84, 109, -41, 42, 6, 46)
    port(g, s * 84, 100, -18, 36, 14)
    box(g, wine, s * 84, 118, -41, 36, 14, 36)
    grille(g, s * 103, 118, -41, 31, 12, (s * PI) / 2)
  }
  box(g, iron, 0, 158, -92, 143, 6, 23)
  for (const z of [-102, -82]) rail(g, -68, z, 68, z, 161, 10)
}

function smelter(g) {
  bevel(g, iron, 0, 0, 0, 210, 12, 206, 205, 202, 18)
  bevel(g, 0x847465, 0, 12, 0, 188, 56, 184, 182, 177, 10)
  bevel(g, red, 0, 68, 0, 194, 28, 193, 155, 146, 14)
  box(g, iron, 0, 98, 0, 152, 5, 142)
  for (const s of sides) {
    const x = s * 94
    port(g, x, 51, 0, 137, 19, (s * PI) / 2)
    for (let i = -3; i <= 3; i++) box(g, zinc, x, 35, 24 * i, 9, 63, 4)
    drum(g, s * 40, 21, [
      [wine, 107, 34, 12],
      [zinc, 116, 35, 6],
      [iron, 122, 31, 6],
      [coal, 126, 25, 3],
      [copper, 128, 19, 4],
      [lamp, 131, 12, 2],
    ])
    ring(g, brass, s * 40, 118, 21, 34, 2)
    for (let i = -1; i <= 1; i++) {
      const u = s * (40 + i * 12)
      tube(g, copper, u, 112, -39, 4, 81, 1, 12).rotation.x = PI / 2
      beam(g, zinc, vec(u, 112, -78), vec(u, 134, -104), 7)
    }
    rail(g, x * 0.8, -63, x * 0.8, 66, 99, 13)
    box(g, wine, s * 70, 45, 91, 41, 74, 21)
    grille(g, s * 70, 48, 103, 28, 44)
    box(g, brass, s * 70, 78, 102, 39, 5, 4)
  }
  gate(g, 95, 73, 60, 26)
  box(g, wine, 0, 79, 94, 83, 29, 12)
  star(g, 0, 79, 101, 15, 0, brass)
  for (const s of sides) for (let i = 0; i < 3; i++) box(g, brass, s * (27 - i * 2), 83 - 5 * i, 101, 21 - 4 * i, 2, 2)
  for (let i = -5; i <= 5; i++) box(g, iron, i * 7, 14, 138, 6, 7, 91).rotation.x = 0.25
  for (const s of sides) {
    box(g, copper, s * 42, 19, 138, 8, 13, 91).rotation.x = 0.25
    for (let i = 0; i < 8; i++)
      box(g, i % 2 ? coal : brass, s * 42, 35 - i * 2.7, 99 + i * 11, 9, 2, 11).rotation.x = 0.25
  }
}

function stack(g) {
  drum(g, 0, 0, [
    [coal, 8, 46, 16],
    [iron, 37, 43, 50, 0.83],
    [wine, 67, 38, 12],
    [zinc, 80, 37, 15, 0.74],
    [red, 103, 27, 32, 0.89],
    [pale, 125, 24, 12, 0.94],
    [red, 140, 23, 18, 0.92],
    [iron, 155, 22, 12],
    [zinc, 164, 24, 6],
    [coal, 167, 20, 2],
  ])
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8
    beam(g, zinc, vec(42 * Math.sin(a), 18, 42 * Math.cos(a)), vec(36 * Math.sin(a), 64, 36 * Math.cos(a)), 3.2)
    tube(g, iron, 35 * Math.sin(a), 95, 35 * Math.cos(a), 0.8, 14, 1, 6)
  }
  for (const y of [12, 22, 60, 73, 88, 102, 149, 164])
    ring(g, y === 102 ? brass : iron, 0, y, 0, y < 40 ? 43 : y < 110 ? 36 : 23, y === 102 ? 1 : 2)
  for (const x of [-4, 4]) tube(g, iron, x, 120, 30, 1, 91)
  for (let i = 0; i < 18; i++) box(g, zinc, 0, 78 + i * 5, 30, 10, 1, 1)
}

assembly(60, '装配厂 · 苏军建造厂', 701, 586, PI / 2, constructionYard)
assembly(61, '营房 · 苏军兵营', 340, 387, 0, barracks)
assembly(62, '车库 · 战车工厂', 1062, 438, PI / 2, factory)
assembly(63, '精炼厂 · 熔炼车间', 694, 242, PI / 2, smelter)
assembly(65, '精炼厂 · 排气塔甲', 570, 233, 0, stack)
assembly(66, '精炼厂 · 排气塔乙', 644, 195, 0, stack)
