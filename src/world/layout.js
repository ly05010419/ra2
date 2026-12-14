import mixtures from '../data/concrete-mixtures.json'
import * as T from 'three'
import {
  PI,
  R,
  ball,
  base,
  beam,
  black,
  blue,
  box,
  dark,
  detailGroup,
  gold,
  ground,
  group,
  navy,
  part,
  rand,
  silver,
  steel,
  tube,
  vec,
} from '../engine/kit.js'
function platform(g, w, d) {
  box(g, 0x596068, 0, 3, 0, w + 14, 6, d + 14)
  box(g, navy, 0, 8, 0, w + 6, 5, d + 6)
}
function vault(g, x, z, w, d, h) {
  const r = w / 2,
    level = h - r,
    garage = d > 220,
    refinery = w === 160,
    main = w === 150
  if (garage) {
    box(g, black, x, level / 2, z - 30, w, level, d - 60)
    for (const s of [-1, 1]) box(g, navy, x + s * (r - 5), level / 2, z, 10, level, d)
    part(
      g,
      new T.CylinderGeometry(r - 1, r - 1, d - 59, 48, 1, false, -PI / 2, PI),
      black,
      x,
      level,
      z - 30,
    ).rotation.x = -PI / 2
    for (let i = 0; i < 8; i++) box(g, gold, x, 11, z + d / 2 - i * 7, w * 0.8, 1, 3)
  } else box(g, steel, x, level / 2, z, w, level, d)
  function roof(c, radius, len, off) {
    const geo = new T.CylinderGeometry(radius, radius, len, 48, 1, c !== silver || garage, -PI / 2, PI)
    part(g, geo, c, x, level, z + off).rotation.x = -PI / 2
  }
  roof(silver, r, d, 0)
  for (let i = 0; i <= 6; i++) roof(i === 0 || i === 6 ? blue : steel, r + 2, i % 3 ? 2 : 6, d * (i / 6 - 0.5))
  for (const sign of [-1, 1]) {
    const face = z + sign * (d * 0.5 + 3)
    for (const [rad, col, size] of [
      [r, navy, 5],
      [r - 4, steel, 4],
      [r - 9, dark, 5],
    ]) {
      const ring = new T.TorusGeometry(rad, size * 0.5, 6, 36, PI)
      part(g, ring, col, x, level, face)
    }
    for (let i = 0; i < 13; i++) {
      const a = (PI * i) / 12
      tube(
        g,
        silver,
        x + (r - 4) * Math.cos(a),
        level + (r - 4) * Math.sin(a),
        face + 3 * sign,
        1.3,
        2,
        1,
        6,
      ).rotation.x = PI / 2
    }
    for (const side of [-1, 1]) {
      const X = x + side * (r - 5)
      box(g, steel, X, level * 0.48, face, 8, level, 9)
      box(g, navy, X, 12, face, 16, 24, 16)
      box(g, silver, X, 24, face, 16, 3, 16)
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const Z = z + d * ((i + 0.5) / 5 - 0.5)
      box(g, steel, x + s * (r + 3), 11, Z, 7, 18, d * 0.18)
      box(g, black, x + s * (r + 3), level * 0.63, Z, 2, level * 0.24, d * 0.14)
      box(g, blue, x + s * (r + 5), level * 0.63, Z, 2, level * 0.17, d * 0.13)
      box(g, gold, x + s * (r + 4), level * 0.42, Z, 2, 2, d * 0.17)
    }
    for (const Y of [level + 1, level + 6]) box(g, steel, x + s * (r + 2), Y, z, 3, 3, d + 4)
    for (let i = 0; i < 6; i++) {
      const a = s * 0.58,
        Z = z + d * ((i + 0.5) / 6 - 0.5)
      if (garage) {
        box(g, blue, x + Math.sin(a) * r, level + Math.cos(a) * r, Z, 17, 3, d * 0.136).rotation.z = -a
        box(g, steel, x + Math.sin(a) * (r + 2), level + Math.cos(a) * (r + 2), Z, 13, 1, d * 0.114).rotation.z = -a
      }
    }
    box(g, blue, x + s * r, level * 0.62, z, 5, level * 0.33, d)
    for (let i = 0; i < 6; i++) box(g, navy, x + s * (r + 2), level / 2, z + d * (i / 5 - 0.5), 6, level, 5)
  }
  const front = z + d / 2 + 4
  if (!garage) {
    box(g, navy, x, level * 0.63, front, w * 0.78, level * 1.25, 7)
    for (let i = 0; i < 15; i++) box(g, dark, x, 6 + i * level * 0.075, front + 4, w * 0.69, level * 0.06, 3)
    for (let i = 0; i < 13; i++) box(g, steel, x, 9 + i * level * 0.075, front + 5, w * 0.68, 1.15, 3)
    if (main || refinery) {
      part(g, new T.CircleGeometry(r - 10, 32, 0, PI), navy, x, level, front - 1)
      for (let i = 0; i < 6; i++) box(g, dark, x, level * 1.25 + i * 5, front, 66 - i * 4, 2, 2)
    }
  }
  const apron = garage ? 81 : w > 120 ? 58 : 32
  box(g, steel, x, 5, front + apron / 2, w * 0.76, 5, apron).rotation.x = 0.1
  for (let side of [-1, 1]) {
    box(g, navy, x + side * w * 0.32, 7, front + apron / 2, 11, 4, apron).rotation.x = 0.1
    for (let i = 0; i < apron / 4; i++) box(g, silver, x + side * w * 0.32, 12 - i * 0.4, front + 4 * i, 9, 1, 2)
    box(g, steel, x + side * w * 0.36, level * 0.62, front + 5, 4, level * 1.22, 5)
    if (!garage) box(g, silver, x + side * w * 0.087, level * 1.33, front + 6, w * 0.2, 6, 3).rotation.z = side * 0.51
  }
  if (!garage)
    for (let i = -3; i <= 3; i++) box(g, gold, x + i * w * 0.09, 9, front + 31, w * 0.04, 1, 7).rotation.y = -0.4
  if (garage) {
    box(g, silver, x, h + 3, z, w * 0.28, 6, d * 0.92)
    for (let i = -3; i <= 3; i++) {
      box(g, navy, x, h + 6.5, z + i * d * 0.12, w * 0.21, 2, d * 0.065)
      for (let j = -2; j <= 2; j++) box(g, steel, x + j * 5, h + 8, z + i * d * 0.12, 2, 2, d * 0.07)
    }
  } else if (refinery) {
    box(g, blue, x, h + 3, z, 48, 9, 147)
    for (let i = -1; i <= 1; i++) {
      tube(g, navy, x, h + 9, z + 46 * i, 14, 5)
      tube(g, silver, x, h + 13, z + 46 * i, 12, 4, 0.78)
    }
    for (let j = 0; j < 3; j++) {
      const X = x + 26 + 12 * j
      tube(g, steel, X, 56, front + 15, 4, 50)
      for (let k = 0; k < 4; k++) tube(g, silver, X, 35 + k * 14, front + 15, 5, 3)
      const elbow = new T.TorusGeometry(13, 4, 8, 12, PI * 0.5)
      part(g, elbow, steel, X, 81, front + 2).rotation.y = -PI / 2
    }
  } else if (main) {
    for (const a of [-1, 1]) {
      box(g, silver, x, h + 3, z + a * 44, 30, 7, 77)
      box(g, blue, x + 15, h, z + a * 44, 5, 6, 78)
      box(g, navy, x + 75, 23, z + a * 43, 9, 32, 78).rotation.z = -0.3
      box(g, steel, x + 80, 23, z + a * 43, 7, 26, 75).rotation.z = -0.3
    }
    roof(navy, r + 4, 10, 0)
    for (const Z of [z + 41, z - 46]) box(g, dark, x + 70, level + 22, Z, 3, 14, 14).rotation.z = 0.34
  } else {
    for (const Z of [-56, 0, 56]) roof(blue, r + 3, 6, Z)
    for (let i = -2; i <= 2; i++) box(g, 0x437a60, x + r + 5, 23, z + i * 21, 4, 21, 8)
  }
}
function chimney(g, x, z, k = 1) {
  const t = new T.Group()
  t.position.set(x, 0, z)
  t.scale.setScalar(k)
  g.add(t)
  for (const [y, r, h, c, f] of [
    [11, 48, 22, navy],
    [35, 43, 32, steel],
    [55, 47, 10, blue],
    [70, 42, 22, silver, 0.54],
    [112, 23, 65, steel, 0.74],
    [152, 20, 20, navy],
    [165, 21, 9, silver],
    [170, 15, 1, black],
  ])
    tube(t, c, 0, y, 0, r, h, f)
  for (let i = 0; i < 14; i++) {
    const a = (i * PI) / 7
    box(t, steel, Math.sin(a) * 20, 151, Math.cos(a) * 20, 3, 18, 3).rotation.y = a
    box(t, navy, Math.sin(a) * 43, 32, Math.cos(a) * 43, 5, 31, 5).rotation.y = a
  }
  for (let y of [16, 22, 44, 58, 139, 160]) tube(t, silver, 0, y, 0, y < 60 ? 46 : 21, 2)
  for (let i = 0; i < 4; i++) tube(t, navy, 0, 83 + i * 17, 0, 24 - i * 1.55, 3)
}
function banner(x, y, h) {
  const g = group(x, y, PI / 4)
  tube(g, steel, 0, h / 2, 0, 1.7, h)
  tube(g, navy, 0, 5, 0, 12, 10)
  if (h > 200) {
    box(g, navy, 0, 4, 0, 82, 8, 57)
    box(g, 0x922d28, 0, 9, 0, 70, 2, 44)
    for (let i = 0; i < 25; i++) {
      const y = h - 17 - 5 * Math.sin(i * 0.27)
      for (let j = 0; j < 13; j++)
        box(
          g,
          i < 10 && j < 7 ? navy : j % 2 ? silver : 0x9b3730,
          i * 3,
          y + 15 - j * 2.7,
          Math.sin(i * 0.43) * 4,
          3.8,
          2.95,
          2,
        )
    }
    return
  }
  for (let i = 0; i < 18; i++) box(g, navy, i * 3, h - 14 - 4 * Math.sin(i * 0.35), 0, 3.1, 24, 1)
  for (let s of [-1, 1]) box(g, silver, 24 + s * 7, h - 14, 1, 15, 4, 1).rotation.z = s * 0.4
}
{
  const g = detailGroup(group(688, 563))
  platform(g, 224, 210)
  vault(g, 44, -4, 150, 180, 158)
  for (let z of [-55, 27]) {
    tube(g, navy, -71, 50, z, 34, 90)
    tube(g, steel, -71, 95, z, 35, 12)
    tube(g, dark, -71, 102, z, 26, 4)
    box(g, blue, -102, 92, z, 16, 101, 49)
    box(g, silver, -102, 145, z, 19, 7, 52)
  }
  const a = detailGroup(group(578, 583))
  for (const [y, r, h, c] of [
    [16, 36, 32, navy],
    [50, 21, 54, gold],
    [78, 27, 17, blue],
    [91, 22, 9, silver],
  ])
    tube(a, c, 0, y, 0, r, h)
  for (let j of [-7, 7]) box(a, gold, 48, 60 + j, 0, 98, 5, 12)
  for (let i = 0; i < 8; i++) box(a, gold, 29 + i * 9, 60, 0, 4, 16, 6).rotation.z = i % 2 ? 0.6 : -0.6
  box(a, dark, 96, 39, 0, 2, 38, 2)
  for (let i = 0; i < 16; i++) {
    const t = (i * PI) / 8
    box(a, steel, Math.cos(t) * 26, 78, Math.sin(t) * 26, 3, 15, 3)
    box(a, navy, Math.cos(t) * 21, 47, Math.sin(t) * 21, 4, 35, 4)
  }
  for (let y of [6, 25, 32, 66, 87, 94]) tube(a, steel, 0, y, 0, y < 32 ? 38 : 27, 2)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) box(g, j ? steel : navy, -88 + i * 20, 13 + j * 10, 86, 17, 16, 19)
}
{
  const g = detailGroup(group(1060, 441, PI / 2))
  platform(g, 146, 265)
  vault(g, 0, 0, 145, 250, 116)
  chimney(g, 0, -133, 0.79)
  for (const s of [-1, 1]) {
    box(g, blue, 75 * s, 61, -113, 16, 119, 56)
    box(g, silver, 75 * s, 123, -113, 19, 7, 60)
  }
}
{
  const g = detailGroup(group(667, 249, PI / 2))
  platform(g, 176, 184)
  vault(g, 0, 5, 160, 169, 116)
  for (const x of [-55, 55]) chimney(g, x, -87, 1.02)
  box(g, steel, 0, 23, 106, 108, 19, 51)
  for (let i = 0; i < 70; i++)
    part(g, ball, rand() > 0.5 ? 0x9a562f : 0xd48847, rand() * 94 - 47, 32 + rand() * 9, 88 + rand() * 40, 6, 6, 6)
}
{
  const g = detailGroup(group(366, 360))
  platform(g, 200, 119)
  for (const x of [-51, 51]) vault(g, x, 0, 90, 116, 79)
  chimney(g, -80, -39, 0.56)
}
banner(346, 675, 232)
banner(333, 332, 185)
banner(975, 397, 181)
for (const [x, y] of [
  [500, 727],
  [790, 904],
]) {
  const g = detailGroup(group(x, y))
  tube(g, navy, 0, 37, 0, 49, 74)
  tube(g, steel, 0, 78, 0, 43, 12)
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    box(g, steel, 49 * Math.cos(a), 40, 49 * Math.sin(a), 4, 55, 4)
  }
  for (let j = 0; j < 6; j++) tube(g, steel, 0, 20 + j * 9, 0, 50, 2)
  tube(g, new T.MeshBasicMaterial({ color: 0xffae53 }), 0, 85, 0, 36, 4)
  for (let i = 0; i < 3; i++) {
    const a = (i * PI * 2) / 3 - 0.72,
      X = 51 * Math.cos(a),
      Z = 51 * Math.sin(a)
    for (const [h, r, l, c, f] of [
      [8, 25, 16, navy],
      [24, 22, 17, steel, 0.8],
      [50, 19, 38, blue],
      [76, 19, 14, steel, 0.65],
      [99, 12, 33, navy],
      [117, 15, 6, silver],
      [121, 10, 2, dark],
    ])
      tube(g, c, X, h, Z, r, l, f)
  }
}
{
  // Blue enamel housings on stepped concrete pads. The different orientations
  // and tilted panel planes stay in the local coordinate frame of each tower.
  const soot = 0x25272a,
    zinc = 0x858c95,
    iron = 0x494e56,
    trim = 0xabb7c4
  const pads = [
    [70, 582, 0.56],
    [975, 593, 0.48],
    [1440, 390, -0.372],
    [1498, 642, -0.845],
    [510, 805, -0.82],
  ]
  for (const [x, y, a] of pads) {
    const g = group(x, y, PI / 4 + a)
    const exposed = x === 1440 || x === 510
    for (const [h, r, t, c, f] of [
      [2, 49, 4, 0x53504b, 0.97],
      [5, 47, 3, iron, 0.98],
      [9.5, 44, 7, 0x4562a1, 0.715],
      [15.5, 31, 9, 0xacb4be, 1],
      [21, 31.3, 2, 0xe6e1d7, 0.98],
      [21.5, 27.8, 1, soot, 0.98],
      [22.8, 21, 2.1, soot, 1],
      [25, 18.3, 2.5, zinc, 0.94],
      [27, 17, 3.8, iron, 0.97],
      [30, 16, 2, soot, 1],
      [34, 16, 6, iron, 1],
      [38, 17, 2, zinc, 1],
      [41, 16, 4, soot, 0.93],
      [44, 15, 3, zinc, 0.94],
    ])
      tube(g, c, 0, h, 0, r, t, f, 48)
    for (let i = 0; i < 24; i++) {
      const k = (i * PI) / 12
      tube(g, i % 2 ? 0xe6e1d7 : iron, Math.sin(k) * 23, 22.3, Math.cos(k) * 23, 1.89, 3.55, 1, 6)
      box(g, soot, Math.sin(k) * 16.1, 33, Math.cos(k) * 16.1, 1.3, 5, 1.4).rotation.y = k
      if (i % 3 === 0) box(g, zinc, Math.sin(k) * 18.5, 26, Math.cos(k) * 18.5, 3, 5, 1.5).rotation.y = k
      const joint = box(g, iron, Math.sin(k) * 37.7, 9.52, Math.cos(k) * 37.7, 0.62, 0.55, 14.2)
      joint.rotation.set(0.49, k, 0, 'YXZ')
    }
    const rack = new T.Group()
    rack.position.set(x === 975 ? -6 : x === 1498 ? 2 : 1, x === 1440 ? 63 : x === 510 ? 65 : x === 975 ? 65 : 60, 0)
    rack.rotation.x = exposed ? -0.812 : -0.53
    rack.scale.set(1.055, exposed ? 1.06 : 0.887, 0.96)
    g.add(rack)
    box(rack, soot, 0, -6, 0, 66, 13, 16)
    for (const j of [-1, 0, 1]) {
      const X = j * 23
      if (!j) {
        box(rack, iron, 0, -1, -1, 22.5, 24, 20)
        box(rack, 0x666d77, 0, -1, 10, 19, 20, 3.4)
        for (let i = 0; i < 6; i++) box(rack, soot, 0, i * 3 - 8, 12, 16, 2.05, 1)
        box(rack, navy, 0, -12.2, 9, 23, 4, 9)
        box(rack, zinc, 0, exposed ? 2 : 16, -13, 22, 15, 6)
        for (let i = -3; i <= 3; i++) box(rack, soot, i * 2.9, exposed ? 2 : 16, -9.6, 1.6, 12, 1.7)
        continue
      }
      box(rack, iron, X, 0, 0, 22, 34, 24)
      box(rack, soot, X, 0, 12, 20, 31, 2)
      box(rack, navy, X, 0, -12.1, 19, 31, 1.5)
      for (const s of [-1, 1]) {
        box(rack, zinc, X + s * 10, 0, 0, 1.3, 34.4, 26)
        box(rack, zinc, X, s * 16, 0, 21, 1, 26)
        box(rack, 0x666d77, X + s * 9.1, 0, 13.3, 0.65, 32, 1)
      }
      for (let q = -1; q <= 1; q++) {
        box(rack, exposed ? (q < 0 ? 0x344972 : 0x666d77) : soot, X, q * 10, 13, 17, 8.7, 1.1)
        box(rack, 0x343b46, X, q * 10, -13, 16, 8, 1.1)
        for (const s of [-1, 1]) {
          box(rack, exposed ? navy : soot, X + s * 4, q * 10, 13.8, 4, 5.5, 0.65)
          box(rack, trim, X + s * 6, q * 10 + 4, 13.7, 3, 0.65, 0.76)
        }
      }
      for (const side of [-1, 1]) {
        box(rack, 0xe6e1d7, X + side * 10.4, 0, 13, 1.07, 33.4, 1.4)
        box(rack, navy, X + side * 11.1, 0, 0, 0.7, 25, 17)
        for (let i = 0; i < 5; i++)
          box(rack, i % 2 === 0 ? zinc : soot, X + side * 11.63, 6 + i * 1.52, 0, 0.88, 1.14, 16)
        box(rack, iron, X + side * 11.54, -8, 0, 0.92, 9, 13)
      }
      if (!exposed) box(rack, trim, X, -0.2, 13.8, 18, 1.31, 1.45)
      for (let k = -2; k <= 2; k++) box(rack, soot, X, 17.1, k * 3, 15, 0.7, 1.65)
    }
    for (const s of [-1, 1]) {
      box(g, iron, s * 14, 47, 0, 6, 20, 16)
      tube(g, zinc, s * 17, 51, 0, 5, 4, 1, 18).rotation.z = PI / 2
    }
  }
}
function vehicle(x, y, type) {
  const g = detailGroup(group(x, y, type === 2 ? PI : 0))
  const c = type === 2 ? 0xa5804c : silver
  for (const s of [-1, 1]) {
    box(g, dark, 0, 10, s * 21, 73, 18, 11)
    for (let i = -3; i <= 3; i++) tube(g, steel, i * 10, 10, s * 27, 4.7, 2, 1, 10).rotation.x = PI / 2
    box(g, steel, 0, 20, s * 21, 78, 4, 14)
    for (let i = -3; i <= 3; i++) {
      box(g, c, i * 10, 14, s * 27, 9, 10, 3)
      box(g, c, i * 10, 22, s * 22, 9, 2, 11)
    }
    box(g, blue, 22, 26, s * 14, 12, 3, 5)
    box(g, silver, 39, 19, s * 15, 3, 3, 6)
  }
  box(g, steel, 0, 17, 0, 78, 17, 34)
  box(g, c, -5, 25, 0, 64, 6, 35)
  box(g, c, 32, 22, 0, 16, 5, 34).rotation.z = -0.49
  for (let j = 0; j < 6; j++) box(g, navy, -32 + j * 2, 29, 0, 1, 1, 26)
  if (type === 0) {
    tube(g, blue, 0, 30, 0, 21, 6, 1, 8)
    tube(g, c, 0, 37, 0, 22, 11, 0.74, 8)
    tube(g, steel, -4, 44, 0, 9, 4)
    box(g, navy, 4, 45, 5, 9, 4, 7)
    box(g, steel, 38, 38, 0, 53, 4, 4)
    box(g, c, 23, 38, 0, 19, 8, 8)
  } else if (type === 1) {
    tube(g, navy, -7, 34, 0, 16, 12)
    for (let s of [-1, 1]) {
      box(g, steel, -7, 49, s * 14, 40, 25, 25)
      for (let i of [-5, 5]) for (let j of [-5, 5]) box(g, dark, 14, 49 + i, s * 14 + j, 2, 8, 8)
    }
  } else {
    box(g, c, -6, 39, 0, 56, 24, 43)
    for (let j = -2; j <= 2; j++) box(g, steel, -6 + j * 11, 52, 0, 3, 3, 42)
  }
}
for (const p of [
  [910, 834, 0],
  [1141, 719, 0],
  [1374, 598, 0],
  [976, 743, 1],
  [1207, 624, 1],
  [781, 162, 2],
  [850, 198, 2],
])
  vehicle(...p)
// Reserve the original six crew seeds. The rigged figures are built in crew.js.
for (let i = 0; i < 6; i++) rand()
export const terrain = group(1024, 576, PI / 4)
const earth = new T.PlaneGeometry(6400, 6400, 40, 40)
part(terrain, earth, 0x858749, 0, -2, 0).rotation.x = -PI / 2
// Building slabs align to the pair of orthogonal axes in the Blender plan.
// The joints are recessed and expose the darker bedding under each slab.
export const aprons = [
  [412, 663, 84, 493, 7, 12, 0],
  [481, 663, -265, 26, 5, 8, 0],
  [814, 1091, 121, 599, 8, 14, 1],
  [814, 930, 26, 121, 3, 3, 1],
  [663, 814, 26, 87, 4, 2, 1],
  [814, 1201, -170, 15, 11, 5, 1],
  [1201, 1445, -133, 597, 7, 21, 2],
]
const aggregate = [
  [0x9c9081, 0x998e81, 0xa29584, 0xada18f],
  [0xbdb09f, 0xb7aa9c, 0xbcb19f, 0xb6ab9a],
  [0xd3c5b4, 0xcbbca8, 0xcebfae, 0xc7baa9],
]
// Mix grades for the poured sections of each apron. One grade covers the
// entire slab (including its edges) and changes only the diffuse albedo.
export const pours = []
for (const [u, U, v, V, n, m, type] of aprons) {
  const g = group((u + U - v - V) / 2, (u + U + v + V) / 4)
  const w = (U - u) / R,
    d = (V - v) / R
  box(g, 0x695f50, 0, -1, 0, w, 2, d)
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const pallet = u === 412 ? [0xc9bdab, 0xc0b5a5, 0xc5b6a3, 0xcebfab] : aggregate[type]
      const color = pallet[Math.floor(rand() * 4)]
      // The cut edge slabs have a different width than the new slabs
      // in the middle of the apron. The contraction joints are true gaps.
      const us = u === 1201 ? 35.06 : u === 412 ? 35.69 : u === 814 && v === 121 ? 34.12 : (U - u) / n
      const vs = u === 1201 ? 34.07 : u === 412 ? 33.99 : u === 814 && v === 121 ? 34.4 : (V - v) / m
      const left = u === 1201 ? 1200.52 : u === 412 ? 411.63 : u === 814 && v === 121 ? 819.29 : u
      const front = u === 1201 ? -117.77 : u === 412 ? 85.92 : u === 814 && v === 121 ? 119.38 : v
      const a = i ? left + i * us : u,
        b = i + 1 === n ? U : left + (i + 1) * us
      const c = j ? front + j * vs : v,
        d1 = j + 1 === m ? V : front + (j + 1) * vs
      const joint = u === 1201 ? 0.48 : 0.64
      const tile = box(
        g,
        color,
        (a + b - u - U) * R,
        0.12,
        (c + d1 - v - V) * R,
        (b - a) / R - joint,
        0.68 + rand() * 0.1,
        (d1 - c) / R - joint,
      )
      const key = [u, v].join('/')
      const grade = mixtures[key]?.[i * m + j] || 0
      tile.userData.aggregate = 1 + 0.016 * T.MathUtils.clamp(grade, -8, 8)
      tile.userData.pour = pours.length
      pours.push({ key, slab: i * m + j, a, b, c, d: d1 })
      if (u === 412 || u === 481 || (u === 814 && v === -170)) tile.userData.pose = u === 412 ? 90 : u === 481 ? 91 : 92
    }
}
export const road = group(669.5, 403.75)
box(road, 0xa5947c, 0, -0.7, 0, 151 / R, 2.4, 1058 / R)
for (const s of [-1, 1]) {
  for (let j = 0; j < 57; j++)
    box(road, j % 3 === 0 ? 0xc1aa79 : 0xd3b87c, s * 2.35, 0.58, (j - 28) * 26, 1.9, 0.13, 25.9)
  for (let i = -698; i <= 698; i += 81) box(road, 0xc5b49a, s * 62, 0.58, i, 1.65, 0.13, 26)
}
for (let j = 0; j < 3; j++) box(road, 0xb5aa98, (-62 + j * 24) / R, 2, -523 / R, 23.5 / R, 5, 11)
// The remaining effects use the shared stream. Retain the former planting
// pass's allocation, so changes in density never re-roll the other assets.
for (let i = 0; i < 91205; i++) rand()
const groveRandom = (() => {
  let state = 0x5eada5
  return () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
})()
export function foliageMesh(points, liveIndices) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.computeVertexNormals()
  if (liveIndices) geo.userData.liveIndices = liveIndices
  return geo
}
export function foliageIndices(vertexCount, stride, corners) {
  const result = []
  for (let vertex = 0; vertex < vertexCount; vertex += stride) {
    for (const corner of corners) result.push(vertex + corner)
  }
  return result
}
// Keep the ragged outline and tears. Smooth the normals across coincident
// vertices so the tessellation does not shade each leaf segment as a strip.
export function broadLeafMesh(points) {
  const mesh = foliageMesh(points)
  const normals = mesh.attributes.normal
  const joined = new Map()
  const keys = []
  for (let i = 0; i < points.length; i += 9) {
    const a = vec(points[i], points[i + 1], points[i + 2])
    const b = vec(points[i + 3], points[i + 4], points[i + 5])
    const c = vec(points[i + 6], points[i + 7], points[i + 8])
    const normal = b.sub(a).cross(c.sub(a))
    if (normal.y < 0) normal.negate()
    for (let j = i; j < i + 9; j += 3) {
      const key = points
        .slice(j, j + 3)
        .map(v => Math.round(v * 1e6))
        .join(',')
      if (!joined.has(key)) joined.set(key, vec(0, 0, 0))
      joined.get(key).add(normal)
      keys.push(key)
    }
  }
  for (const normal of joined.values()) normal.normalize()
  for (const [index, key] of keys.entries()) {
    const normal = joined.get(key)
    if (normal.lengthSq() > 0) normals.setXYZ(index, normal.x, normal.y, normal.z)
  }
  mesh.userData.broadLeaf = true
  return mesh
}
// Five samples per leaf, including on the independently seeded courtyard trees.
export function cluster(count, random = rand) {
  const points = []
  for (let i = 0; i < count; i++) {
    const a = random() * 2 * PI,
      r = Math.sqrt(random()),
      x = Math.cos(a),
      z = Math.sin(a)
    const y = Math.sqrt(1 - r * r) * (0.31 + random() * 0.59),
      w = 0.06 + random() * 0.1
    const lift = 0.12 + random() * 0.3,
      tip = r + 0.23,
      mid = r + 0.08
    const ax = x * r,
      az = z * r,
      bx = x * mid - z * w,
      bz = z * mid + x * w
    const cx = x * mid + z * w,
      cz = z * mid - x * w,
      tx = x * tip,
      tz = z * tip
    points.push(
      ax,
      y,
      az,
      bx,
      y + lift * 0.28,
      bz,
      tx,
      y + lift,
      tz,
      ax,
      y,
      az,
      tx,
      y + lift,
      tz,
      cx,
      y + lift * 0.64,
      cz,
    )
  }
  return foliageMesh(points, foliageIndices(points.length / 3, 6, [1, 2, 5]))
}
export const shrub = cluster(100, groveRandom)
{
  const random = groveRandom,
    pick = pool => pool[Math.floor(random() * pool.length)]
  function triangle(list, a, b, c) {
    list.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
  }
  function quad(list, a, b, c, d) {
    triangle(list, a, b, c)
    triangle(list, a, c, d)
  }
  // Each frond is a bowed central rib with folded, individually tapered
  // leaflets. Lower fronds drape down, new growth opens above the crown.
  const veins = new Map()
  function makeFrond(rise, drop, width, broad = false) {
    const points = [],
      ribbing = [],
      edgeRows = new Map(),
      n = broad ? 14 : 23,
      curve = random() * 0.18 - 0.09
    const rib = t => vec(t, 4 * rise * t * (1 - t) - drop * t * t, curve * t * t)
    for (let i = 0; i < n; i++) {
      const t = i / n,
        s = (i + 1) / n,
        a = rib(t),
        b = rib(s)
      const left = a.clone(),
        right = b.clone()
      left.z -= 0.017 * (1 - t)
      right.z -= 0.017 * (1 - s)
      left.y += 0.009 * (1 - t)
      right.y += 0.009 * (1 - s)
      if (i + 1 === n) triangle(ribbing, left, a, b)
      else quad(ribbing, left, a, b, right)
      for (const side of [-1, 1]) {
        if (broad) {
          // Banana laminae are continuous except for occasional wind splits.
          const f = Math.sin(PI * (0.02 + 0.96 * s)),
            w = width * f ** 0.58 * (0.95 + 0.1 * random())
          const rim = rib(s + 0.085 * f * (0.88 + 0.24 * random()))
          rim.z += side * w
          rim.y -= w * (0.27 + 0.18 * random())
          const ridge = b.clone().lerp(rim, 0.52)
          ridge.y += w * (0.09 + 0.08 * random())
          const torn = random() < 0.17 && i > 4 && i < n - 1
          const [inner, outer] = edgeRows.get(side) || [vec(0, 0, 0.011 * side), vec(0, -0.013, 0.028 * side)]
          quad(points, a, b, ridge, inner)
          quad(points, inner, ridge, torn ? rim.clone().lerp(ridge, 0.83) : rim, outer)
          edgeRows.set(side, [ridge, rim])
          continue
        }
        const f = Math.sin(PI * (0.03 + 0.94 * t)),
          w = width * f ** 0.68 * (0.83 + 0.28 * random())
        const extension = (0.08 + 0.085 * t) * (0.84 + 0.29 * random()) * f
        const c = rib(t + extension),
          crease = 0.22 + 0.06 * random()
        c.z += side * w
        c.y -= w * (0.37 + 0.7 * random())
        const fold = a.clone().lerp(c, 0.52)
        fold.y += w * crease
        triangle(points, a, fold, b)
        triangle(points, b, fold, c)
        triangle(points, a, c, fold)
        // A narrow bevel along mature leaflets catches the sun in strips.
        if (i > 2 && i < n - 2 && i % 4 !== 0) {
          const edge = fold.clone().lerp(b, 0.2)
          edge.y += 0.004
          triangle(ribbing, a, fold, edge)
        }
      }
    }
    const blade = broad ? broadLeafMesh(points) : foliageMesh(points)
    veins.set(blade, foliageMesh(ribbing))
    return blade
  }
  const frondForms = [
    makeFrond(0.07, 0.75, 0.19),
    makeFrond(0.155, 0.34, 0.19),
    makeFrond(0.19, 0.035, 0.17),
    makeFrond(0.33, -0.74, 0.146),
  ]
  const bananaForms = [
    makeFrond(0.08, 0.57, 0.17, true),
    makeFrond(0.18, 0.22, 0.21, true),
    makeFrond(0.24, -0.45, 0.23, true),
  ]
  function palm(u, v, height, lean, radius, banana = false) {
    const tree = group(u, v, PI / 4),
      bark = [],
      thickness = 2.8 + radius * 0.023
    tree.userData.crown = { height, species: 1 }
    const bend = lean * 0.23 + random() * 11 - 5,
      depth = random() * 9 - 4.5
    const stem = t => vec(lean * t + bend * 4 * t * (1 - t), height * t, depth * t)
    const rings = Math.ceil(height / 7),
      sides = 9
    let prev
    for (let j = 0; j <= rings * 2; j++) {
      const t = j / (2 * rings),
        center = stem(t),
        circle = []
      center.y -= 3 * (1 - t)
      const section = thickness * (1 - 0.22 * t + 0.39 * (1 - t) ** 9 + (j % 2 ? 0.052 : 0))
      for (let k = 0; k < sides; k++) {
        const a = (2 * PI * k) / sides
        circle.push(
          center.clone().add(vec(section * Math.cos(a), 0.56 * Math.cos(a * 2 + t * 9), section * Math.sin(a))),
        )
      }
      if (prev)
        for (let k = 0; k < sides; k++) {
          const m = (k + 1) % sides
          quad(bark, prev[k], circle[k], circle[m], prev[m])
        }
      prev = circle
    }
    part(tree, foliageMesh(bark), pick([0x745a3e, 0x645039, 0x5d4935]), 0, 0, 0)
    const axis = stem(1),
      azimuth = random() * PI
    const exposed = v < 350 && !banana
    for (let i = 0; i < 9; i++) {
      const a = azimuth + i * 2.4
      part(
        tree,
        ball,
        i % 3 ? 0x59462b : 0x857044,
        axis.x + Math.cos(a) * 4,
        height - 5 + random() * 6,
        axis.z + Math.sin(a) * 4,
        3.8,
        7,
        3.8,
      )
    }
    const layers = banana ? [5, 6, 5] : [7, 10, 8, 6]
    const colors = [
      [0x263320, 0x394224, 0x343d25],
      [0x283e2c, 0x36472a, 0x334834],
      [0x465b36, 0x414d32, 0x526447],
      [0x586629, 0x72873b, 0x526732],
    ]
    for (let j = 0; j < layers.length; j++) {
      const count = layers[j],
        shape = (banana ? bananaForms : frondForms)[j]
      for (let i = 0; i < count; i++) {
        const a = azimuth + (2 * PI * (i + random() * 0.46)) / count + j * 2.4
        const length = radius * [0.82, 1, 0.87, 0.49][j] * (0.8 + random() * 0.26)
        const col = banana ? pick([0x607435, 0x56672d, 0x7a9037, 0x465a2b]) : pick(colors[j])
        const leaf = part(
          tree,
          shape,
          col,
          axis.x,
          height + j * 1.7 - 3,
          axis.z,
          length,
          length * (0.8 + random() * 0.32),
          length * (0.83 + random() * 0.45) * (banana ? 1.42 : 1),
        )
        const lift = exposed && j < 2 ? 0.13 : 0
        leaf.rotation.set((random() - 0.5) * 0.51, a, random() * 0.12 - 0.06 + lift, 'YXZ')
        const rib = part(tree, veins.get(shape), [0x5d6035, 0x8a916a, 0xbbbfa2, 0xa9b67c][j], 0, 0, 0)
        rib.position.copy(leaf.position)
        rib.scale.copy(leaf.scale)
        rib.quaternion.copy(leaf.quaternion)
      }
    }
    // The sheltered skirt hangs below the opened leaves on mature palms.
    for (let i = 0; i < (exposed ? 3 : 5); i++) {
      const length = radius * (0.54 + 0.1 * Math.sin(i * 1.7))
      const shape = banana ? bananaForms[0] : frondForms[0]
      const leaf = part(
        tree,
        shape,
        banana ? 0x79552b : 0x303724,
        axis.x,
        height - 7,
        axis.z,
        length,
        length * (banana ? 2.16 : exposed ? 1.02 : 1.38),
        length * (banana ? 1.35 : 1),
      )
      leaf.rotation.set(0.21 * Math.cos(i), azimuth + (exposed ? 2.094 : 1.257) * i, -0.3, 'YXZ')
    }
  }
  for (const spec of [
    [1267, 245, 100, 2, 41],
    [1371, 280, 130, 20, 63],
    [1093, 334, 110, -1, 42],
    [1633, 592, 207, 14, 60],
    [18, 510, 184, 15, 66],
    [37, 1034, 126, 3, 76],
    [75, 67, 143, 12, 76],
    [234, 36, 142, 1, 69],
    [846, 77, 157, 8, 76],
    [1525, 846, 143, -10, 74],
    [1586, 818, 193, 39, 88],
    [1770, 830, 138, 13, 78],
    [1864, 760, 179, 25, 79],
    [1939, 763, 157, -14, 68],
    [2027, 724, 165, 5, 71],
    [1874, 918, 129, 41, 66],
    [1602, 1055, 149, 44, 87],
    [1430, 989, 104, -7, 47],
    [1547, 1150, 95, 4, 43],
    [1140, 1084, 138, 10, 54],
    [1320, 971, 143, 6, 66, true],
    [387, 1172, 153, 2, 86],
    [464, 267, 59, -3, 27, true],
    [1980, 747, 104, 11, 45, true],
  ])
    palm(...spec)
  // Low coastal trees have separated crowns on forked stems. Lighter
  // clusters sit at branch tips on the flowering shrubs.
  const leaves = [0x414923, 0x4a5429, 0x2d391f, 0x384325]
  function scrubTree(u, v, h, w, flower = 0) {
    const tree = group(u, v, random() * 2 * PI),
      fork = vec(w * (random() - 0.5) * 0.45, h * 0.52, 0)
    tree.userData.crown = { height: h, species: 2 }
    beam(tree, 0x53432f, vec(0, -3, 0), fork, Math.max(1.7, h * 0.046))
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4,
        t = i / 10,
        r = w * (0.3 + 0.48 * random()) * (1 - 0.5 * t)
      const tip = vec(r * Math.cos(a), h * (0.58 + 0.32 * t), r * Math.sin(a))
      const root = fork.clone().multiplyScalar(0.58 + 0.42 * t)
      beam(tree, 0x574833, root, tip, 1.3)
      const size = w * (0.44 + random() * 0.23),
        tall = Math.min(size * 1.26, h * 0.27)
      const col = pick(leaves)
      part(tree, ball, col, tip.x, tip.y, tip.z, size * 0.84, tall * 0.78, size * 0.77)
      part(tree, shrub, col, tip.x, tip.y - tall * 0.3, tip.z, size, tall, size).rotation.y = a
      if (flower) {
        const bloom = pick([0xe5e5ad, 0xccc998, 0xb7bd8e])
        const spread = flower * (0.72 + 0.24 * Math.cos(i * 3.7))
        part(
          tree,
          shrub,
          bloom,
          tip.x + r * 0.3 * Math.cos(a),
          tip.y + tall * 0.57,
          tip.z + r * 0.3 * Math.sin(a),
          size * spread,
          tall * 0.62,
          size * spread,
        ).rotation.y = -a
      }
    }
  }
  for (const spec of [
    [134, 699, 116, 22],
    [172, 719, 48, 22],
    [96, 855, 86, 24],
    [613, 846, 65, 21],
    [515, 918, 106, 29],
    [571, 932, 67, 17],
    [335, 974, 68, 22],
    [376, 983, 74, 25],
    [433, 1019, 70, 19],
    [235, 1021, 62, 35, 0.73],
    [286, 1030, 52, 31, 0.7],
    [564, 1123, 81, 18],
    [680, 1014, 77, 26],
    [740, 1070, 55, 33, 0.74],
    [713, 1151, 78, 27],
    [1023, 1090, 78, 32],
    [1068, 1068, 61, 24],
    [1182, 952, 91, 19],
    [1261, 1047, 60, 30],
    [1394, 1154, 68, 35, 1.53],
    [1469, 1163, 64, 28],
    [1563, 933, 65, 25],
    [1693, 840, 80, 40],
    [1817, 797, 60, 33],
    [1968, 762, 54, 30],
    [1850, 605, 51, 33, 0.68],
  ])
    scrubTree(...spec)
  function blades(n) {
    const points = []
    for (let i = 0; i < n; i++) {
      const a = 2.4 * i,
        r = Math.sqrt(random()),
        h = (1.08 - 0.64 * r) * (0.77 + random() * 0.61)
      const x = Math.cos(a),
        z = Math.sin(a),
        w = 0.047 + 0.07 * random()
      const p = vec(0.44 * r * x, 0, 0.44 * r * z),
        q = vec(0.63 * r * x, h * 0.68, 0.63 * r * z)
      const offset = vec(-z * w, 0, x * w),
        b = p.clone().add(offset),
        c = q.clone().add(offset)
      quad(points, p, b, c, q)
      triangle(points, q, c, vec(x * r, h, z * r))
    }
    return foliageMesh(points, foliageIndices(points.length / 3, 9, [0, 1, 8]))
  }
  const tufts = [blades(11), blades(13)]
  const grass = [0x666935, 0x7e8047, 0x545e2e, 0x666932, 0x444e27]
  function coastDepth(u, v) {
    const k = Math.min(1, Math.max(0, (u - 1532) / 118))
    const top =
      (-22 + ((u - 1110) * 179) / 428) * (1 - k * k * (3 - 2 * k)) +
      355 * k * k * (3 - 2 * k) +
      Math.max(0, u - 1650) * 0.29
    const bottom = 1120 - 0.35 * (u - 1700) - 0.00058 * Math.max(u - 1700, 0) ** 2
    return Math.min(v - top, bottom - v)
  }
  function paved(u, v) {
    const du = v + 0.5 * u,
      dv = v - 0.5 * u
    if (du >= 663 && du <= 814 && dv >= -460 && dv <= 598) return true
    if (aprons.some(([a, b, c, d]) => du >= a && du <= b && dv >= c && dv <= d)) return true
    const track = 76 + 0.00011 * (u - 390) ** 2 + 0.00121 * Math.max(0, u - 704) ** 2
    if (u < 965 && Math.abs(v - track) < 17) return true
    for (const [x, y, r] of [
      [70, 586, 53],
      [975, 600, 50],
      [1440, 394, 50],
      [1498, 651, 45],
      [510, 812, 44],
    ]) {
      if ((u - x) ** 2 + 4 * (v - y) ** 2 < r * r) return true
    }
    return false
  }
  // Cover follows the two wall segments and the coast. Clumps break into
  // isolated tufts on sand and leave open ground between the larger bushes.
  function planting(u, v, bush) {
    const wall = u < 745 ? v - 716 - 0.5 * u : v - 1461 + 0.5 * u
    const shore = coastDepth(u, v)
    if (shore < 52 || paved(u, v) || (u < 1800 && Math.abs(wall) < 6)) return
    const patch =
      0.44 * Math.sin(0.024 * u + 0.037 * v) +
      0.31 * Math.sin(0.063 * u - 0.052 * v) +
      0.25 * Math.cos(0.091 * v + 0.085 * u)
    if (shore < 104 - 44 * patch + random() * 15) return
    const dune = u > 822 && v < 0.42 * u - 222
    if (dune) {
      const clearing = Math.min(
        Math.hypot(u - 1267, 2 * v - 490),
        Math.hypot(u - 1371, 2 * v - 560),
        Math.hypot(u - 886, 2 * v - 104),
      )
      if (clearing < 72 - 26 * patch || patch < -0.07) return
    }
    // The lee strand is more exposed. A tongue of sand extends inland
    // between the palms. Keep shrub crowns behind the top of the dune.
    const exposed = u > 1220 && v > 550
    const foredune = 1030 - 0.52 * (u - 1520) + 41 * Math.sin(0.014 * u) + 23 * patch
    if (exposed && v > foredune + (bush ? -34 : 5)) return
    const wood = (wall > 29 && u < 1990) || (u < 446 && v < 405 - 0.5 * u) || (u < 824 && v < 58)
    if (bush) {
      if (!wood || patch < -0.35 + random() * 0.39) return
      if (wall < 110 && u > 1260 && u < 1740 && patch < 0.34) return
      if (u < 490 && v < 169 && random() < 0.58) return
      if (exposed && random() < 0.21) return
      const p = ground(u, v),
        r = 9 + random() * 19,
        h = r * (0.55 + random() * 0.65)
      const c = pick(leaves)
      const center = part(base, ball, c, p.x, 0, p.z, r * 0.76, h * 0.71, r * 0.76)
      const crown = part(base, shrub, c, p.x, -2, p.z, r, h, r)
      crown.rotation.y = random() * 2 * PI
      if (v > 468) center.userData.bush = crown.userData.bush = true
    } else {
      if (random() > 0.75 + patch * 0.65) return
      const p = ground(u, v),
        r = (6 + random() * 9) * (dune ? 0.85 : 1)
      part(base, pick(tufts), pick(grass), p.x, -2, p.z, r, r * (0.58 + random() * 0.42), r).rotation.y =
        random() * 2 * PI
    }
  }
  for (let i = 0; i < 5500; i++) planting(random() * 2100 - 30, random() * 1250 - 32, true)
  for (let i = 0; i < 5900; i++) {
    const u = random() * 2090 - 20,
      v = random() * 1210 - 20
    for (let j = 0; j < 5; j++) planting(u + random() * 49 - 24, v + random() * 25 - 12, false)
  }
  // Two runners of marram follow the raised north berm and the road verge.
  // Their shallow roots spread laterally, leaving the hollow between bare.
  for (let i = 0; i < 118; i++) {
    const t = random(),
      berm = i < 46
    const x = berm ? 1392 + t * 125 : 1091 + t * 172
    const y = (berm ? 222 + 61 * t : 282 - 73 * t) + 5 * Math.sin(13 * t) + 3.5 * Math.cos(t * 32)
    const scale = (6 + 6 * random()) * (1 + 0.18 * Math.cos(21 * t))
    for (let j = 0; j < 7; j++) {
      const u = x + 36 * random() - 18,
        v = y + (24 + 7 * Math.sin(9 * t)) * (random() - 0.5)
      if (paved(u, v) || coastDepth(u, v) < 62) continue
      const p = ground(u, v),
        r = scale * (0.67 + 0.55 * random())
      part(base, pick(tufts), pick(grass), p.x, -2, p.z, r, 0.7 * r, r).rotation.y = random() * 2 * PI
    }
  }
}
// Replace the approximate buildings, power plants, and vehicles with the
// actual evaluated Blender meshes. All of these remain real geometry.
for (const child of [...base.children]) if (child.userData.replaceWithBlender) base.remove(child)
