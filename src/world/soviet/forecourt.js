import { ball, box, createRandom, part, PI, sides, tube } from '../../engine/kit.js'
import { local } from '../buildings/utilities/shared.js'
import { assembly, bevel, coal, iron } from './parts.js'

const olive = 0x74714a,
  moss = 0x4f5336,
  tyre = 0x1d1b1a
// Stationary supply vehicles. The short flatbed and long goods carrier
// share the cab and wheel hubs, but use different rear frames.
function lorry(g, long) {
  const bed = long ? 85 : 46
  const bedCenter = 1 + bed / 2
  box(g, tyre, bed / 2 - 22, 10, 0, bed + 46, 6, 24)
  box(g, moss, -24, 18, 0, 52, 10, 29)
  box(g, olive, -37, 24, 0, 25, 4, 27)
  box(g, moss, -50, 20, 0, 2, 9, 21)
  for (let i = -4; i <= 4; i++) box(g, tyre, -51.1, 20, i * 1.9, 1, 7, 1.1)
  box(g, iron, -52, 12, 0, 5, 4, 35)
  bevel(g, olive, -12, 21, 0, 28, 17, 31, 23, 29, 2)
  box(g, 0x202728, -25.1, 31, 0, 1.8, 9, 27).rotation.z = -0.13
  box(g, olive, -26, 31, 0, 1.2, 10, 1.1).rotation.z = -0.13
  box(g, moss, -12, 38, 0, 26, 2, 32)
  box(g, olive, -12, 39, 0, 23, 1, 29)
  for (const x of [-48, -28]) box(g, 0x4c4936, x, 26, 0, 1.1, 1.1, 28)
  tube(g, coal, 1, 31, 13, 1.4, 29, 1, 10)
  tube(g, iron, 1, 42, 13, 2, 7, 1, 10)
  box(g, moss, bedCenter, 16, 0, bed, 5, 34)
  box(g, olive, 2 + bed, 24, 0, 2, 12, 33)
  for (const s of sides) {
    box(g, 0x1b2221, -12, 31, s * 15, 19, 9, 1.5)
    box(g, olive, -11, 21, s * 15.3, 20, 10, 1.6)
    box(g, iron, -5, 25, s * 16.5, 4, 1, 1)
    box(g, moss, -36, 21, s * 16, 28, 3, 6)
    box(g, iron, -22, 27, s * 18, 1, 9, 1)
    box(g, coal, -22, 31, s * 18, 2, 5, 3)
    tube(g, 0xf3d09d, -51, 20, s * 12, 2.4, 2, 1, 10).rotation.z = PI / 2
    for (let i = 0; i < 3; i++) box(g, olive, bedCenter, 20 + i * 4, s * 16, bed, 3.55, 2)
    for (let i = 0; i < 4; i++) box(g, moss, 4 + (i * (bed - 5)) / 3, 23, s * 17.2, 2, 13, 1.6)
    box(g, iron, -11, 11, s * 17, 20, 2, 6)
    box(g, 0xb9a68c, -11, 26, s * 16, 19, 1, 1)
    for (let k = 0; k < 4; k++) box(g, coal, -31 - 3 * k, 22, s * 14, 0.9, 4, 1)
    for (const x of [-36, bed - 28, bed - 8]) {
      for (let j = 0; j < 16; j++) {
        const a = (j * PI) / 8
        box(g, 0x211e1a, x + 9.75 * Math.sin(a), 10 + 9.75 * Math.cos(a), s * 14, 2.4, 0.85, 7.25).rotation.z = -a
        if (j % 2 === 0)
          tube(g, iron, x + 4 * Math.sin(a), 10 + 4 * Math.cos(a), s * 19, 0.64, 1.3, 1, 6).rotation.x = PI / 2
      }
      for (const [color, r, d, w] of [
        [tyre, 10, 14, 7],
        [0x363330, 8, 17, 2],
        [olive, 5.4, 18, 2],
        [coal, 3, 19, 1.5],
        [iron, 1.6, 20, 1],
      ]) {
        tube(g, color, x, 10, s * d, r, w, 1, 16).rotation.x = PI / 2
      }
    }
  }
  if (long) {
    bevel(g, 0x666346, bedCenter, 24, 0, bed, 15, 32, bed - 4, 29, 3)
    for (let j = 0; j < 6; j++) box(g, moss, 7 + j * 14, 32, 0, 1.3, 16, 32)
  } else {
    for (let j = 0; j < 3; j++) box(g, j === 1 ? moss : olive, 10 + 14 * j, 26, 0, 13.4, 15, 30)
    for (const x of [13, 34]) box(g, iron, x, 33, 0, 2, 2, 31)
  }
}
function cargo(g, c) {
  box(g, c, 0, 14, 0, 29, 27, 29)
  for (const s of sides) {
    for (const k of sides) {
      box(g, iron, k * 11, 14, s * 14.8, 1.6, 27.7, 1)
      box(g, iron, s * 14.8, 14, k * 11, 1, 27.7, 1.6)
    }
    box(g, iron, s * 11, 27.8, 0, 1.6, 1, 30)
    box(g, c, 0, 14, s * 15, 29, 2, 2)
    box(g, 0xc0ad83, 0, 18, s * 15, 6, 3, 1)
    for (const y of [2, 26]) box(g, 0x493729, 0, y, s * 15, 30, 2, 1)
  }
}
function supply(g) {
  g.scale.setScalar(0.94)
  // Low road surface, level with the existing pavement.
  bevel(g, 0xab9280, 0, 0.4, -14, 682, 0.68, 744, 682, 744, 42)
  const random = createRandom(171)
  const gravel = [0xb19e88, 0x907b66, 0xe3ceae, 0x65594c]
  for (let i = 0; i < 1650; i++) {
    const s = i % 2 === 0 ? -1 : 1
    const a = 155 + random() ** 2 * 76,
      b = random() * 424 - 212
    const x = i % 4 < 2 ? a * s + 12 * s : b,
      z = i % 4 < 2 ? b : a * s
    const r = 0.32 + random() ** 4 * 1.75
    part(g, ball, gravel[Math.floor(random() * 4)], x, 1.08, z, r, 0.57 * r, r * 0.74).rotation.y = random() * PI
  }
  for (const [x, z, yaw, large] of [
    [37, -354, -0.05, false],
    [-303, -39, PI / 2, false],
    [42, 314, 0, true],
    [304, 21, PI / 2, false],
  ]) {
    const truck = local(g, x, 1.1, z)
    truck.rotation.y = yaw
    truck.scale.setScalar(0.91)
    lorry(truck, large)
  }
  for (let i = 0; i < 19; i++) box(g, 0xbfb1a0, -317 + 35 * i, 1.4, -383, 34.4, 3.4, 8)
  for (const [x, z] of [
    [-96, -366],
    [-78, -364],
    [122, -366],
    [135, -365],
  ]) {
    const drum = local(g, x, 1, z)
    tube(drum, 0x383432, 0, 10, 0, 6.3, 20, 1, 16)
    for (const y of [1, 9, 17, 20]) tube(drum, iron, 0, y, 0, 6.65, 1, 1, 16)
  }
  for (const [x, z, number] of [
    [158, -358, 2],
    [-166, -361, 4],
    [296, -108, 2],
    [-312, 171, 2],
  ]) {
    for (let i = 0; i < number; i++) {
      const load = local(g, x + (i % 3) * 33, Math.floor(i / 3) * 28 + 0.9, z)
      load.rotation.y = random() * 0.25 - 0.12
      cargo(load, [0xa57a49, 0x665038, 0x685739, 0x58613b, 0x903b28][i])
    }
  }
  for (const child of g.children) {
    if (child.isGroup)
      child.traverse(o => {
        if (o.isMesh) o.userData.footprint = child.uuid
      })
  }
}
assembly(64, '装配厂 · 物资场', 701, 586, PI / 2, supply)
