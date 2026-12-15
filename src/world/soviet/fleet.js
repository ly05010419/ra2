import { PI, ball, box, createRandom, part, sides, tube } from '../../engine/kit.js'
import { local } from '../buildings/utilities/shared.js'
import { assembly, bevel, brass, coal, copper, drum, glass, iron, lamp, pale, red, star, wine, zinc } from './parts.js'
import { coil } from './power.js'

const armour = 0x897b62,
  field = 0x69604e,
  rubber = 0x252326
function tracks(g) {
  for (const s of sides) {
    const z = s * 25
    bevel(g, coal, 0, 1, z, 77, 6, 12, 89, 13, 3)
    bevel(g, coal, 0, 7, z, 89, 12, 13, 84, 12, 3)
    for (let i = 0; i < 18; i++) {
      const x = -38 + 4.5 * i
      box(g, iron, x, 1, z, 4, 1.2, 13)
      box(g, zinc, x, 17, z, 3.8, 1.1, 13)
    }
    for (let i = -3; i <= 3; i++) {
      const x = i * 11.6
      for (const [color, r, d] of [
        [iron, 5.6, 6.6],
        [0x78736a, 4.2, 7.3],
        [coal, 2, 7.9],
        [zinc, 1, 8.4],
      ])
        tube(g, color, x, 8, z + s * d, r, 1.3, 1, 12).rotation.x = PI / 2
    }
    for (let i = -2; i <= 2; i++) {
      const x = i * 16
      box(g, wine, x, 17, s * 31, 15.3, 8, 2.4)
      box(g, i === 1 ? wine : field, x, 21, z, 15.4, 4, 14)
      box(g, i === 1 ? pale : red, x, 23, z + s * 4, 15, 1.3, 4)
      box(g, zinc, x, 21, s * 32.1, 14.4, 1.2, 1.2)
      for (const k of sides) box(g, zinc, x + k * 5, 18, s * 32.3, 1.4, 1.4, 1)
    }
    for (const d of sides) {
      box(g, iron, d * 41, 15, z, 12, 5, 14).rotation.z = -0.66 * d
      box(g, red, d * 40, 18, z, 15, 2, 14).rotation.z = -0.66 * d
    }
    box(g, coal, 40, 18, s * 16, 6, 7, 9)
    box(g, lamp, 43, 19, s * 16, 1.3, 3, 5)
    box(g, coal, -31, 25, s * 19, 19, 4, 13)
    for (let j = 0; j < 6; j++) box(g, zinc, -38 + j * 2.9, 27, s * 19, 1.7, 1.5, 11)
    tube(g, iron, -40, 24, s * 12, 4, 11, 1, 12)
    tube(g, coal, -40, 30, s * 12, 3, 1, 1, 12)
  }
  bevel(g, iron, 0, 6, 0, 85, 11, 44, 92, 44, 6)
  bevel(g, armour, 0, 17, 0, 92, 9, 44, 67, 38, 7)
  box(g, field, 0, 26, 0, 62, 2, 33)
  for (let i = -2; i <= 2; i++) box(g, coal, -34, 26, i * 3, 11, 1.4, 1.8)
  box(g, iron, 39, 22, 0, 13, 2, 15).rotation.z = -0.6
  box(g, glass, 34, 26, 0, 4, 2, 11)
}

// Four separate track housings leave a gap either side of the centre hull.
function heavyHull(g) {
  bevel(g, coal, 0, 6, 0, 89, 13, 51, 98, 57, 9)
  bevel(g, field, 0, 18, 0, 98, 10, 57, 78, 50, 8)
  for (const s of sides) {
    for (const d of sides) {
      const truck = local(g, d * 26, 0, s * 31)
      bevel(truck, rubber, 0, 1.2, 0, 34, 8, 15, 47, 17, 3)
      bevel(truck, rubber, 0, 9, 0, 47, 11, 17, 43, 16, 3)
      for (let i = -4; i <= 4; i++) box(truck, iron, i * 4, 1, 0, 3.7, 1.2, 16)
      for (const x of [-14, 0, 14]) {
        for (const [color, r, z] of [
          [iron, 6.6, 8.5],
          [armour, 5.1, 9.3],
          [coal, 3, 9.9],
          [zinc, 1.5, 10.5],
        ])
          tube(truck, color, x, 9, s * z, r, 1.3, 1, 12).rotation.x = PI / 2
      }
      bevel(truck, wine, 0, 15, 0, 47, 9, 19, 42, 18, 3)
      bevel(truck, red, 0, 24, 0, 43, 4, 19, 36, 16, 3)
      for (const x of [-13, 0, 13]) {
        box(truck, field, x, 21, s * 9.5, 11.8, 7, 2)
        box(truck, zinc, x, 24.5, s * 10, 10, 0.9, 1)
        for (const k of sides) box(truck, pale, x + 4 * k, 22, s * 10.6, 1, 1, 1)
      }
      box(truck, iron, d * 21, 15, 0, 16, 3, 18).rotation.z = -0.87 * d
      for (let j = 0; j < 4; j++) box(truck, zinc, d * (17 + j * 3), 21 - j * 3.4, 0, 1.4, 2, 17).rotation.z = -0.87 * d
      if (d < 0) {
        box(truck, coal, -6, 29, 0, 21, 2, 14)
        for (let i = -3; i <= 3; i++) box(truck, zinc, -6 + i * 2.7, 30, 0, 1.4, 1.1, 13)
      } else {
        box(truck, iron, 14, 28, 0, 8, 5, 12)
        box(truck, lamp, 18.3, 29, 0, 1.4, 3, 8)
        for (const i of [-4, 0, 4]) box(truck, iron, 19, 29, i, 0.7, 4, 0.8)
      }
    }
    box(g, iron, 43, 16, s * 13, 23, 5, 25).rotation.z = -0.58
    box(g, red, 43, 18, s * 14, 22, 4, 9).rotation.z = -0.58
    box(g, coal, 52, 10, s * 13, 5, 6, 25)
    box(g, zinc, 54, 10, s * 13, 2, 2, 23)
    for (const k of sides) tube(g, iron, -42, 27, s * 15 + k * 4, 3.3, 10, 1, 12)
  }
  box(g, glass, 34, 28, 0, 6, 3, 14)
  for (let i = -3; i <= 3; i++) box(g, iron, -34, 28, i * 3, 11, 1.3, 1.6)
}

function tank(g, twin, angle) {
  if (twin) heavyHull(g)
  else tracks(g)
  const t = local(g, twin ? -2 : 1, twin ? 28 : 26, 0)
  t.rotation.y = angle
  drum(
    t,
    0,
    0,
    [
      [coal, 2, 22, 5],
      [zinc, 5, 21, 3],
    ],
    16,
  )
  if (twin) {
    bevel(t, iron, -3, 4, 0, 60, 8, 54, 62, 54, 8)
    bevel(t, 0x776a58, -3, 12, 0, 62, 14, 54, 48, 41, 9)
    bevel(t, armour, -3, 26, 0, 48, 2, 41, 44, 37, 8)
    for (const s of sides) {
      const pod = local(t, -10, 0, s * 26)
      bevel(pod, iron, 0, 14, 0, 37, 8, 14, 36, 15, 3)
      bevel(pod, wine, 0, 22, 0, 36, 9, 15, 32, 14, 3)
      box(pod, red, 0, 31, 0, 29, 2, 13)
      for (let j = -2; j <= 2; j++) box(pod, iron, j * 5, 32, 0, 2, 1.1, 11)
      box(pod, coal, 17, 25, 0, 3, 12, 14)
      for (const z of [-3, 3])
        for (const y of [22, 28]) {
          tube(pod, zinc, 19, y, z, 2.6, 1.5, 1, 10).rotation.z = PI / 2
          tube(pod, coal, 20, y, z, 1.8, 1, 1, 10).rotation.z = PI / 2
        }
      star(pod, -1, 23, s * 8, 6, s > 0 ? 0 : PI, brass)
      box(t, red, 10, 28, s * 13, 17, 1.7, 5)
    }
    box(t, iron, -25, 19, 0, 14, 17, 32)
    for (let j = -3; j <= 3; j++) box(t, coal, -33, 19, j * 4, 2, 10, 2)
  } else {
    bevel(t, wine, -2, 4, 0, 51, 6, 39, 54, 43, 9)
    bevel(t, 0x857a66, -1, 10, 0, 55, 10, 43, 42, 32, 10)
    bevel(t, armour, -1, 20, 0, 42, 2, 32, 38, 28, 7)
    for (const s of sides) {
      box(t, red, -5, 13, s * 20, 30, 10, 5).rotation.x = -s * 0.28
      box(t, coal, -19, 16, s * 16, 15, 9, 9)
      box(t, field, -19, 21, s * 16, 16, 2, 10)
      box(t, red, 6, 22, s * 11, 18, 1, 4)
      for (const x of [-13, 0, 13]) box(t, pale, x, 14, s * 22, 1.2, 2.1, 1.5)
      star(t, 0, 14, s * 23, 5, s > 0 ? 0 : PI, brass)
    }
    box(t, iron, -26, 14, 0, 6, 10, 23)
    for (let i = -2; i <= 2; i++) box(t, zinc, -29, 14, i * 4, 1, 7, 1.7)
  }
  for (const s of twin ? sides : [0]) {
    const z = s * 9.5
    bevel(t, iron, 24, 7, z, 16, 14, 15, 11, 13, 3)
    for (const [color, x, r, length] of [
      [field, 35, 4.7, 15],
      [coal, 43, 4, 3],
      [iron, 56, 2.8, 26],
      [zinc, 63, 3.1, 3],
      [iron, 69, 4.1, 9],
      [coal, 74, 2.9, 1],
    ])
      tube(t, color, x, 14, z, r, length, 1, 12).rotation.z = PI / 2
  }
  const h = twin ? 28 : 22
  drum(
    t,
    -9,
    -6,
    [
      [iron, h, 8, 3],
      [zinc, h + 2, 7, 2],
      [field, h + 4, 6, 2],
    ],
    12,
  )
  box(t, glass, -5, h + 5, -6, 3, 2, 7)
  star(t, 6, h + 0.3, 2, 8, 0, red).rotation.x = -PI / 2
  tube(t, coal, -13, h + 9, 9, 0.65, 19, 1, 6)
  tube(t, brass, -13, h + 19, 9, 1, 2, 1, 6)
}

function induction(g) {
  tracks(g)
  bevel(g, wine, -5, 26, 0, 60, 8, 45, 54, 40, 6)
  bevel(g, red, 22, 26, 0, 25, 13, 32, 14, 26)
  box(g, glass, 31, 34, 0, 2, 6, 22).rotation.z = 0.39
  for (const s of sides) {
    tube(g, copper, -7, 33, s * 17, 6, 45, 1, 16).rotation.z = PI / 2
    for (let j = -2; j <= 2; j++) tube(g, iron, -7 + 9 * j, 33, s * 17, 7, 2, 1, 16).rotation.z = PI / 2
  }
  const tower = local(g, -9, 31, 0)
  tower.scale.set(0.85, 0.37, 0.85)
  coil(tower)
}

function miner(g) {
  tracks(g)
  bevel(g, red, 26, 25, 0, 31, 22, 48, 23, 44)
  box(g, glass, 39, 39, 0, 2, 10, 38).rotation.z = 0.18
  box(g, pale, 26, 48, 0, 27, 3, 46)
  box(g, iron, 43, 15, 0, 5, 9, 48)
  for (let i = -3; i <= 3; i++) box(g, brass, 46, 15, 6 * i, 1, 8, 3).rotation.x = 0.4
  for (const s of sides) {
    box(g, glass, 25, 39, s * 23, 16, 10, 1.5)
    box(g, brass, -16, 38, s * 26, 54, 18, 3)
    for (let j = -2; j <= 2; j++) box(g, iron, -16 + j * 12, 38, s * 28, 2.6, 20, 3)
  }
  box(g, iron, -16, 34, 0, 52, 12, 50)
  box(g, armour, -42, 41, 0, 5, 18, 50)
  const random = createRandom(711)
  const ore = [0xaa7125, 0xe1b455, 0xb18a42, 0x725743]
  for (let i = 0; i < 96; i++) {
    const x = random() * 42 - 21,
      z = random() * 41 - 20
    const h = 50 - (x * x + z * z) * 0.015 + random() * 5
    part(g, ball, ore[i % 4], x - 16, h, z, 4, 4, 5).rotation.y = i * 1.41
  }
  box(g, iron, 49, 12, 0, 8, 16, 67).rotation.z = 0.28
  for (let i = -5; i <= 5; i++) box(g, brass, 54, 6, i * 6, 10, 3, 4).rotation.z = -0.22
  for (const s of sides) box(g, field, 46, 16, s * 32, 19, 8, 5).rotation.z = -0.49
}
const poses = [
  [915, 837, -0.04, 1.08, g => tank(g, true, 0.23)],
  [1145, 720, 0.06, 1.09, g => tank(g, true, 0.31)],
  [1370, 596, 0, 0.98, g => tank(g, false, 0.15)],
  [980, 742, -0.08, 0.94, g => tank(g, false, -0.13)],
  [1205, 629, -0.05, 0.96, induction],
  [778, 176, PI / 2, 0.87, miner],
  [842, 207, PI / 2, 0.87, miner],
]
poses.forEach(([u, v, yaw, scale, build], i) => {
  const g = assembly(52 + i, '车辆 ' + (i + 1), u, v, yaw, build)
  g.scale.setScalar(scale)
  g.position.y = 0.48 - 0.4 * scale
  g.userData.tank = build !== miner
  g.userData.radius = Math.ceil((i < 2 ? 47 : 40) * scale)
})
