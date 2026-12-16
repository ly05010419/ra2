import * as T from 'three'
import { PI, box, part, sides, tube, vec } from '../../engine/kit.js'
import { lathe, local, shared } from '../buildings/utilities/shared.js'
import { drum, plate, radial } from '../buildings/machinery.js'
import { ring } from '../buildings/architecture/shared.js'
import { bevel } from './parts.js'

export const red = 0xec3431,
  oxide = 0x9d201f,
  stone = 0xcabda9,
  edge = 0xf2e5cd,
  roofSteel = 0xbfc6d1,
  roofShade = 0xb7bfcd,
  steel = 0x949baa,
  iron = 0x555761,
  dark = 0x272731,
  brass = 0xc99657,
  gold = 0xffce68,
  bright = 0xdde3ef
const head = new T.SphereGeometry(1, 10, 6)
export function bolt(g, x, y, z, r = 3, c = steel) {
  part(g, head, c, x, y, z, r, r, r)
}
// Sheet-metal housings are extruded across the depth of a bay.
export function casting(g, c, z, d, points, b = 1.6) {
  const geo = shared('factory/' + [d, b, ...points].join('/'), () => {
    const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
    return new T.ExtrudeGeometry(shape, { depth: d - 2 * b, bevelThickness: b, bevelSize: b, bevelSegments: 2 })
  })
  part(g, geo, c, 0, 0, z - d / 2 + b)
}
function bend(g, points, r) {
  const geo = shared('works-bend/' + [r, ...points].join('/'), () => {
    const path = new T.CatmullRomCurve3(points.map(p => vec(...p)))
    return new T.TubeGeometry(path, 32, r, 24)
  })
  part(g, geo, steel, 0, 0, 0)
}
export function slats(g, x, y, z, w, h, yaw, n = 5) {
  const p = local(g, x, y, z)
  p.rotation.y = yaw
  box(p, dark, 0, 0, 0, w, h, 7)
  for (const s of sides) {
    box(p, iron, s * w * 0.5, 0, 4, 5, h + 6, 7)
    box(p, iron, 0, s * h * 0.5, 4, w, 5, 7)
  }
  for (let i = 0; i < n; i++) box(p, iron, 0, h * ((i + 0.5) / n - 0.5), 4, w - 6, 3, 7).rotation.x = 0.39
}
export function compressor(g) {
  const shoe = local(g, 5, 0, 35)
  // Drive shoe, recessed cooling slots and the silver return at the foot.
  casting(shoe, red, 0, 137, [
    [-376, 46],
    [-376, 73],
    [-345, 88],
    [-320, 119],
    [-252, 119],
    [-252, 46],
  ])
  for (const s of sides) {
    plate(shoe, iron, -301, 51, s * 69, 102, 12, 8)
    plate(shoe, oxide, -246, 82, s * 64, 22, 70, 10)
    for (const z of [22, 52]) bolt(shoe, -378, 60, s * z, 2.7, edge)
    bolt(shoe, -332, 105, s * 53, 3.8, edge)
  }
  const vent = local(shoe, -361, 82, 0)
  vent.rotation.z = -1.09
  slats(vent, 0, 0, 0, 78, 23, -PI / 2, 3)
  plate(vent, oxide, -7, 14, 0, 9, 6, 91)
  casting(
    shoe,
    steel,
    0,
    45,
    [
      [-315, 120],
      [-315, 157],
      [-301, 171],
      [-243, 171],
      [-243, 120],
    ],
    4,
  )

  // Bolted red uprights and folded cap.
  const upright = local(g, 1, 23, 0)
  plate(g, iron, -186, 185, 0, 95, 278, 95)
  plate(g, steel, -218, 164, 0, 54, 123, 86)
  plate(g, iron, -249, 183, 0, 6, 125, 56)
  for (const z of [-44, 44]) plate(g, red, -246, 210, z, 12, 93, 15)
  plate(g, bright, -253, 248, 0, 3, 3, 70)
  plate(upright, red, -232, 270, 0, 42, 95, 96)
  plate(upright, red, -256, 234, 0, 9, 9, 85)
  for (const s of sides) {
    plate(upright, red, -205, 234, s * 44, 81, 172, 26)
    for (const y of [170, 274]) {
      bolt(upright, -230, y, s * 57, 10, iron)
      bolt(upright, -230, y, s * 61, 6, steel)
    }
    for (const y of [246, 285]) bolt(upright, -254, y, s * 26, 3.2, iron)
  }
  casting(
    upright,
    red,
    0,
    120,
    [
      [-266, 289],
      [-263, 318],
      [-239, 345],
      [-193, 345],
      [-169, 326],
      [-169, 289],
    ],
    2.5,
  )
  for (const s of sides) {
    casting(upright, oxide, s * 62, 10, [
      [-249, 291],
      [-249, 316],
      [-231, 337],
      [-195, 337],
      [-176, 318],
      [-176, 291],
    ])
    bolt(upright, -266, 305, s * 44, 3, edge)
    tube(upright, iron, -212, 310, s * 70, 21, 17).rotation.x = PI / 2
  }
  bend(
    upright,
    [
      [-212, 310, 68],
      [-212, 310, 88],
      [-212, 306, 102],
      [-212, 294, 112],
      [-212, 267, 114],
      [-213, 218, 114],
    ],
    14,
  )
  for (const z of [-55, 55]) {
    plate(upright, oxide, -231, 180, z, 26, 70, 7)
    bolt(upright, -233, 167, z * 1.12, 6)
  }
  const tank = local(g, -212, 0, 114)
  drum(tank, iron, 54, 46, 74, 0.91)
  drum(tank, steel, 48, 74, 112)
  drum(tank, brass, 45, 111, 222)
  lathe(tank, brass, [
    [45, 220],
    [45, 226],
    [42, 235],
    [33, 245],
    [22, 250],
    [18, 250],
  ])
  for (const y of [111, 219, 229]) ring(tank, gold, 0, y, 0, y === 229 ? 44 : 45, 2)
  for (const y of [76, 108, 249, 258, 268]) drum(tank, y === 76 ? steel : iron, y < 130 ? 50 : 20, y - 4, y + 4)
  for (const y of [253, 269]) ring(tank, bright, 0, y, 0, 20, 1.8)
  plate(tank, iron, -45, 162, 0, 14, 71, 29)
  plate(tank, dark, -53, 162, 0, 6, 61, 19)
  plate(tank, 0xff9503, -57, 162, 0, 5, 52, 15)
  plate(tank, 0xffff18, -60, 162, 0, 3, 42, 6)
  plate(tank, iron, -49, 88, 0, 20, 22, 23)
  bolt(tank, -60, 89, 0, 4)
  for (const s of sides) {
    tube(tank, steel, 0, 153, s * 48, 20, 19).rotation.x = PI / 2
    tube(tank, iron, 0, 153, s * 55, 17, 7).rotation.x = PI / 2
  }
  bend(
    g,
    [
      [-212, 153, 155],
      [-212, 153, 176],
      [-212, 145, 192],
      [-212, 123, 197],
      [-212, 73, 197],
    ],
    14,
  )
  tube(g, iron, -212, 110, 197, 18, 8)
  plate(g, stone, -212, 76, 197, 39, 62, 40)
  plate(g, stone, -196, 57, 152, 123, 24, 76)
  tube(g, steel, -259, 176, 5, 8, 88).rotation.x = PI / 2
  for (const z of [-38, 43]) {
    tube(g, iron, -259, 176, z, 11, 8).rotation.x = PI / 2
    plate(g, iron, -251, 176, z, 23, 19, 10)
  }
  for (const z of [-42, 42]) {
    plate(g, steel, -245, 143, z, 6, 56, 6)
    for (const y of [246, 284]) bolt(upright, -254, y + 5, z, 4, iron)
  }
  for (const z of [-15, 15]) {
    plate(shoe, bright, -316, 136, z, 3, 33, 3)
    plate(shoe, bright, -308, 163, z, 3, 20, 3).rotation.z = -0.78
    plate(shoe, bright, -282, 174, z, 44, 2, 3)
  }
}
export function intake(g) {
  plate(g, iron, 0, 136, 0, 100, 205, 118)
  slats(g, 51, 140, 0, 93, 123, PI / 2, 10)
  plate(g, steel, 0, 230, 0, 125, 33, 125)
  casting(g, red, 0, 103, [
    [-54, 242],
    [-54, 275],
    [10, 364],
    [39, 364],
    [39, 243],
  ])
  plate(g, red, -57, 258, 0, 7, 33, 103)
  const face = local(g, -23, 319, 0)
  face.rotation.z = -0.624
  box(face, dark, 0, 0, 0, 7, 105, 100)
  for (const z of [-46, 0, 46]) {
    plate(face, red, -9, 0, z, 15, 113, 9)
    bolt(g, -61, 259, z * 0.85, z === 0 ? 5 : 3.3)
  }
  for (let i = -2; i <= 2; i++) {
    box(face, iron, -7, 20 * i, 0, 17, 5, 86).rotation.z = 0.73
    box(face, steel, -13, 20 * i - 5, 0, 3, 2, 85)
  }
  for (const s of sides) plate(face, red, -5, 54 * s, 0, 18, 8, 102)
  for (const s of sides) plate(g, iron, 0, 247, 56 * s, 78, 22, 12)
}
function cupola(g) {
  const profile = [
    [30, 518],
    [43, 526],
    [54, 544],
    [58, 564],
    [54, 584],
    [44, 600],
    [28, 613],
    [13, 625],
    [6, 642],
  ]
  const path = new T.SplineCurve(profile.map(([r, y]) => new T.Vector2(r, y))).getPoints(40)
  lathe(
    g,
    gold,
    path.map(v => v.toArray()),
    96,
  )
  const seam = new T.TubeGeometry(new T.CatmullRomCurve3(path.map(v => vec(0, v.y, v.x))), 40, 1.65, 8)
  radial(g, 10, -0.78, p => part(p, seam, brass, 0, 0, 0))
  drum(g, brass, 17, 620, 646, 0.3)
  ring(g, gold, 0, 622, 0, 17, 2)
  bolt(g, 0, 651, 0, 12, gold)
  const cross = local(g, 0, 0, 0)
  cross.rotation.y = 1.48
  plate(cross, gold, 0, 694, 0, 9, 75, 9)
  for (const [w, y, a] of [
    [22, 717, 0],
    [44, 702, 0],
    [35, 678, -0.31],
  ])
    plate(cross, gold, 0, y, 0, w, 9, 10).rotation.z = a
}
export function belfry(g) {
  bevel(g, stone, 0, 45, 0, 294, 275, 239, 271, 229, 13)
  for (const y of [317, 345]) bevel(g, stone, 0, y, 0, 253, 26, 204, 248, 198)
  for (const [y, c, w, h, d] of [
    [397, 0x897968, 161, 77, 121],
    [371, oxide, 163, 13, 123],
    [438, steel, 174, 16, 136],
  ])
    bevel(g, c, 0, y, 0, w, h, d, w, d)
  for (const s of sides) for (const t of sides) plate(g, iron, s * 73, 395, t * 54, 20, 80, 20)
  slats(g, 0, 388, 62, 23, 37, 0, 4)
  for (let i = -1; i <= 1; i++) plate(g, oxide, 0, 388 + i * 8, 70, 14, 4, 4).rotation.z = 0.28
  tube(g, iron, 0, 462, 0, 69, 32, 1, 8)
  radial(g, 8, PI / 8, p => {
    slats(p, 0, 462, 65, 41, 26, 0, 5)
    plate(p, stone, -25, 462, 64, 13, 34, 14)
    tube(p, steel, 0, 488, 60, 2, 2, 1, 6)
  })
  tube(g, stone, 0, 482, 0, 78, 10, 1, 8)
  tube(g, edge, 0, 487, 0, 77, 2, 1, 8)
  drum(g, iron, 41, 487, 521)
  for (const y of [489, 518]) ring(g, steel, 0, y, 0, 41, 2)
  for (const y of [312, 343, 367]) bevel(g, y === 367 ? edge : 0xa08f7e, 0, y, 0, 254, 3, 207, 254, 207)
  for (const x of [-66, 66]) {
    plate(g, iron, x, 171, -116, 116, 227, 12)
    slats(g, x, 194, -124, 86, 120, PI, 12)
    for (const z of [-52, 52]) plate(g, steel, x + z, 170, -123, 7, 244, 10)
    for (const y of [88, 101]) plate(g, oxide, x, y, -124, 95, 9, 10)
  }
  cupola(g)
}
export function boiler(g) {
  for (const [y, h, c] of [
    [45, 43, stone],
    [88, 20, red],
    [108, 23, stone],
  ])
    bevel(g, c, 0, y, 0, 193, h, 154, 193, 154, 6)
  slats(g, -98, 80, -28, 59, 57, -PI / 2, 7)
  slats(g, 32, 71, 77, 64, 33, 0, 4)
  for (const s of sides) for (const t of sides) tube(g, iron, s * 81, 134, t * 63, 8, 7, 1, 8)
  tube(g, iron, 0, 177, 0, 78, 95, 1, 12)
  slats(g, 0, 176, 75, 56, 66, 0)
  for (const [y, r, h, c, k] of [
    [218, 82, 8, oxide, 1],
    [231, 88, 20, steel, 1],
    [249, 88, 16, steel, 0.79],
    [259, 69, 5, iron, 1],
  ])
    tube(g, c, 0, y, 0, r, h, k, 12)
  radial(g, 12, PI / 12, p => bolt(p, 0, 231, 85, 2.5, edge))
  for (let i = 0; i < 12; i++) {
    const a = (PI * i) / 6
    plate(g, steel, 78 * Math.sin(a), 175, 78 * Math.cos(a), 2, 84, 2)
  }
  drum(g, iron, 41, 260, 280)
  ring(g, steel, 0, 277, 0, 40, 3)
  plate(g, brass, -55, 142, 54, 23, 13, 7).rotation.y = -0.79
  plate(g, steel, 4, 170, 103, 63, 92, 42)
  plate(g, iron, -28, 173, 104, 10, 75, 41)
  plate(g, 0xff9503, -35, 173, 104, 7, 63, 32)
  plate(g, 0xffff18, -39, 173, 104, 3, 51, 19)
  bend(
    g,
    [
      [-44, 131, 93],
      [-44, 160, 93],
      [-44, 167, 108],
      [-44, 167, 173],
    ],
    8,
  )
  plate(g, stone, 0, 85, -97, 97, 86, 63)
  plate(g, red, 0, 98, -97, 98, 19, 64)
  plate(g, iron, -40, 112, 96, 23, 49, 26)
  const flue = local(g, 73, -9, -24)
  drum(flue, steel, 27, 124, 609)
  lathe(flue, steel, [
    [27, 607],
    [29, 611],
    [29, 635],
    [26, 638],
    [17, 638],
    [15, 635],
    [15, 608],
  ])
  drum(flue, dark, 16, 613, 615)
  for (const y of [377, 448, 517, 602, 611, 634]) ring(flue, y === 517 ? gold : bright, 0, y, 0, 27, 2)
  drum(flue, brass, 31, 507, 516)
  for (const s of sides) {
    bend(
      flue,
      [
        [0, 481, 0],
        [0, 481, s * 34],
        [0, 472, s * 66],
        [0, 449, s * 83],
        [0, 422, s * 86],
        [0, 254, s * 86],
        [-9, 230, s * 86],
        [-36, 222, s * 86],
        [-76, 222, s * 86],
        [-89, 209, s * 86],
        [-89, 116, s * 86],
      ],
      19,
    )
    tube(flue, iron, -89, 139, s * 86, 25, 22)
    tube(flue, brass, -89, 149, s * 86, 24, 7)
    for (const y of [400, 407, 414]) tube(flue, y === 400 ? gold : iron, 0, y, s * 86, 24, 6)
  }
  bend(
    g,
    [
      [0, 274, 0],
      [0, 312, 0],
      [11, 332, -3],
      [38, 342, -13],
      [76, 342, -24],
    ],
    29,
  )
  drum(g, brass, 32, 307, 315)
  bend(
    flue,
    [
      [0, 411, 0],
      [-66, 411, 0],
      [-93, 411, -8],
      [-95, 411, -50],
      [-69, 398, -74],
      [-16, 389, -85],
    ],
    26,
  )
  for (const y of [411, 349])
    for (const x of [-21, -38, -54]) {
      const z = y === 411 ? 0 : -x * 0.34
      tube(flue, iron, x, y, z, 32, 8).rotation.z = PI / 2
      tube(flue, steel, x - 3, y, z, 34, 6).rotation.z = PI / 2
    }
}
