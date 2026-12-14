// Refinery stacks, hall, service chest and ore hopper.
import * as T from 'three'

// Fit the tapered refinery stacks in their original Blender frames.
// The bands rotate with their own stacks during assembly registration.
import { PI, ball, beam, box, group, part, sides, tube, vec } from '../../../engine/kit.js'
import {
  arch,
  bezel,
  blackened,
  chrome,
  cobalt,
  crate,
  enamel,
  gunmetal,
  hem,
  pipe,
  rib,
  ring,
  roof,
  section,
  steelwork,
} from './shared.js'
for (const [u, v, suffix] of [
  [570, 233, ''],
  [644, 195, '.001'],
]) {
  const g = group(u, v)
  g.userData.asset = '精炼厂 · 排气塔' + suffix
  g.scale.y = 1.135 * 0.976
  for (const [y, r, color, size] of [
    [12, 42.4, blackened, 1.3],
    [15, 42, steelwork, 0.78],
    [29, 43.6, gunmetal, 1.15],
    [34, 43.4, 0x979fa6, 0.81],
    [52, 45.4, gunmetal, 1.1],
    [66, 32.8, cobalt, 1.18],
    [72, 32.1, 0x354c78, 1.24],
    [74, 30, steelwork, 0.79],
    [96, 21, gunmetal, 0.89],
    [108, 18.3, gunmetal, 0.8],
    [119, 18.4, gunmetal, 0.83],
    [130, 18.6, steelwork, 0.68],
    [141, 19.2, 0x647787, 0.78],
  ]) {
    ring(g, color, 0, y, 0, r, size)
  }
  for (let i = 0; i < 20; i++) {
    const a = (i * PI) / 10,
      s = Math.sin(a),
      c = Math.cos(a)
    box(g, 0x373a3d, 41.9 * s, 42.5, 41.9 * c, 8.85, 13, 1.33).rotation.y = a
    box(g, 0x777d81, 42.7 * s, 42.5, 42.7 * c, 5.38, 11.8, 1.21).rotation.y = a
    beam(g, 0x707982, vec(45.75 * s, 52.4, 45.75 * c), vec(32.4 * s, 66, 32.4 * c), 0.84)
    if (i % 2 === 0) beam(g, 0x3b414a, vec(29 * s, 74, 29 * c), vec(20.3 * s, 95.7, 20.3 * c), 1.38)
  }
  const top = group(u - 1, v + 2)
  top.userData.asset = '精炼厂 · 顶冠' + suffix
  top.scale.y = 0.976
  ring(top, 0xe3e6e5, 0, 175.8, 0, 11.86, 0.74)
  ring(top, 0x8995a0, 0, 168.6, 0, 18.9, 0.76)
}

// Refinery. Its local +Z axis runs from the exhaust towers through the
// ore hopper to the twin steel ramps already present in the Blender dock.
{
  const g = group(686, 252, PI / 2),
    h = 21,
    r = 86,
    q = 0.894
  box(g, 0x57534c, 0, 2.4, -59, 194, 5, 199)
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++) box(g, 0x686459, (i - 2) * 38.6, 5, -59 + (j - 2) * 39.6, 37.9, 1, 38.8)
  roof(g, h, r, q, 70, 2, 8, [0xa4aeb9, 0x939fae, 0xa0abb5], [0xd5d9dc, 0xcad3dc, 0xd1d8dd])
  // Split the roof flashing at the ventilated ridge. The outside edge
  // has a rolled aluminium return, the side by the stacks a wider clamp.
  for (const s of sides) {
    const width = s > 0 ? 3.9 : 6.4
    const band = section('halfRib' + s, () => new T.CylinderGeometry(1, 1, 1, 40, 1, true, s > 0 ? 0 : -PI / 2, PI / 2))
    const lip = section('halfBead' + s, () => new T.TorusGeometry(r + 1.6, 0.59, 8, 40, PI / 2))
    const end = section('halfEnd' + s, () => new T.RingGeometry(r - 1.6, r + 1.68, 40, 1, s > 0 ? 0 : PI / 2, PI / 2))
    for (const z of [-70, -35, 0]) {
      part(g, band, s > 0 ? 0xdce1df : 0x414953, 0, h, z, r + 1.5, width, (r + 1.5) * q).rotation.x = -PI / 2
      for (const k of sides) {
        const edge = z + (k * width) / 2
        part(g, end, s > 0 ? 0xb7c3d2 : steelwork, 0, h, edge, 1, q, 1)
        part(g, lip, s > 0 ? 0xd2d8d9 : 0x8c99a3, 0, h, edge, 1, q, 1).rotation.y = s > 0 ? 0 : PI
      }
    }
  }
  bezel(g, gunmetal, 0, h, 3.6, r, 10, q)
  bezel(g, cobalt, 0, h, 3.9, r - 6, 5, q)
  bezel(g, steelwork, 0, h, 4.2, r - 7, 1, q)
  for (let i = 0; i < 17; i++) {
    const a = ((i + 0.5) * PI) / 17
    tube(g, 0x959b9d, (r - 2) * Math.cos(a), h + (r - 2) * Math.sin(a) * q, 4.2, 1.05, 1.4, 1, 6).rotation.x = PI / 2
  }
  box(g, cobalt, 0, 50, 2, 80, 54, 4)
  for (let j = 0; j < 10; j++) box(g, 0x4f535d, 0, 32 + 4 * j, 5, 62, 2.4, 1.8).rotation.x = 0.18
  box(g, steelwork, 0, 71, 5, 66, 2.5, 3.8)
  for (const s of sides) {
    box(g, gunmetal, s * 32, 51, 5, 4, 42, 4)
    box(g, steelwork, s * 30, 51, 7, 1.3, 40, 1.8)
  }
  for (const s of sides) {
    box(g, gunmetal, s * 82, 13, -34, 14, 18, 78)
    box(g, cobalt, s * 55, 30, 3, 7, 48, 7)
    box(g, steelwork, s * 58, 31, 7, 3, 46, 3)
    box(g, enamel, s * 38, 36, 3, 24, 51, 6)
    box(g, blackened, s * 36, 40, 7, 22, 32, 3)
    for (let i = 0; i < 9; i++) box(g, steelwork, s * 36, 26 + i * 3.5, 9, 20, 1.6, 1.5).rotation.x = 0.28
    // Short curved housings at both sides of the hopper.
    const cover = new T.Group()
    cover.position.set(65 * s - 5, 0, 39)
    cover.rotation.y = PI / 2
    g.add(cover)
    arch(cover, 0x3b5586, 0, 10, 0, 29, 33, 0.93, true)
    for (const z of [-14, 0, 14]) rib(cover, 10, 29.8, 0.93, z, 2, cobalt, steelwork)
    box(cover, cobalt, 0, 8, 0, 57, 6, 33)
    box(cover, cobalt, 20, 20, 0, 33, 30, 33)
    box(cover, enamel, 19, 37, 0, 35, 5, 34)
    box(cover, cobalt, 19, 40, 0, 24, 1.6, 23)
  }
  // Raised ridge with three capped inspection ports.
  box(g, cobalt, 0, 94, -35, 43, 9, 105)
  box(g, enamel, 0, 99, -35, 42, 3, 104)
  box(g, 0xbcc6ce, 0, 100.8, -35, 38, 1.6, 100)
  for (const s of sides) {
    hem(g, 0xbcc9da, 19.3 * s, 101.2, -35, 101, 0.91)
    hem(g, 0x435f8a, 21.5 * s, 97, -35, 105, 1.2)
  }
  for (const z of [-70, -35, 0]) {
    tube(g, gunmetal, 0, 103, z, 12, 4)
    tube(g, steelwork, 0, 105, z, 11, 2, 0.94)
    tube(g, chrome, 0, 107, z, 10, 2.5, 0.8)
    ring(g, 0x7d8ca1, 0, 105.5, z, 10.2, 0.82)
    ring(g, 0xcfd4d9, 0, 108.1, z, 8.12, 0.51)
  }
  // Flanged delivery pipes bend into the wall above the hopper.
  for (const [x, y, z] of [
    [-1, 86, 35],
    [11, 82, 35],
    [30, 67, 39],
  ]) {
    const path = [
      [x, y, 1],
      [x, y, z - 15],
    ]
    for (let i = 1; i <= 8; i++) {
      const a = (PI * i) / 16
      path.push([x, y - 15 + 15 * Math.cos(a), z - 15 + 15 * Math.sin(a)])
    }
    path.push([x, 35, z])
    pipe(g, 0x899099, path, 3.7, 14)
    for (const lift of [44, y - 16]) tube(g, chrome, x, lift, z, 4.75, 2)
    for (const depth of [6, 17]) tube(g, steelwork, x, y, depth, 5, 3).rotation.x = PI / 2
  }
  for (const [x, z] of [
    [-91, -21],
    [-92, -3],
    [-91, 16],
    [-75, 17],
  ])
    crate(g, x, 5.5, z, 16)
  for (const offset of [0, 12]) {
    const x = -114 + offset
    pipe(
      g,
      0x949795,
      [
        [x, 2, -129],
        [x, 30, -129],
        [x + 3, 36, -129],
        [x + 9, 39, -129],
        [-78, 39, -129],
      ],
      3.1,
    )
  }
}

// A small steel service chest sits outside the refinery foundation,
// beside the twin feed lines. Its legs straddle the paving joint.
{
  const chest = group(519, 283, 0.21)
  for (const z of [-5.7, 5.7]) box(chest, 0x423e37, 0, 1.63, z, 19, 3.54, 2.4)
  box(chest, 0x525143, 0, 9.3, 0, 20, 13.4, 16)
  box(chest, 0x716c5b, 0, 16.3, 0, 21, 1.33, 16.8)
  for (const x of [-7, 7]) {
    box(chest, 0x484739, x, 16.98, 0, 1.42, 0.66, 16.52)
    box(chest, 0x4a473b, x, 9.8, 8, 1.42, 14, 0.68)
    box(chest, 0x989582, x, 14.4, 8.48, 2.21, 2.4, 0.84)
  }
}

// The ore from the exported Blender dock needs a hopper beneath it.
// This frame uses the same tilted deck and side rails as that dock.
{
  const g = group(717, 273, PI / 2)
  box(g, 0x443630, 0, 18, -18, 94, 26, 52)
  box(g, 0xa05e34, 0, 30, -18, 95, 3, 52)
  box(g, 0x785844, 0, 28, 8, 92, 10, 3)
  box(g, 0x9f7756, 0, 33, 8, 94, 2, 3.5)
  // Smaller fragments settle against the leading edge of the bin. Keep
  // their bases in the fill and leave the scene-wide random stream alone.
  const chips = [0x9c4823, 0xe07832, 0xc45c20, 0xf4a047]
  for (let i = 0; i < 78; i++) {
    const x = (((i * 43) % 79) - 39) * 1.02,
      z = 5.6 - ((i * 17) % 29) * 0.44
    const radius = 1.16 + 0.54 * Math.cos(i * 2.39)
    part(g, ball, chips[i % 4], x, 32.2 + radius * 0.42, z, radius, 1.55 + radius * 0.34, radius * 0.92).rotation.set(
      i * 0.89,
      i * 0.47,
      i * 1.07,
    )
  }
  // Folded threshold joining the bin to the sloping deck.
  box(g, 0x9c775d, 0, 26.35, 11.75, 58, 1.7, 9.3).rotation.x = 0.94
  box(g, 0xd1ae85, 0, 29.88, 9.45, 58, 1.2, 1.65)
  for (const side of sides) {
    box(g, steelwork, 46 * side, 31, -18, 3.2, 6, 53)
    box(g, 0x887d72, 29 * side, 15.2, 29, 2.5, 1.5, 65).rotation.x = 0.34
    for (let j = 0; j < 14; j++) {
      const z = 57 - 4.5 * j,
        y = 6 + j * 1.52
      box(g, 0xdbcdb7, 39 * side, y + 0.83, z + 0.94, 14.4, 0.86, 0.92).rotation.x = 0.34
    }
    for (let j = 0; j < 9; j++) {
      const z = 4 + 6.6 * j
      tube(g, 0x998473, 25 * side, 26 - 0.354 * z, z, 0.98, 1.4, 1, 6).rotation.x = 0.34
    }
  }
  for (let i = -4; i <= 4; i++) box(g, 0x684d3b, i * 10, 28, 10, 2, 9, 2)
  for (const z of [6, 33, 58]) box(g, 0x4e4038, 0, 25.45 - 0.354 * z, z, 54, 1.1, 1.5).rotation.x = 0.34
}
