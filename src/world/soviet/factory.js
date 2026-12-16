import { foundationScale } from '../buildings/footprints.js'
import * as T from 'three'
import { PI, box, part, sides, tube } from '../../engine/kit.js'
import { arch, hem, roll } from '../buildings/architecture/shared.js'
import { local } from '../buildings/utilities/shared.js'
import { plate } from '../buildings/machinery.js'
import { bevel } from './parts.js'
import { hammerAndSickle } from './emblem.js'
import {
  red,
  oxide,
  roofSteel,
  roofShade,
  steel,
  bright,
  iron,
  dark,
  stone,
  edge,
  gold,
  brass,
  bolt,
  casting,
  slats,
  belfry,
  boiler,
  compressor,
  intake,
} from './factory-machinery.js'

function foundation(g) {
  const outline = [
    [-410, -487],
    [-348, -549],
    [260, -549],
    [333, -476],
    [333, 500],
    [260, 570],
    [260, 654],
    [-158, 683],
    [-205, 654],
    [-442, 400],
    [-435, 236],
    [-451, 212],
    [-451, -458],
  ]
  const path = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z)))
  const slab = new T.ExtrudeGeometry(path, { depth: 51, bevelThickness: 2, bevelSize: 2, bevelSegments: 1 })
  part(g, slab, stone, 0, -8, 0).rotation.x = -PI / 2
  for (let i = 0; i < outline.length; i++) {
    const [x, z] = outline[i],
      [u, v] = outline[(i + 1) % outline.length]
    const len = Math.hypot(u - x, v - z)
    const rim = local(g, x, 0, z)
    rim.rotation.y = Math.atan2(z - v, u - x)
    const count = Math.ceil(len / 190)
    for (let j = 0; j < count; j++) {
      const w = len / count,
        mid = w * (j + 0.5)
      plate(rim, steel, mid, 43, 6, w - 1, 8, 21)
      plate(rim, bright, mid, 46, -3, w - 2, 2, 2)
      box(rim, iron, w * j, 20, -2, 3, 44, 4)
      for (const s of sides) bolt(rim, mid + (w / 2 - 9) * s, 45, 6, 2.4)
    }
    for (let j = 1; j < count; j++) {
      plate(rim, iron, (len * j) / count, 20, -2, 7, 45, 5)
      for (const y of [8, 34]) for (const side of sides) bolt(rim, (len * j) / count + side * 11, y, -3, 2.1, steel)
    }
    plate(rim, steel, 12, 22, -2, 25, 48, 7)
    for (const y of [6, 35]) bolt(rim, 12, y, -6, 2.5)
  }
}
function barrel(g) {
  box(g, iron, 0, 113, 0, 293, 136, 738)
  arch(g, dark, 0, 182, 0, 148, 738, 0.83, true)
  for (let j = 0; j < 9; j++) {
    const z = -331 + j * 82
    arch(g, j % 2 ? roofShade : roofSteel, 0, 182, z, 150, 79, 0.83)
    roll(g, iron, 182, 150, 0.83, z - 41, 2.2)
    roll(g, bright, 182, 150, 0.83, z - 38, 1.3)
  }
  roll(g, stone, 182, 158, 0.85, -327, 9)
  hem(g, bright, 0, 307, 0, 731, 2)
  for (const s of sides) {
    plate(g, steel, s * 149, 173, 0, 8, 14, 730)
    for (let j = 0; j < 3; j++) {
      plate(g, iron, s * 156, 103, j * 236 - 231, 34, 119, 221)
      slats(g, s * 176, 98, j * 236 - 231, 160, 63, (s * PI) / 2, 8)
    }
  }
  for (const z of [-126, 110, 346]) {
    plate(g, steel, 164, 137, z, 49, 180, 102)
    for (const y of [81, 211]) plate(g, oxide, 191, y, z, 9, 21, 98)
    slats(g, 191, 148, z, 73, 71, PI / 2, 7)
    plate(g, iron, 163, 227, z, 53, 10, 101)
  }
  for (const z of [-246, -10, 226]) {
    compressor(local(g, 3, 0, z))
    intake(local(g, 164, 12, z))
  }
}
function portal(g) {
  // The door, frame, and the raised emblem share the rake of the front face.
  box(g, iron, 0, 151, 341, 326, 211, 42)
  box(g, stone, 0, 284, 352, 320, 24, 64)
  for (const s of sides) {
    const cheek = local(g, s * 157, 0, 0)
    cheek.rotation.y = -PI / 2
    casting(cheek, stone, 0, 49, [
      [298, 46],
      [504, 46],
      [504, 85],
      [392, 291],
      [298, 291],
    ])
    for (const y of [91, 140, 189, 238]) plate(cheek, iron, 363, y, -s * 26, 122, 10, 7)
    const sideFrame = local(cheek, 456, 77, -s * 28)
    sideFrame.rotation.z = 0.445
    plate(sideFrame, stone, 0, 108, 0, 39, 234, 20)
    plate(sideFrame, 0x897968, 0, 110, -s * 11, 26, 202, 5)
    for (const t of sides) plate(sideFrame, edge, t * 16, 110, -s * 12, 5, 214, 5)
    for (const y of [18, 68, 119, 171, 214]) plate(sideFrame, stone, 0, y, -s * 8, 43, 9, 27)
    plate(sideFrame, oxide, 32, 49, 0, 18, 119, 16)
    for (const y of [32, 97]) bolt(sideFrame, 32, y, -s * 10, 3)
  }
  const face = local(g, 0, 65, 476)
  face.rotation.x = -0.412
  box(face, dark, 0, 121, -53, 283, 248, 105)
  for (const x of [-76, 0, 76]) {
    plate(face, iron, x, 111, 3, 9, 207, 7)
    plate(face, steel, x - 4, 111, 7, 2, 205, 2)
  }
  for (const y of [9, 104, 181, 226]) plate(face, iron, 0, y, 2, 284, 9, 8)
  for (const s of sides) {
    plate(face, iron, s * 137, 116, 7, 24, 239, 24)
    plate(face, steel, s * 129, 117, 18, 4, 236, 4)
    plate(face, stone, s * 162, 115, 7, 28, 246, 29)
    plate(face, iron, s * 162, 115, 23, 11, 220, 4)
    for (const y of [19, 69, 119, 169, 219]) plate(face, edge, s * 162, y, 8, 39, 9, 37)
    for (const y of [21, 211]) bolt(face, s * 138, y, 20)
    const mount = local(g, s * 155, 0, 0)
    bevel(mount, stone, 0, 45, 494, 69, 41, 71, 55, 62)
    bevel(mount, stone, 0, 45, 554, 55, 20, 68, 55, 68)
    bevel(mount, stone, 0, 65, 554, 55, 31, 68, 40, 33)
    const strut = local(mount, 0, 91, 554)
    strut.rotation.x = -0.637
    for (const [y, h, r, c] of [
      [15, 35, 17, brass],
      [75, 100, 14, steel],
      [123, 19, 15, red],
      [10, 8, 18, gold],
      [34, 6, 16, iron],
      [110, 5, 15, iron],
      [132, 9, 16, oxide],
    ])
      tube(strut, c, 0, y, 0, r, h)
    plate(mount, red, 0, 192, 472, 30, 63, 22).rotation.x = -0.64
    plate(mount, iron, 0, 191, 453, 41, 23, 64)
    for (const t of sides) bolt(mount, 17 * t, 191, 470, 5)
    for (const y of [287, 301]) tube(mount, iron, 0, y, 378, 18, 3)
    for (const y of [283, 296, 305]) tube(mount, y === 296 ? brass : gold, 0, y, 378, 17, 10, 1, 16)
  }
  hammerAndSickle(face, 0, 113, 10, 49, red, 58)
  plate(face, red, 0, 202, 9, 11, 33, 5)
  plate(face, steel, 0, 231, 3, 346, 15, 37)
  for (let i = -2; i <= 2; i++) {
    const x = i * 64
    plate(g, stone, x, 302, 339, 61, 44, 31)
    plate(g, stone, x, 293, 375, 33, 19, 33)
    box(g, iron, x, 325, 339, 39, 1, 6)
    for (let j = -1; j <= 1; j++) tube(g, edge, x + 15 * j, 326, 339, 3, 2, 1, 8)
  }
  for (const s of sides) {
    plate(g, stone, s * 182, 70, 480, 55, 50, 45)
    plate(g, 0x897968, s * 182, 49, 480, 58, 8, 47)
  }
  const sill = local(g, 0, 73, 496)
  plate(sill, dark, 0, 0, 0, 252, 25, 20)
  for (let i = -4; i <= 4; i++) plate(sill, 0xfbc024, i * 29, 1, 1, 14, 24, 22)
}
function runway(g) {
  const ramp = local(g, 0, 60, 568)
  ramp.rotation.x = 0.124
  box(ramp, iron, 0, -11, 0, 231, 21, 170)
  for (const s of sides) {
    plate(ramp, red, s * 89, 0, 0, 15, 4, 171)
    plate(ramp, steel, s * 65, 0, 0, 21, 5, 171)
    plate(ramp, steel, s * 106, 0, 0, 12, 5, 171)
    for (let i = 0; i < 14; i++) box(ramp, i % 2 ? dark : 0xfcc51b, s * 113, 6, -79 + i * 12.2, 6, 13, 12.2)
    for (let i = -6; i <= 6; i++) box(ramp, iron, s * 65, 3, 12 * i, 20, 1, 2)
  }
  for (let i = -20; i <= 20; i++) box(ramp, steel, 0, 0, 4 * i, 101, 2, 3.5)
  for (const z of [-81, 0, 81]) box(ramp, steel, 0, 2, z, 152, 3, 5)
}
export function factory(g) {
  g.scale.setScalar(foundationScale('NAWEAP', 801, 1245))
  foundation(g)
  barrel(g)
  portal(g)
  runway(g)
  belfry(local(g, 0, 0, -449))
  boiler(local(g, -237, 0, -413))
}
