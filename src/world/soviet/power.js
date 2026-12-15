import * as T from 'three'
import { PI, beam, box, part, tube, vec } from '../../engine/kit.js'
import { lathe, local } from '../buildings/utilities/shared.js'
import { pipe, ring } from '../buildings/architecture/shared.js'
import { assembly, brass, coal, copper, drum, iron, lamp, pale, red, wine, zinc } from './parts.js'

const ball = new T.SphereGeometry(1, 24, 16)
export function coil(g) {
  drum(g, 0, 0, [
    [coal, 3, 19, 6],
    [red, 10, 18, 10, 0.78],
    [zinc, 16, 15, 3],
    [iron, 42, 9, 54],
    [copper, 68, 11, 7],
    [pale, 73, 13, 4],
    [coal, 77, 9, 6],
  ])
  for (let j = 0; j < 7; j++) {
    const y = 20 + j * 6.6
    tube(g, 0x679cb8, 0, y, 0, 10, 5)
    ring(g, j % 2 ? 0x6885a1 : 0xb9cbd8, 0, y + 1, 0, 12 + j * 0.8, 2.3)
    ring(g, iron, 0, y - 1, 0, 11 + j * 0.8, 1.4)
  }
  part(g, ball, 0xafdeff, 0, 88, 0, 14, 14, 14)
  ring(g, zinc, 0, 88, 0, 14, 1.2)
  tube(g, brass, 0, 102, 0, 3, 5, 0.65)
}

function tower(g) {
  drum(
    g,
    0,
    0,
    [
      [iron, 2, 43, 5],
      [zinc, 6, 40, 4],
      [wine, 12, 39, 9, 0.78],
      [red, 18, 31, 5],
      [coal, 21, 28, 3],
      [pale, 23, 26, 2],
      [iron, 30, 22, 12, 0.8],
    ],
    12,
  )
  for (let j = 0; j < 8; j++) {
    const p = local(g, 0, 0, 0)
    p.rotation.y = (j * PI) / 4
    tube(p, coal, 0, 9, 34, 2, 2, 1, 6)
    beam(p, j % 2 ? red : iron, vec(0, 10, 36), vec(0, 39, 13), 6, 7)
    box(p, brass, 0, 17, 31, 6, 3, 3)
  }
  const neck = local(g, 0, 32, 0)
  neck.scale.set(0.96, 1.12, 0.96)
  coil(neck)
}

function reactor(g) {
  drum(g, 0, 0, [
    [coal, 3, 75, 6],
    [zinc, 9, 73, 7, 0.94],
    [iron, 19, 66, 15, 0.94],
    [wine, 30, 62, 7],
    [red, 44, 61, 23, 0.81],
    [iron, 58, 51, 6],
    [zinc, 63, 52, 4],
    [coal, 68, 48, 8],
    [copper, 76, 45, 9, 0.85],
    [lamp, 86, 37, 14],
    [iron, 97, 43, 9],
    [red, 104, 46, 6],
    [iron, 111, 42, 9, 0.9],
  ])
  // Spun cooling jacket with a recessed open throat.
  const profile = [
    [39, 114],
    [37, 122],
    [35, 132],
    [35, 142],
    [37, 152],
    [41, 164],
    [45, 172],
  ]
  lathe(g, 0xb7b6ab, profile, 48)
  lathe(g, wine, [
    [35, 173],
    [29, 157],
    [25, 146],
  ])
  tube(g, coal, 0, 145, 0, 26, 3)
  tube(g, lamp, 0, 147, 0, 16, 2)
  ring(g, red, 0, 166, 0, 42, 4)
  ring(g, iron, 0, 172, 0, 43, 4)
  ring(g, pale, 0, 174, 0, 40, 2.4)
  ring(g, brass, 0, 171, 0, 36, 1.5)
  for (const y of [15, 30, 60, 74, 95, 111]) ring(g, iron, 0, y, 0, y < 40 ? 64 : y < 70 ? 51 : 43, 2)
  for (let j = 0; j < 24; j++) {
    const p = local(g, 0, 0, 0)
    p.rotation.y = (PI * j) / 12
    box(p, j % 2 ? zinc : iron, 0, 86, 38, 3, 23, 5)
    box(p, iron, 0, 21, 65, 5, 15, 4)
    for (let i = 1; i < profile.length; i++) {
      const [r, y] = profile[i - 1],
        [r2, y2] = profile[i]
      beam(p, j % 3 ? zinc : iron, vec(0, y, r), vec(0, y2, r2), j % 3 ? 1.15 : 2.6, 2)
    }
    tube(p, iron, 0, 175, 43, 1.25, 2, 1, 6)
    if (j % 4) continue
    const pod = local(p, 0, 0, 58)
    drum(
      pod,
      0,
      0,
      [
        [coal, 17, 15, 19],
        [iron, 33, 14, 14],
        [red, 49, 14, 18, 0.84],
        [zinc, 61, 13, 6],
        [iron, 68, 10, 9],
        [red, 73, 11, 4],
      ],
      12,
    )
    pipe(
      p,
      copper,
      [
        [0, 70, 58],
        [0, 85, 58],
        [0, 100, 45],
        [0, 102, 36],
      ],
      5.8,
    )
    for (const y of [37, 44, 60, 80]) ring(pod, y === 80 ? pale : iron, 0, y, 0, y > 71 ? 6 : 14, 1.4)
    for (let i = -2; i <= 2; i++) box(pod, coal, 0, 35 + i * 3, 14, 9, 1.5, 2)
  }
}

assembly(48, '能源站 · 磁能反应炉一号', 365, 757, 0, reactor)
assembly(50, '能源站 · 磁能反应炉二号', 790, 919, 0, reactor)
for (const [i, [x, y]] of [
  [70, 582],
  [1320, 448],
  [1440, 390],
  [1498, 642],
  [558, 842],
].entries())
  assembly(68 + i, '能源站 · 磁能塔', x, y, 0, tower)
