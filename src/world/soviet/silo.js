import { PI, beam, box, sides, tube, vec } from '../../engine/kit.js'
import { foundationScale } from '../buildings/footprints.js'
import { local } from '../buildings/utilities/shared.js'
import { plate } from '../buildings/machinery.js'
import { bevel, star } from './parts.js'
import { hammerAndSickle } from './emblem.js'
import { iron, silver, steel, stud, rod } from './castings.js'

const carbon = 0x232327,
  graphite = 0x37373b,
  edge = 0x606065,
  oxide = 0x992d21,
  red = 0xc33825

function apron(g) {
  bevel(g, iron, 0, -2, 0, 600, 24, 600, 598, 598, 108).userData.solidFoundation = true
  bevel(g, steel, 0, 22, 0, 598, 6, 598, 588, 588, 107)
  bevel(g, 0x928e86, 0, 28, 0, 582, 2, 582, 582, 582, 104)
  bevel(g, 0x854433, 0, 30, 0, 434, 1, 326, 434, 326, 38)
  bevel(g, iron, 0, 31, 0, 416, 2, 308, 416, 308, 32)
  for (let i = 0; i < 4; i++) {
    const side = local(g, 0, 30, 0)
    side.rotation.y = (i * PI) / 2
    for (const x of [-176, -88, 0, 88, 176]) {
      box(side, iron, x, 0, 228, 1.15, 1, 126)
      box(side, graphite, x, -13, 299, 1.2, 23, 2)
      for (const z of [190, 268]) for (const s of sides) stud(side, x + s * 5, 0.4, z, 1.6, steel)
    }
    const corners = [
      [-183, 278],
      [183, 278],
      [278, 183],
    ]
    for (let n = 0; n < 2; n++) {
      const a = vec(corners[n][0], 0, corners[n][1]),
        b = vec(corners[n + 1][0], 0, corners[n + 1][1])
      const count = n === 0 ? 4 : 2
      for (let j = 0; j < count; j++) {
        const point = a.clone().lerp(b, j / count)
        const post = local(side, point.x, 0, point.z)
        post.rotation.y = n ? PI / 4 : 0
        for (const s of sides) box(post, iron, s * 4, 11, 0, 2.1, 23, 4)
        for (const y of [5, 11, 17, 22]) box(post, steel, 0, y, 0, 10, 1.5, 4)
      }
      for (const y of [7, 13, 20]) rod(side, iron, a.clone().setY(y), b.clone().setY(y), 0.95, 0.95, 8)
    }
  }
  for (let j = -2; j <= 2; j++) bevel(g, iron, 242, 30, j * 26, 24, 21, 15, 12, 10, 1)
}

// The two halves meet at a recessed ridge. Both ends have the same silhouette.
function gable(g) {
  for (const s of sides) {
    const p = local(g, s * 57, 0, 0)
    plate(p, graphite, 0, 193, 104, 104, 297, 5)
    plate(p, graphite, 0, 361, 104, 104, 36, 5)
    beam(g, edge, vec(0, 480, 107), vec(s * 115, 364, 107), 6, 9)
    plate(g, carbon, s * 3, 405, 105, 4, 138, 5)
    for (const x of [-52, 52]) {
      plate(p, carbon, x, 208, 106, 5, 309, 5)
      for (let i = 0; i < 6; i++) stud(p, x, 67 + i * 54, 109, 1.35, iron)
    }
    for (const y of [284, 298, 312]) {
      plate(p, steel, s * 9, y, 111, 91, 6, 8)
      plate(p, silver, s * 9, y + 2, 112, 90, 1, 9)
    }
    plate(p, graphite, 0, 69, 106, 100, 58, 8)
    plate(p, carbon, 0, 73, 111, 91, 42, 4)
    for (const x of [-24, 24]) plate(p, graphite, x, 73, 114, 42, 38, 3)
    const brace = local(g, 0, 0, 103)
    if (s < 0) brace.rotation.y = PI
    plate(brace, graphite, 148, 48, 0, 126, 27, 54)
    plate(brace, edge, 148, 62, 0, 121, 5, 55)
    for (let j = 0; j < 20; j++) {
      const w = 87 - j * 4
      box(brace, graphite, 102 + w / 2, 65 + j * 7.7, 0, w, 7.8, 43)
    }
    const strut = local(brace, 149, 137, 0)
    strut.rotation.z = 0.477
    plate(strut, edge, 0, 0, 0, 17, 172, 46)
    plate(strut, iron, 10, 0, 0, 7, 152, 34)
    for (let j = -5; j <= 5; j++) box(strut, steel, 14, j * 12, 0, 2, 1.2, 31)
    for (const z of [-20, 20]) box(strut, steel, 8, 1, z, 4, 162, 4)
  }
  hammerAndSickle(g, 0, 177, 117, 103, red, 96)
}

function face(g) {
  for (const s of sides) {
    plate(g, graphite, s * 83, 263, 111, 44, 208, 12)
    for (const y of [284, 298, 312]) {
      plate(g, steel, s * 86, y, 121, 46, 6, 8)
      beam(g, steel, vec(s * 65, y, 121), vec(s * 51, y - 16, 121), 6, 7)
      plate(g, 0x8c7c62, s * 51, (y + 161) / 2, 121, 5, y - 191, 6)
    }
    plate(g, carbon, s * 25, 281, 116, 43, 199, 8)
    for (const dx of [-19, 19]) plate(g, iron, s * 25 + dx, 282, 123, 4, 194, 10)
    for (let j = 0; j < 14; j++) {
      plate(g, iron, s * 25, 193 + j * 13.4, 124, 36, 7, 11).rotation.x = 0.38
      box(g, steel, s * 25, 196 + j * 13.4, 129, 34, 1, 2)
    }
    plate(g, iron, s * 52, 178, 123, 16, 24, 18)
    stud(g, s * 52, 178, 133, 4)
  }
  const ramp = local(g, 0, 106, 162)
  ramp.rotation.x = -0.48
  plate(ramp, carbon, 0, 0, 0, 135, 166, 43)
  plate(ramp, oxide, 0, 0, 22, 109, 157, 9)
  for (const s of sides) {
    plate(ramp, graphite, 61 * s, 0, 15, 12, 160, 20)
    plate(ramp, red, 44 * s, 0, 28, 15, 149, 7)
    for (let j = -3; j <= 3; j++) stud(ramp, 44 * s, j * 20, 32, 2.3, steel)
    plate(ramp, iron, s * 26, -29, 33, 7, 72, 11)
    plate(ramp, graphite, s * 10, -33, 31, 18, 53, 6)
    plate(ramp, oxide, s * 10, -33, 34, 14, 49, 2)
  }
  plate(ramp, iron, 0, 39, 30, 55, 61, 9)
  plate(ramp, oxide, 0, 39, 35, 49, 56, 4)
  star(ramp, 0, 39, 39, 20, 0, graphite)
  for (const y of [-65, 5]) plate(ramp, iron, 0, y, 34, 56, 6, 8)
  const roof = local(g, 0, 425, 57)
  roof.rotation.x = -Math.PI / 4
  plate(roof, carbon, 0, 0, 0, 215, 166, 16)
  for (const x of [-94, 94]) {
    plate(roof, edge, x, 0, 9, 29, 174, 14)
    plate(roof, graphite, x, 0, 17, 19, 147, 4)
    for (const y of [-65, 0, 65]) stud(roof, x, y, 20, 2)
  }
  for (const x of [-63, -21, 21, 63]) {
    plate(roof, oxide, x, 0, 13, 15, 147, 22)
    plate(roof, red, x, 0, 24, 14, 144, 3)
    for (const y of [-74, 74]) plate(roof, steel, x, y, 15, 15, 8, 22)
    for (const y of [-62, -33, 33, 62]) stud(roof, x, y, 26, 1.5)
  }
  for (const x of [-42, 0, 42])
    for (let i = -7; i <= 7; i++) {
      plate(roof, oxide, x, i * 8.6, 13, 27, 4.2, 10).rotation.x = 0.28
      box(roof, steel, x, i * 8.6 + 1, 18, 26, 0.8, 1)
    }
}

export function silo(g) {
  g.scale.setScalar(foundationScale('NAMISL', 600, 600))
  apron(g)
  for (const s of sides) {
    bevel(g, carbon, s * 57, 34, 0, 112, 331, 208, 112, 208, 4)
    plate(g, carbon, s * 104, 47, 0, 204, 21, 220)
    plate(g, iron, s * 104, 59, 0, 203, 5, 220)
  }
  bevel(g, graphite, 0, 354, 0, 230, 127, 207, 5, 207, 1)
  for (const yaw of [0, PI]) {
    const p = local(g, 0, 0, 0)
    p.rotation.y = yaw
    gable(p)
    const q = local(g, 0, 0, 0)
    q.rotation.y = yaw + PI / 2
    face(q)
  }
  plate(g, carbon, 0, 489, 0, 10, 12, 222)
  for (const z of [-82, 82]) plate(g, iron, 0, 484, z, 21, 14, 18)
  tube(g, iron, 48, 467, -92, 5, 35)
  tube(g, graphite, 48, 517, -92, 1.9, 84, 0.34, 10)
}
