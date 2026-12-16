import { foundationScale } from '../buildings/footprints.js'
import * as T from 'three'
import { PI, box, part, sides, tube } from '../../engine/kit.js'
import { shared } from '../buildings/utilities/shared.js'
import { bevel } from './parts.js'
import { cupola } from './cupola.js'
import { local, plate, drum, radial, ring, stud, fasteners, elbow } from './energy/shared.js'

const brass = 0xa77835,
  gold = 0xf6b633,
  red = 0xe2130d,
  trim = 0xc08f73,
  copper = 0x8e6750,
  stone = 0x695047,
  black = 0x251f1e,
  iron = 0x423734
const tip = new T.SphereGeometry(1, 20, 16)
function pin(g, tall) {
  bevel(g, iron, 0, 0, 0, 37, 14, 37, 36, 36, 2)
  drum(g, black, 16, 14, 22)
  if (tall) {
    drum(g, black, 14, 21, 62)
    drum(g, brass, 16, 36, 47)
    drum(g, gold, 13, 57, 62)
    part(g, tip, gold, 0, 76, 0, 9, 9, 9)
    drum(g, iron, 9, 62, 70)
    tube(g, gold, 0, 111, 0, 4.7, 62, 0.42, 16)
    part(g, tip, gold, 0, 143, 0, 5, 5, 5)
  } else {
    tube(g, brass, 0, 35, 0, 7, 28, 0.46, 16)
    part(g, tip, gold, 0, 50, 0, 6, 6, 6)
  }
}
function post(g, tall) {
  bevel(g, stone, 0, 17, 0, 60, 313, 60, 57, 57, 3)
  for (const [y, c, w] of [
    [91, trim, 67],
    [166, copper, 61],
    [248, red, 64],
    [321, trim, 60],
  ]) {
    bevel(g, c, 0, y, 0, w, 13, w, w, w, 2)
    for (const s of sides) {
      stud(g, 23 * s, y + 6, w / 2, 2, brass)
      stud(g, w / 2, y + 6, 23 * s, 2, brass)
    }
  }
  for (const s of sides) {
    box(g, brass, s * 22, 179, 30, 3, 150, 3)
    box(g, copper, s * 24, 287, 29, 4, 63, 4)
    box(g, copper, 29, 287, s * 24, 4, 63, 4)
    plate(g, iron, s * 27, 52, 30, 7, 63, 7)
    plate(g, iron, 30, 52, s * 27, 7, 63, 7)
    box(g, brass, 30, 179, s * 22, 3, 150, 3)
  }
  pin(local(g, 0, 334, 0), tall)
}
function wing(g) {
  box(g, iron, 0, 48, 282, 592, 73, 54)
  box(g, stone, 0, 168, 282, 582, 162, 36)
  for (const y of [41, 79, 162, 242, 271]) plate(g, y < 80 ? iron : trim, 0, y, 303, 584, 11, 15)
  for (let j = -4; j <= 4; j++) {
    const x = j * 64
    for (const y of [125, 203]) {
      plate(g, brass, x, y, 301, 51, 67, 7)
      plate(g, black, x, y, 305, 42, 56, 6)
      for (const s of sides) box(g, 0x765333, x + s * 8, y, 308, 12, 39, 2)
      box(g, iron, x, y, 310, 4, 52, 5)
      for (const h of [-23, 23]) box(g, copper, x, y + h, 311, 34, 2, 2)
    }
    plate(g, copper, x + 31, 174, 303, 9, 142, 8)
    for (const y of [88, 167, 241]) plate(g, brass, x + 31, y, 307, 18, 16, 11)
    if (Math.abs(j) > 1) {
      plate(g, iron, x, 52, 317, 15, 66, 21)
      plate(g, copper, x, 50, 327, 16, 6, 6)
      plate(g, stone, x, 81, 317, 20, 9, 23)
    }
  }
  plate(g, stone, 0, 259, 291, 597, 24, 28)
  plate(g, trim, 0, 272, 291, 583, 7, 30)
  for (const s of sides) post(local(g, 146 * s, 0, 300), false)
  for (const x of [-93, 93]) plate(g, brass, x, 173, 307, 12, 143, 9)
  for (let i = 0; i < 8; i++) {
    const h = 77 - 8.5 * i
    plate(g, trim, 0, 17 + h / 2, 335 + 10 * i, 87, h, 10.5)
  }
  plate(g, trim, 0, 88, 319, 87, 12, 27)
  for (const h of [26, 54, 76]) plate(g, copper, 0, h, 310, 596, 4, 8)
  plate(g, black, 0, 96, 311, 74, 16, 11)
  for (const s of sides) {
    const guard = local(g, 73 * s, 17, 348)
    plate(guard, iron, 0, 2, 0, 61, 5, 83)
    bevel(guard, red, 0, 5, 0, 54, 49, 71, 32, 38, 5)
    for (const t of sides) for (const y of [16, 49]) stud(guard, t * 13, y, y > 30 ? 22 : 34, 2.4)
  }
  for (const x of [-226, 226]) {
    plate(g, iron, x, 255, 248, 53, 4, 37)
    for (let i = -4; i <= 4; i++) box(g, copper, x + i * 5, 258, 248, 2, 3, 31)
  }
}
function canopy(g, y, r) {
  drum(g, black, r - 6, y - 11, y)
  ring(g, copper, 0, y - 6, 0, r - 4, 2)
  drum(g, red, r, y - 4, y + 11)
  ring(g, red, 0, y + 11, 0, r - 1, 2.2)
  fasteners(g, y + 11, r - 10, 32, 2.1)
  radial(g, 16, 0, p => stud(p, 0, y + 3, r, 1.9, copper))
}
function arcade(g) {
  const arched = shared('lab arch', () => {
    const shape = new T.Shape()
    shape.moveTo(-14, -31)
    shape.lineTo(14, -31)
    shape.lineTo(14, 19)
    shape.absarc(0, 19, 14, 0, PI, false)
    shape.closePath()
    return new T.ExtrudeGeometry(shape, { depth: 4, bevelSize: 1, bevelThickness: 1, bevelSegments: 2 })
  })
  part(g, arched, brass, 0, 553, 95, 1.2, 1.11, 1)
  part(g, arched, 0xffeb87, 0, 553, 99, 0.91, 0.94, 1)
  plate(g, brass, 0, 553, 105, 29, 4, 4)
  plate(g, brass, 0, 553, 105, 2, 58, 3)
  const column = local(g, 0, 0, 0)
  column.rotation.y = PI / 8
  for (const [a, b, r, c] of [
    [505, 517, 15, iron],
    [517, 579, 9, brass],
    [578, 586, 11, iron],
  ])
    drum(local(column, 0, 0, 111), c, r, a, b)
  elbow(
    column,
    [
      [0, 581, 111],
      [0, 591, 111],
      [0, 598, 104],
      [0, 598, 88],
    ],
    8,
    iron,
  )
}
export function laboratory(g) {
  g.scale.setScalar(foundationScale('NATECH', 824, 824))
  bevel(g, 0xc0ad95, 0, -2, 0, 824, 19, 824, 824, 824, 97)
  box(g, iron, 0, 131, 0, 557, 225, 557)
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) plate(g, stone, i * 63, 248, j * 63, 62, 12, 62)
  radial(g, 4, 0, p => {
    wing(p)
    post(local(p, 300, 0, 300), true)
  })
  drum(g, stone, 201, 253, 344)
  radial(g, 12, PI / 4, p => stud(p, 0, 292, 201, 6, gold))
  drum(g, brass, 204, 262, 272)
  upperStoreys(local(g, 0, 19, 0))
}
function upperStoreys(g) {
  canopy(g, 321, 226)
  drum(g, iron, 178, 333, 481)
  drum(g, copper, 184, 333, 351)
  radial(g, 12, PI / 4, p => {
    plate(p, stone, 0, 390, 173, 54, 104, 26)
    plate(p, brass, 0, 399, 188, 42, 55, 7)
    for (const s of sides) for (const t of sides) stud(p, 17 * s, 399 + t * 22, 192, 2, trim)
    for (const s of sides) plate(p, brass, s * 23, 396, 194, 3, 60, 4)
    for (const y of [353, 437]) plate(p, y > 400 ? trim : copper, 0, y, 180, 59, 19, 34)
  })
  canopy(g, 478, 180)
  drum(g, copper, 137, 489, 506)
  drum(g, 0x71542f, 96, 504, 604)
  radial(g, 8, PI / 4, arcade)
  drum(g, brass, 98, 596, 613)
  canopy(g, 615, 104)
  drum(g, gold, 78, 625, 639)
  drum(g, brass, 56, 638, 695)
  radial(g, 16, 0, p => {
    const shaft = local(p, 0, 0, 57)
    drum(shaft, iron, 6, 638, 692)
    drum(shaft, black, 8, 639, 644)
    drum(shaft, copper, 7, 681, 687)
  })
  const roof = local(g, 0, 691, 0)
  roof.scale.set(4.3, 4.15, 4.3)
  const shell = local(roof, 0, -88, 0)
  cupola(shell)
}
