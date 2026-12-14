// Rear closures, intakes and the crane race around the industrial halls.
import * as T from 'three'

// Reinstate the rear closures on the industrial halls in their authored
// Blender local frames. The garage entrance itself stays open.
import { PI, beam, box, group, sides, tube, vec } from '../../../engine/kit.js'
import {
  arch,
  bezel,
  blackened,
  brass,
  chrome,
  cobalt,
  gunmetal,
  hem,
  louver,
  pipe,
  ring,
  roll,
  serviceEnd,
  standingSeam,
  steelwork,
} from './shared.js'
{
  const g = group(709.13, 598.47, -0.0046)
  g.scale.set(1.011, 1.006, 1.011)
  serviceEnd(g, 166, 126, 75)
  for (const z of [-167, -94, -78, 2.9]) roll(g, 0x9ca9b9, 75, 70.35, 1, z, 0.86)
  roll(g, 0x666d77, 75, 64.7, 1, 3.2, 1.06)
  // Capped guides and a rubber sill separate the roll-up door from its frame.
  box(g, blackened, 0, 9, 4, 103, 4, 4)
  for (const s of sides) {
    box(g, gunmetal, 53 * s, 42, 6, 5, 69, 6)
    box(g, 0x939597, 51 * s, 42, 9.3, 1.3, 68, 1.2)
    for (let j = 0; j < 7; j++) tube(g, steelwork, 54 * s, 14 + j * 9, 9.4, 1.25, 1.4, 1, 6).rotation.x = PI / 2
  }
  for (let i = 0; i < 18; i++) box(g, 0x73777e, 0, 9.55 + i * 3.5, 4.1, 101, 0.73, 1.5).rotation.x = 0.26
  for (const [a, b] of [
    [3, 78],
    [95, 161],
  ]) {
    for (const k of [1, 2, 3, 5, 6, 7]) standingSeam(g, 75, 69, 1, (k * PI) / 8, -(a + b) / 2, b - a - 1)
    for (const s of sides) {
      // The central ridge is folded over a row of blue inspection panels.
      // Align each lip and tab to the circular barrel, not a horizontal plane.
      const tilt = -s * Math.asin(21 / 69),
        mid = -(a + b) / 2
      hem(g, 0xd4dde2, 16.3 * s, 149.5, mid, b - a, 0.91)
      hem(g, cobalt, 24.6 * s, 139.9, mid, b - a, 1.04)
      for (let i = 0; i < 3; i++) {
        const z = -a - ((i + 0.5) * (b - a)) / 3
        box(g, 0x263e69, 21 * s, 141.65, z, 9.6, 1.45, (b - a) / 3 - 1.6).rotation.z = tilt
        box(g, 0x5075a8, 21 * s, 142.4, z, 7.8, 0.46, (b - a) / 3 - 3.1).rotation.z = tilt
        box(g, 0xb6c1cb, 21 * s, 142.73, z + (b - a) / 6, 10.4, 1.2, 1.56).rotation.z = tilt
      }
      box(g, gunmetal, s * 71, 37, -(a + b) / 2, 4, 3, b - a)
      box(g, steelwork, s * 70, 74, -(a + b) / 2, 4, 2, b - a)
      for (let i = 0; i < 3; i++) {
        const z = -a - ((i + 0.5) * (b - a)) / 3
        for (const y of [40, 69]) box(g, cobalt, s * 69, y, z, 1.4, 1.6, (b - a) / 3 - 3)
        box(g, 0x778698, s * 69, 54, z, 1.3, 25, 1)
        box(g, steelwork, s * 73, 24, z + (b - a) / 6, 2.1, 31, 1.8).rotation.z = s * 0.27
        for (const y of [14, 33]) {
          const x = s * (74 - (y - 25) * 0.27)
          box(g, 0x838991, x, y, z, 1.1, 1.1, (b - a) / 3 - 1.6)
        }
      }
    }
  }
}
{
  const g = group(1166.75, 495.77, PI / 2)
  g.scale.setScalar(0.984)
  arch(g, gunmetal, 0, 48, -209, 84, 5, 0.73, true)
  serviceEnd(g, 214, 162, 52)
  roll(g, 0xbdc7cb, 48, 89.7, 0.73, 5.86, 1.03)
  roll(g, 0x687385, 48, 74.9, 0.73, 5.74, 0.91)
  for (const s of sides) {
    hem(g, 0xbac8d5, s * 19.8, 118.35, -116, 187, 0.79)
    hem(g, 0x354c74, s * 22.2, 115.9, -116, 187, 1.11)
    for (let i = 0; i < 6; i++) {
      const z = -45.1 - i * 29
      // Folded lower edge of the blue skylights and the top cover flange.
      const a = PI / 2 + s * 0.69
      hem(g, 0x788897, 91 * Math.cos(a), 48 + 91 * 0.73 * Math.sin(a), z, 23, 0.85)
      hem(g, 0xbecbd3, 91 * Math.cos(a), 48 + 91 * 0.73 * Math.sin(a) + 0.9, z, 22, 0.55)
    }
  }
  for (const z of [-18, -54, -90, -126, -162, -198]) {
    arch(g, gunmetal, 0, 48, z, 75, 4, 0.73)
    for (const s of sides) {
      bezel(g, steelwork, 0, 48, z + 2 * s, 79, 4, 0.73)
      box(g, gunmetal, 74 * s, 34, z, 5, 30, 6)
      box(g, 0x848382, 72 * s, 34, z, 2, 27, 3)
    }
  }
  for (const side of sides) {
    const wall = new T.Group()
    wall.position.set(74 * side, 0, 0)
    wall.rotation.y = (side * PI) / 2
    g.add(wall)
    for (let i = 0; i < 5; i++) {
      const x = (36 + i * 36) * side
      box(wall, 0x57595b, x, 34, 0, 31, 26, 2)
      louver(wall, x, 35, -1, 22, 14, 5)
    }
    box(g, 0xc0843d, 68 * side, 20, -90, 2, 1.6, 176)
    box(g, steelwork, 64 * side, 20, -90, 1.3, 1.9, 176)
  }
  // Interior deck, the raised edge of the opening and panel joints on the ramp.
  box(g, 0x615d58, 0, 19, -125, 143, 1, 154)
  for (let i = 0; i < 6; i++) box(g, 0x424240, 0, 19.65, -58 - i * 27, 127, 0.56, 1.35)
  for (let j = 0; j < 9; j++) {
    const x = -52 + j * 12
    box(g, 0xf7b63e, x, 21.14, -15, 6.4, 0.48, 48).rotation.y = 0.52
    if (j < 8) box(g, 0x35312b, x + 6, 21, -15, 4, 0.46, 48).rotation.y = 0.52
  }
  box(g, gunmetal, 0, 20.7, 13, 122, 1.1, 2.1)
  box(g, steelwork, 0, 21.1, 12, 120, 1, 1.1)
  for (const x of [-16, 16]) box(g, 0x515459, x, 11.44, 42.5, 1.2, 1.26, 62).rotation.x = 0.306
  for (const k of [1, 2, 3, 7, 8, 9])
    for (let i = 0; i < 6; i++) standingSeam(g, 48, 90, 0.73, (k * PI) / 10, -45 - i * 29, 25.5)
  for (const s of sides) {
    box(g, 0x6a6b69, s * 48, 11.4, 43, 1.9, 2, 63).rotation.x = 0.306
    box(g, 0x646e79, s * 95, 7, 5, 27, 6, 21)
    for (let j = 0; j < 8; j++) {
      const point = a => vec(s * (88 + 19 * (1 - Math.cos(a))), 47 - 39 * Math.sin(a), 6)
      beam(g, 0x9ca5ad, point((PI * j) / 16), point((PI * (j + 1)) / 16), 10, 16)
    }
    for (const y of [28, 34]) {
      const side = s * 94
      pipe(
        g,
        0x918060,
        [
          [side * 0.93, y, -34],
          [side, y, -43],
          [side, y, -194],
          [side * 0.93, y, -202],
        ],
        1.65,
      )
      for (let j = 0; j < 7; j++) tube(g, gunmetal, side, y, -49 - j * 23, 2.22, 2.1, 1, 8).rotation.x = PI / 2
    }
    for (let j = 0; j < 4; j++)
      for (const x of [13, 45]) {
        const z = 17 + j * 17
        tube(g, steelwork, s * x, 25.05 - 0.316 * z, z, 0.9, 1, 1, 6).rotation.x = 0.306
      }
  }
}
// The crane sits on a scalloped bearing race above a bolted foundation.
{
  const g = group(579.11, 597.99, PI / 4 - 0.629)
  g.scale.set(0.976, 1.035, 0.976)
  for (let i = 0; i < 20; i++) {
    const a = (PI * i) / 10
    box(g, blackened, 28.5 * Math.sin(a), 17, 28.5 * Math.cos(a), 4.6, 15, 4).rotation.y = a
    tube(g, steelwork, 30 * Math.sin(a), 27, 30 * Math.cos(a), 0.97, 1.5, 1, 6)
    box(g, i % 2 ? 0x3e6089 : 0x254375, 22.94 * Math.sin(a), 119.5, 22.94 * Math.cos(a), 5.36, 11, 1.21).rotation.y = a
  }
  for (const [y, r] of [
    [12, 29],
    [26, 31],
    [34, 28],
    [41, 25],
  ])
    ring(g, gunmetal, 0, y, 0, r, 1)
  for (const [y, r, paint] of [
    [39, 26, steelwork],
    [81, 21, 0x714825],
    [108, 22, brass],
    [113, 23, cobalt],
    [125, 23.3, 0x738eae],
    [128, 21, chrome],
    [132, 13, 0x778698],
  ])
    ring(g, paint, 0, y, 0, r, 0.76)
  for (const s of sides) {
    for (const x of [22, 79]) {
      tube(g, 0x78512e, x, 94, 11.4 * s, 5.6, 1.6, 1, 18).rotation.x = PI / 2
      tube(g, 0xd5973f, x, 94, 12.4 * s, 4.2, 1.4, 0.78, 12).rotation.x = PI / 2
      tube(g, 0x5c5144, x, 94, 13.2 * s, 1.82, 1.35, 1, 6).rotation.x = PI / 2
    }
    pipe(
      g,
      0xf1ba6d,
      [
        [22, 103.7, 7.8 * s],
        [81, 103.7, 7.8 * s],
      ],
      0.89,
      8,
    )
    pipe(
      g,
      0x79502c,
      [
        [22, 85.7, 7.8 * s],
        [81, 85.7, 7.8 * s],
      ],
      0.76,
      8,
    )
    for (let k = 0; k < 6; k++) {
      const x = 27 + k * 9.7
      for (const y of [87, 102]) tube(g, 0x80562e, x, y, s * 8.75, 1, 1.52, 1, 6).rotation.x = PI / 2
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = (PI * i) / 4
    for (const y of [50, 73]) box(g, 0x694925, 19.5 * Math.sin(a), y, 19.5 * Math.cos(a), 4.1, 2.1, 2.4).rotation.y = a
  }
  for (const y of [46, 49, 53]) ring(g, 0x775436, 83, y, 0, y === 46 ? 8 : 5.5, 0.7)
}
for (const [u, v] of [
  [908.87, 436.57],
  [995.13, 393.43],
]) {
  const g = group(u, v, -PI / 2)
  g.scale.y = 0.945
  // The intake faces -X in its own frame.
  const side = new T.Group()
  side.position.x = -37.6
  side.rotation.y = PI / 2
  g.add(side)
  for (const y of [34, 80]) louver(side, 0, y, 0, 35, 28, 8)
  for (const s of sides) box(side, cobalt, s * 23, 62, 0, 3, 98, 3)
}
{
  const g = group(713, 601)
  g.scale.y = 0.97
  for (const z of [-41, -116]) {
    const side = new T.Group()
    side.position.set(-191, 0, z)
    side.rotation.y = PI / 2
    g.add(side)
    for (const y of [36, 82]) louver(side, 0, y, 0, 33, 30, 9)
    for (const s of sides) box(side, cobalt, s * 24, 60, 0, 2, 96, 3)
    for (const r of [12, 22, 28]) ring(g, gunmetal, -109, 74, z, r, 0.57)
  }
}
