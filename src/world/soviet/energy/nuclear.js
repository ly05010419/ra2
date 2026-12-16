import { foundationScale } from '../../buildings/footprints.js'
import * as T from 'three'
import { PI, box, part, sides, tube, vec } from '../../../engine/kit.js'
import {
  local,
  lathe,
  drum,
  plate,
  radial,
  steel,
  silver,
  iron,
  gun,
  black,
  ring,
  stud,
  fasteners,
  rod,
  elbow,
  flange,
  brass,
} from './shared.js'
const brick = 0xab5338,
  green = 0x44b911,
  limestone = 0xcebaa0
function tower(g) {
  tube(g, limestone, 0, 12, 0, 258, 37, 0.993, 8).rotation.y = PI / 8
  tube(g, black, 0, 76, 0, 150, 96, 1.04, 48)
  radial(g, 20, 0, p => {
    plate(p, 0x91857a, 0, 77, 184, 23, 127, 69).rotation.x = -0.48
    stud(p, 0, 31, 223, 5)
  })
  radial(g, 8, PI / 8, p => {
    plate(p, steel, 0, 11, 237, 3, 33, 5)
    stud(p, 0, 32, 226, 4)
  })
  const course = [
    [125, 191],
    [148, 180],
    [173, 170],
    [202, 159],
    [239, 145],
    [274, 134],
    [311, 125],
    [346, 122],
    [380, 123],
    [414, 126],
    [444, 135],
  ]
  const curve = new T.SplineCurve(course.map(([y, r]) => new T.Vector2(r, y))).getPoints(48)
  const wall = curve.map(v => v.toArray())
  lathe(g, brick, wall, 96)
  lathe(g, brick, wall.map(([r, y]) => [r - 15, y]).reverse(), 96)
  drum(g, black, 177, 113, 125)
  const bar = new T.TubeGeometry(new T.CatmullRomCurve3(wall.map(([r, y]) => vec(0, y, r + 3))), 36, 5.4, 8)
  radial(g, 8, 0, p => {
    part(p, bar, brass, 0, 0, 0)
    for (const [z, y] of [
      [191, 125],
      [135, 429],
    ]) {
      plate(p, brass, 0, y, z, 13, 39, 13)
      stud(p, 0, y, z + 6, 3)
    }
  })
  for (const [r, y] of [
    [191, 123],
    [134, 418],
  ]) {
    lathe(
      g,
      brass,
      [
        [r - 6, y - 9],
        [r + 4, y - 9],
        [r + 5, y + 9],
        [r - 6, y + 9],
      ],
      80,
    )
    for (const t of sides) ring(g, iron, 0, y + 9 * t, 0, r + 4, 1.7)
    radial(g, 32, PI / 32, p => stud(p, 0, y, r + 5, 3.8))
  }
  lathe(
    g,
    chromeRim,
    [
      [130, 428],
      [139, 431],
      [140, 443],
      [137, 449],
      [121, 449],
      [118, 446],
      [118, 440],
      [122, 437],
    ],
    96,
  )
  fasteners(g, 449, 129, 20, 3.6)
  radial(g, 4, 0, p => {
    elbow(
      p,
      [
        [0, 414, 137],
        [0, 448, 140],
        [0, 456, 131],
        [0, 455, 109],
        [0, 424, 99],
      ],
      4,
      steel,
    )
  })
  radial(g, 2, PI / 2, p => {
    tube(p, iron, 31, 451, 127, 11, 7)
    tube(p, 0xff1602, 31, 461, 127, 8, 16)
    stud(p, 31, 469, 127, 8, 0xff1602)
  })
}
const chromeRim = 0xd4c4b3
function hut(g) {
  tube(g, brick, 0, 86, 0, 81, 141, 0.92, 32)
  drum(g, steel, 84, 153, 167)
  drum(g, brass, 82, 144, 157)
  drum(g, gun, 62, 167, 184)
  flange(g, 0, 199, 0, 42)
  fasteners(g, 185, 51, 14, 4)
  radial(g, 10, 0, p => (plate(p, steel, 0, 175, 65, 11, 27, 19).rotation.x = -0.68))
  plate(g, steel, 0, 52, 81, 57, 71, 14)
  box(g, black, 0, 52, 89, 46, 57, 7)
  for (let i = -3; i <= 3; i++) box(g, iron, i * 6, 52, 95, 3, 56, 4)
  for (let i = -5; i <= 5; i++) box(g, steel, i * 6, 21, 117, 4, 4, 44)
  plate(g, iron, 0, 110, 78, 27, 27, 10)
  plate(g, 0xff9f00, 0, 110, 86, 16, 16, 9)
  for (const s of sides) {
    const support = local(g, 0, 0, 0)
    support.rotation.y = s * 0.75
    plate(support, green, 0, 89, 78, 31, 130, 15)
    for (let i = 0; i < 4; i++) plate(support, silver, 0, 43 + 32 * i, 86, 34, 10, 3).rotation.z = 0.39
    tube(g, limestone, s * 129, 12, 77, 68, 25, 1, 8)
    flange(g, 128 * s, 35, 77, 36)
    elbow(
      g,
      [
        [64 * s, 102, 4],
        [114 * s, 103, 7],
        [129 * s, 101, 47],
        [129 * s, 91, 73],
        [129 * s, 33, 77],
      ],
      19,
      steel,
    )
    drum(local(g, s * 128, 0, 77), iron, 24, 46, 86)
    for (let i = 0; i < 5; i++) box(g, brass, s * 128, 56 + i * 5, 101, 12, 3, 4)
  }
}
export function nuclear(g) {
  g.scale.setScalar(foundationScale('NANRCT', 1281, 1298))
  tube(g, limestone, 0, 8, 0, 352, 29, 1, 12)
  plate(g, limestone, -8, 7, -342, 233, 26, 247)
  drum(g, iron, 198, 21, 31)
  drum(g, brick, 187, 31, 166)
  drum(g, brass, 189, 166, 177)
  for (const y of [177, 205]) {
    drum(g, green, 185, y, y + 21)
    drum(g, iron, 184, y + 21, y + 28)
    radial(g, 10, 0, p => plate(p, 0xecc524, 0, y + 11, 184, 19, 10, 5))
  }
  drum(g, steel, 164, 232, 248)
  fasteners(g, 248, 154, 26, 4)
  radial(g, 16, PI / 16, p => {
    plate(p, brass, 0, 240, 164, 18, 15, 5)
    stud(p, 0, 240, 167, 3)
  })
  drum(g, green, 136, 246, 268)
  drum(g, iron, 50, 268, 274)
  fasteners(g, 274, 41, 12, 3)
  drum(g, green, 24, 274, 278)
  ring(g, 0x93ed23, 0, 268, 0, 129, 2)
  g.userData.vents = []
  for (const [x, z] of [
    [-400, 286],
    [400, 286],
    [-16, -531],
  ]) {
    const stack = local(g, x, 0, z)
    tower(stack)
    g.userData.vents.push(stack.localToWorld(vec(0, 456, 0)).toArray())
    const turn = local(g, 0, 0, 0)
    turn.rotation.y = Math.atan2(x, z)
    const length = Math.hypot(x, z)
    elbow(
      turn,
      [
        [0, 240, 94],
        [0, 291, 105],
        [0, 341, 157],
        [0, 350, 231],
        [0, 284, length - 204],
        [0, 245, length - 128],
      ],
      27,
    )
    flange(turn, 0, 243, length - 140, 49, [0, 0.36, -1])
    flange(turn, 0, 266, 96, 34, [0, 1, 0.21], brass)
  }
  for (const s of sides) {
    const pivot = local(g, 0, 0, 0)
    pivot.rotation.y = (s * PI) / 2
    for (const z of [-293, 293]) plate(pivot, limestone, 0, 6, z, 398, 27, 178)
    flange(pivot, 0, 266, 114, 32, [0, 1, 0.28], brass)
    const pod = local(pivot, 0, 0, 328)
    drum(pod, brick, 90, 16, 135)
    drum(pod, steel, 94, 135, 150)
    fasteners(pod, 150, 76, 12, 4)
    flange(pod, 0, 156, 0, 40)
    elbow(
      pivot,
      [
        [0, 245, 101],
        [0, 320, 154],
        [0, 347, 217],
        [0, 325, 296],
        [0, 267, 328],
        [0, 159, 328],
      ],
      26,
    )
  }
  plate(g, limestone, 0, 8, 361, 322, 27, 186)
  hut(local(g, 0, 0, 355))
  flange(g, 0, 266, 95, 34, [0, 1, 0.36], brass)
  elbow(
    g,
    [
      [0, 251, 81],
      [0, 298, 111],
      [0, 329, 206],
      [0, 311, 320],
      [0, 256, 355],
      [0, 204, 355],
    ],
    27,
  )
  for (const s of sides) rod(g, iron, vec(s * 45, 96, 171), vec(s * 45, 96, 301), 15)
}
