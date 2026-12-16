import * as T from 'three'
import { PI, box, part, sides, tube } from '../../engine/kit.js'
import { local, shared } from '../buildings/utilities/shared.js'
import { plate } from '../buildings/machinery.js'
import { bevel } from './parts.js'
import { stud } from './castings.js'

const black = 0x171719,
  graphite = 0x363639,
  iron = 0x65605b,
  silver = 0xd4cfc5,
  white = 0xe6ded0,
  red = 0xe01813,
  crimson = 0x99110f,
  gold = 0xd9a64a,
  brass = 0x956628

function wheels(g, s, offset, z, n, r) {
  const center = local(g, offset, 0, s * z)
  const span = (n - 1) * r * 2.08
  const y = r + 1.6
  plate(center, black, 0, y, 0, span + 2, 2 * y, 11.8)
  for (let i = 0; i < n; i++) {
    const x = span * (i / (n - 1) - 0.5)
    for (const [color, k, d, h] of [
      [black, 1.08, 0, 12],
      [graphite, 0.93, 6, 1],
      [silver, 0.79, 6.45, 0.75],
      [iron, 0.62, 6.9, 0.85],
      [silver, 0.47, 7.23, 1],
      [white, 0.28, 7.6, 0.64],
    ])
      tube(center, color, x, y, s * d, k * r, h, 1, 24).rotation.x = PI / 2
  }
  for (const d of sides) {
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 8 + PI / 16
      box(
        center,
        graphite,
        d * (span / 2 + Math.sin(a) * y),
        y + Math.cos(a) * y,
        0,
        2 * y * 0.18,
        1.28,
        13.4,
      ).rotation.z = -a * d
    }
    const count = Math.ceil(span / 3)
    for (let j = 0; j < count; j++)
      box(center, graphite, span * ((j + 0.5) / count - 0.5), y + d * (y - 0.52), 0, span / count - 0.23, 1.02, 13.4)
  }
}
function hopper(g) {
  const bin = local(g, -23, 0, 0)
  bevel(bin, 0x6a4d29, 0, 7, 0, 44, 12, 39, 48, 42, 3)
  bevel(bin, brass, 0, 17, 0, 49, 32, 44, 49, 44, 3)
  bevel(bin, gold, 0, 49, 0, 49, 3, 44, 43, 38, 3)
  for (const s of sides) {
    for (const y of [19, 47]) {
      plate(bin, gold, 0, y, 22 * s, 44, 3, 1.9)
      plate(bin, gold, 24 * s, y, 0, 2, 3, 39)
    }
    for (let j = -2; j <= 2; j++) {
      const x = j * 10.4
      plate(bin, gold, x, 33, 22.26 * s, 2.4, 29, 1.6)
      plate(bin, gold, 24.5 * s, 33, j * 9, 1.46, 30, 2.6)
      for (const y of [20, 46]) {
        stud(bin, x, y, 23.2 * s, 0.69, iron)
        stud(bin, 25.35 * s, y, j * 9, 0.74, silver)
      }
    }
    for (const k of sides) {
      plate(bin, 0xb38239, 23 * s, 33, 20.55 * k, 3.8, 29, 1.34).rotation.y = (s * k * PI) / 4
      for (const y of [19, 47]) stud(bin, 23.7 * s, y, 21.5 * k, 1.1, silver)
    }
  }
  for (let j = -2; j <= 2; j++) {
    const x = j * 10.4
    plate(bin, brass, x, 52, 0, 3.3, 1.7, 39)
    plate(bin, 0xe9bd63, x, 52.74, 0, 2.4, 0.74, 39)
    for (const k of sides) stud(bin, x, 53, 17.4 * k, 0.73, iron)
  }
  for (const s of sides) plate(bin, brass, 0, 52, 19 * s, 42, 1.2, 1.32)
}
function scoop(g) {
  const cheeks = shared('miner scoop', () => {
    const shape = new T.Shape(
      [
        [16, 15],
        [16, 34],
        [26, 34],
        [32, 26],
        [46, 14],
        [57, 10],
        [58, 6],
        [33, 6],
        [30, 12],
      ].map(p => new T.Vector2(...p)),
    )
    for (const [x, y, r] of [
      [22, 29, 2],
      [31, 22, 2],
      [38, 14, 2],
      [46, 10, 1.3],
    ]) {
      const hole = new T.Path()
      hole.absarc(x, y, r, 0, PI * 2, true)
      shape.holes.push(hole)
    }
    return new T.ExtrudeGeometry(shape, { depth: 3.1, bevelSize: 0.49, bevelThickness: 0.55, bevelSegments: 2 })
  })
  for (const s of sides) {
    part(g, cheeks, silver, 0, 0, s * 13 - 1.55)
    for (const [x, y] of [
      [19, 26],
      [26, 23],
      [33, 10],
      [51, 9],
    ])
      stud(g, x, y, 15.2 * s, 0.95, iron)
  }
  const ramp = local(g, 40, 15, 0)
  ramp.rotation.z = -0.49
  plate(ramp, black, 0, -1, 0, 38, 4, 23)
  for (let i = -5; i <= 5; i++) plate(ramp, graphite, i * 3.13, 1.4, 0, 2.92, 1.66, 21.4)
  for (const x of [-11, 0, 10]) {
    tube(ramp, x < 0 ? iron : red, x, 3, 0, 1.72, 22, 1, 20).rotation.x = PI / 2
    for (const k of sides) tube(ramp, iron, x, 3, k * 10, 2.2, 1.45, 1, 16).rotation.x = PI / 2
  }
}
export function miner(g) {
  for (const s of sides) {
    wheels(g, s, -4, 20, 4, 7)
    plate(g, crimson, 12, 24, s * 14, 22, 9, 4)
    for (const x of [5, 17]) stud(g, x, 24, 16 * s, 0.92, iron)
  }
  bevel(g, iron, -4, 14, 0, 61, 6, 32, 58, 32, 4)
  bevel(g, silver, 14, 24, 0, 24, 12, 29, 19, 24, 3)
  hopper(g)
  scoop(g)
  for (const s of sides) {
    plate(g, iron, 14, 32, 14.4 * s, 5.6, 6.2, 1.3)
    for (const k of sides) stud(g, 14, 32 + k * 1.72, 15.2 * s, 0.69, silver)
    for (const k of sides) plate(g, graphite, 26, 30 + k * 2, 6 * s, 2.1, 1.7, 10)
  }
  tube(g, graphite, 14, 37, 0, 9, 3)
  plate(g, red, 14, 43, 0, 18, 12, 18)
  plate(g, crimson, 14, 49, 0, 15, 1, 15)
  for (const s of sides) for (const d of sides) stud(g, 14 + s * 6, 49.5, d * 6, 0.75, iron)
  for (const [x, r, h, c] of [
    [24, 5.4, 3, iron],
    [26, 4.35, 2, black],
    [32, 3.2, 12, graphite],
    [38, 3.6, 2, black],
    [39, 2.7, 0.45, black],
  ])
    tube(g, c, x, 43, 0, r, h, 1, 24).rotation.z = PI / 2
}
export function lightTank(g) {
  bevel(g, iron, 0, 5, 0, 78, 11, 45, 91, 49, 5)
  bevel(g, silver, 0, 15, 0, 93, 9, 65, 75, 61, 5)
  plate(g, iron, -1, 24, 0, 68, 1.5, 39)
  for (const s of sides) {
    wheels(g, s, 0, 25, 7, 5.58)
    for (const x of [-41, 41]) {
      plate(g, white, x, 19, s * 23, 12.9, 1.61, 14.4).rotation.z = -0.73 * Math.sign(x)
      for (const k of sides) stud(g, x, 20, s * 23 + 5 * k, 0.81, iron)
    }
    for (const x of [-28, -12, 8, 26]) {
      plate(g, x === 8 ? 0x98928a : silver, x, 20, s * 29, 15.46, 10, 9.3)
      plate(g, iron, x, 24.7, s * 24, 13.72, 1.34, 6.83)
      for (const k of sides) stud(g, x + 5 * k, 17, s * 33.8, 0.66, iron)
      if (x !== 8) {
        plate(g, crimson, x, 22, s * 32, 13.7, 8, 6.3)
        plate(g, red, x, 25, s * 31.4, 13.88, 4.3, 8.63)
        plate(g, red, x, 23, s * 35, 12.83, 4, 1.45)
      } else for (let j = -1; j <= 1; j++) plate(g, graphite, x + j * 3, 25.7, s * 24, 1.61, 0.71, 5)
    }
    plate(g, silver, 40, 19, s * 9, 12.3, 1.9, 17.5).rotation.z = -0.73
    plate(g, white, 33, 24.4, s * 11, 7, 2.9, 7)
    plate(g, iron, 33, 26, s * 11, 4.1, 0.71, 3.1)
    plate(g, 0x98928a, -41, 19, s * 9, 13, 1.6, 17.54).rotation.z = 0.73
  }
  for (const d of sides) {
    for (const s of sides) {
      plate(g, iron, 41 * d, 19, 10 * s, 6.1, 2.5, 6.1).rotation.z = -0.73 * d
      plate(g, white, 41.66 * d, 20, 10 * s, 4.6, 1.77, 4.46).rotation.z = -0.73 * d
      stud(g, 42 * d, 20.78, 10 * s, 0.89, iron)
      plate(g, 0x998e7c, 40.44 * d, 19, 16.9 * s, 13.13, 2.4, 0.74).rotation.z = -0.73 * d
      for (const x of [-21, 16]) stud(g, x, 24.3, 18.75 * s, 0.86, iron)
    }
    plate(g, iron, 44.7 * d, 15.9, 0, 1.5, 1.14, 15)
  }
  tube(g, graphite, -3, 26, 0, 19, 2.7, 1, 32)
  bevel(g, red, -3, 27, 0, 48, 5, 34, 45, 35, 4)
  bevel(g, white, -3, 32, 0, 45, 10, 35, 36, 26, 4)
  plate(g, silver, -3, 42, 0, 34.4, 1.5, 22)
  plate(g, black, -3, 43, 0, 18, 2, 16)
  plate(g, graphite, -3, 44, 0, 15.7, 1.2, 14.4)
  for (const s of sides) {
    plate(g, iron, 6, 36, s * 16, 8, 4, 4)
    plate(g, graphite, 6, 36, s * 18, 5, 2, 0.8)
    plate(g, iron, -1, 35.6, s * 16, 1.1, 12, 1.2).rotation.x = -s * 0.39
    for (const d of sides) {
      stud(g, -3 + 6 * d, 44.8, s * 5.5, 0.75, 0x98928a)
      stud(g, -3 + 14 * d, 41.9, s * 10, 0.89, iron)
    }
  }
  for (const [x, r, l, c] of [
    [19, 6, 4, iron],
    [24, 4.53, 7, 0x404057],
    [41, 3.32, 31, 0x333345],
    [34, 3.84, 2, iron],
    [55, 3.84, 2, iron],
    [59, 3.96, 6, 0x393844],
    [62, 2.7, 0.6, black],
  ])
    tube(g, c, x, 35, 0, r, l, 1, 28).rotation.z = PI / 2
}
