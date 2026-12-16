import * as T from 'three'
import { PI, part, sides, tube, vec } from '../../engine/kit.js'
import { local, shared } from '../buildings/utilities/shared.js'
import { plate, drum } from '../buildings/machinery.js'
import { bevel, iron, coal, zinc } from './parts.js'
import { stud, steel, silver, rod, fasteners } from './castings.js'

const red = 0xe81a12,
  oxide = 0x9d180e,
  gold = 0xf6bf22
function profile(g, c, outline, d, z, edge = 0.46) {
  const geo = shared('yard casting/' + [outline, d, edge], () => {
    const shape = new T.Shape(outline.map(p => new T.Vector2(...p)))
    return new T.ExtrudeGeometry(shape, { depth: d, bevelSize: edge, bevelThickness: edge, bevelSegments: 2 })
  })
  part(g, geo, c, 0, 0, z - d / 2)
}
function axle(g, x, y, w, r, c) {
  tube(g, c, x, y, 0, r, w, 1, 32).rotation.x = PI / 2
  for (const s of sides) {
    for (const [k, d, col] of [
      [1, 0, c],
      [0.65, 1, iron],
      [0.45, 2, r > 8.5 ? red : steel],
    ]) {
      tube(g, col, x, y, s * (w / 2 + d), k * r, 1.3, 1, 32).rotation.x = PI / 2
    }
  }
}
function pedestal(g) {
  bevel(g, iron, 0, 7, 0, 57, 38, 53, 53, 51, 2)
  bevel(g, steel, 0, 44, 0, 57, 4, 54, 57, 54, 2)
  for (const s of sides) {
    const f = local(g, 0, 0, 0)
    f.rotation.y = (s * PI) / 2
    plate(f, coal, 0, 24, 27, 45, 28, 2)
    for (const k of sides) {
      plate(f, iron, k * 21, 10, 26, 13, 7, 18)
      tube(f, steel, k * 21, 15, 30, 3, 4, 1, 6)
      plate(f, zinc, k * 23, 28, 26, 3, 33, 4)
      for (const y of [20, 39, 46]) stud(f, k * 22, y, 28, 1)
      stud(f, 25, 48, k * 23, 1.3)
    }
    for (const x of [-15, 0, 15]) {
      plate(f, iron, x, 23, 29, 14.7, 18, 3)
      profile(
        f,
        gold,
        [
          [x - 5.3, 18],
          [x + 5.3, 18],
          [x, 28],
        ],
        0.6,
        31,
        0.1,
      )
    }
    plate(f, iron, -5, 37, 29, 31, 9, 13)
    for (const x of [-17, 7]) stud(f, x, 37, 36, 0.87)
    plate(f, coal, 27, 25, 0, 2, 31, 37)
    for (const k of sides) {
      plate(f, iron, 29, 25, k * 10, 3, 31, 16)
      for (const y of [14, 36]) stud(f, 31, y, k * 10, 1.1)
      tube(f, zinc, 29, 12, k * 19, 3.8, 5, 1, 16).rotation.z = PI / 2
    }
  }
  drum(g, gold, 25, 48, 50.5)
  drum(g, steel, 23.8, 50.5, 51.25)
  drum(g, iron, 22, 50, 54)
  fasteners(g, 54, 20, 16, 0.91)
  for (const s of sides) {
    const bracket = local(g, 0, 0, s * 19)
    profile(
      bracket,
      0x736e68,
      [
        [-22, 54],
        [-22, 64],
        [-15, 68],
        [-11, 74],
        [-9, 91],
        [-5, 96],
        [7, 96],
        [13, 90],
        [17, 58],
        [11, 54],
      ],
      7,
      0,
    )
    for (const [x, y] of [
      [-18, 57],
      [-17, 63],
      [-5, 93],
      [6, 93],
      [12, 60],
    ]) {
      tube(bracket, iron, x, y, s * 4, 1.4, 0.62, 1, 10).rotation.x = PI / 2
      stud(bracket, x, y, s * 4.32, 0.93, steel)
    }
  }
  for (const s of sides) {
    for (const h of [61, 84]) {
      const x = h === 61 ? -12 : 2
      tube(g, coal, x, h, 12 * s, h === 61 ? 5 : 9, 4, 1, 36).rotation.x = PI / 2
      tube(g, steel, x, h, 10 * s, h === 61 ? 4.7 : 8, 1, 1, 36).rotation.x = PI / 2
    }
    for (const x of [-23, -4, 23]) stud(g, x, 48, 26 * s, 0.82, iron)
    plate(g, 0xab792f, 9, 28, 30.7 * s, 8, 12, 1)
    for (const k of sides) stud(g, 9, 28 + k * 4, 31.4 * s, 0.65, iron)
  }
  axle(g, -12, 60, 31, 4, steel)
  axle(g, 2, 84, 47, 9, steel)
}
function link(g, a, b, width, h, d) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1])
  const node = local(g, ...a, 0)
  node.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0])
  const outline = [
    [0, -width],
    [length * 0.73, -h - 0.75],
    [length, -h],
    [length, h],
    [length * 0.73, h + 0.75],
    [0, width],
  ]
  profile(node, oxide, outline, d, 0)
  const seam = local(node, 0, -width, 0)
  seam.rotation.z = Math.atan2(width - h, length)
  plate(seam, 0x641a17, length * 0.46, -0.6, 0, length * 0.77, 1.3, 1.15)
  for (const u of [0.18, 0.71]) {
    plate(seam, oxide, u * length, -0.71, 0, 0.4, 1.3, d)
    for (const sign of sides) stud(seam, u * length + 1.8, -1, sign * (d / 2 - 2), 0.55, steel)
  }
  for (const k of sides) for (const x of [0.24, 0.76]) stud(seam, x * length, -0.94, k * d * 0.33, 0.67, iron)
  for (const s of sides) {
    profile(node, red, outline, 1.2, s * (d / 2 + 0.92))
    for (let j = 0; j < 4; j++) {
      const x = 8 + ((length - 16) * j) / 3
      const w = width + ((h - width) * x) / length
      for (const y of [-w + 1.6, w - 1.6]) stud(node, x, y, s * (d / 2 + 1.45), 0.58, oxide)
    }
    for (const x of [length * 0.18, length * 0.75])
      plate(node, oxide, x, 0, s * (d / 2 + 2), 0.45, (h + width) * 0.91, 0.37)
  }
}
function claw(g) {
  const wrist = local(g, -86, 62, 0)
  wrist.rotation.y = -0.44
  wrist.scale.y = 1.09
  plate(wrist, red, 0, 3, 0, 16, 16, 11)
  plate(wrist, red, 0, 2, 6, 6, 13, 3)
  for (const y of [-2, 6]) stud(wrist, 0, y, 8, 0.95, oxide)
  for (const s of sides) {
    const finger = local(wrist, 0, 0, 0)
    if (s < 0) finger.rotation.y = PI
    profile(
      finger,
      red,
      [
        [4, 2],
        [9, 1],
        [15, -5],
        [18, -9],
        [20.4, -14],
        [21, -19],
        [20, -24],
        [17, -30],
        [6, -40],
        [8, -30],
        [10, -26],
        [12, -20],
        [11, -15],
        [8, -11],
        [2, -7],
      ],
      8,
      0,
      0.7,
    )
    for (const face of sides) {
      profile(
        finger,
        oxide,
        [
          [3, -6],
          [10, -10],
          [13, -16],
          [13, -22],
          [10, -28],
          [7, -37],
          [8, -30],
          [12, -21],
          [11, -15],
          [8, -11],
        ],
        0.4,
        4.6 * face,
        0.08,
      )
      for (const [x, y] of [
        [9, -4],
        [17, -13],
        [18, -20],
        [14, -28],
      ])
        stud(finger, x, y, 4.7 * face, 0.64, oxide)
      for (const [x, y, r] of [
        [14, -11, 0.14],
        [14, -27, -0.63],
      ])
        plate(finger, oxide, x, y, 4.64 * face, 8, 0.52, 0.25).rotation.z = r
    }
    axle(finger, 6, -3, 11, 3.6, red)
  }
  axle(wrist, 0, 10, 15, 5, red)
}
export function salvageArm(g) {
  pedestal(g)
  const a = [2, 84],
    b = [-40, 146],
    c = [-86, 73]
  link(g, a, b, 12, 8, 15)
  const knuckle = [-59, 126]
  link(g, b, knuckle, 7.9, 7.4, 11)
  link(g, knuckle, c, 7.6, 5.2, 10)
  for (const s of sides) {
    for (const x of [-12, 4]) stud(g, x, 61, 23 * s, 1.2)
    const z = s * 7.7
    rod(g, oxide, vec(-49, 132, z), vec(-61, 115, z), 2.7)
    rod(g, silver, vec(-50, 132, z), vec(-57, 122, z), 1.25)
    for (const [x, y] of [
      [-51, 131],
      [-58, 120],
      [-65, 109],
    ]) {
      tube(g, red, x, y, z, 2.4, 3, 1, 20).rotation.x = PI / 2
      stud(g, x, y, z + 1.6 * s, 1.4)
    }
    plate(g, red, -85, 74, s * 6, 11, 12, 3).rotation.z = -0.49
  }
  axle(g, ...b, 21, 8.5, red)
  axle(g, ...c, 15, 4, red)
  for (const s of sides) {
    plate(g, red, -58, 125, s * 7.1, 9.1, 8.2, 1.45).rotation.z = -0.55
    stud(g, -58, 125, s * 7.9, 1.2, steel)
    tube(g, oxide, -40, 146, s * 10.4, 7.3, 1.5, 1, 32).rotation.x = PI / 2
    for (const dx of [-5, 5]) stud(g, -40 + dx, 146, s * 11.2, 0.72, steel)
  }
  claw(g)
}
