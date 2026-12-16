import * as T from 'three'
import { PI, box, part, sides, tube } from '../../engine/kit.js'
import { shared } from '../buildings/utilities/shared.js'
import { plate } from '../buildings/machinery.js'
import { bevel } from './parts.js'
import { stud } from './castings.js'

const rubber = 0x211e20,
  black = 0x141419,
  graphite = 0x373539,
  iron = 0x514e4c,
  steel = 0x878580,
  silver = 0xd6d2c9,
  red = 0xe31910,
  crimson = 0xa4140d

// Side silhouettes, with a narrow polished edge along the folds.
function shell(g, color, z, depth, points) {
  const geo = shared('heavy/' + [depth, points], () => {
    const shape = new T.Shape(points.map(p => new T.Vector2(...p)))
    const shapeGeo = new T.ExtrudeGeometry(shape, {
      depth: depth - 0.6,
      bevelThickness: 0.3,
      bevelSize: 0.28,
      bevelSegments: 2,
    })
    return shapeGeo.translate(0, 0, 0.3 - depth / 2)
  })
  part(g, geo, color, 0, 0, z)
}
function runningGear(g, s) {
  const z = 24 * s
  shell(g, rubber, z, 12, [
    [-40, 1],
    [34, 1],
    [46, 7],
    [46, 11],
    [37, 17],
    [-46, 18],
    [-46, 8],
  ])
  function link(x, y, tilt) {
    box(g, graphite, x, y, z, 3.54, 1.42, 13.2).rotation.z = tilt
    plate(g, 0x413f3d, x, y + 0.31, z + s * 6.57, 3.18, 1.44, 0.68).rotation.z = tilt
  }
  for (let i = 0; i < 19; i++) link(i * 3.82 - 38.2, 1.12, 0)
  for (let i = 0; i < 4; i++) {
    link(34.1 + i * 3.56, 1.8 + i * 1.66, 0.46)
    link(-41.5 - i * 1.6, 2.42 + i * 3.18, -1.1)
  }
  for (const y of [8.6, 11.8]) {
    plate(g, black, 46.6, y, z, 2.25, 3.1, 13)
    for (const k of [-1, 0, 1]) plate(g, graphite, 47.76, y, z + k * 4.32, 0.81, 2.59, 3.84)
  }
  for (let j = 0; j < 6; j++) {
    const x = j * 12.1 - 34
    for (const [color, r, d] of [
      [black, 6.14, 6],
      [iron, 5.25, 6.45],
      [rubber, 4.52, 6.76],
      [steel, 3.86, 7],
      [silver, 2.27, 7.5],
      [graphite, 0.93, 7.85],
    ]) {
      tube(g, color, x, 7.4, z + s * d, r, 0.82, 1, 24).rotation.x = PI / 2
    }
    for (let k = 0; k < 6; k++) {
      const a = (PI * k) / 3
      stud(g, x + 3.1 * Math.cos(a), 7.4 + 3.1 * Math.sin(a), z + s * 7.42, 0.38, silver)
    }
  }
  shell(g, graphite, z, 14, [
    [-47, 12],
    [31, 12],
    [39, 9],
    [48, 13],
    [33, 23],
    [-42, 23],
  ])
  for (let i = 0; i < 5; i++) {
    const x = -34 + i * 14.75
    plate(g, silver, x, 16.32, s * 31.15, 14.48, 5.48, 1.3)
    plate(g, iron, x, 18.3, s * 31.9, 5, 1.5, 0.4)
    for (const k of sides) stud(g, x + 5.8 * k, 15, s * 31.87, 0.42, steel)
    plate(g, steel, x, 20, z, 14.52, 1.1, 15.2)
  }
  plate(g, silver, 35.8, 14.2, 31 * s, 10, 5.5, 1.2).rotation.z = -0.49
  plate(g, steel, 40, 18.2, z, 17, 1.8, 14.73).rotation.z = -0.57
  plate(g, graphite, 40, 19.1, z, 15.8, 1, 8.5).rotation.z = -0.57
  for (const k of sides) {
    plate(g, silver, 39.8, 19.27, z + k * 5.5, 16.6, 1.22, 2.5).rotation.z = -0.57
    stud(g, 44, 17, z + k * 5.5, 0.6, iron)
  }
  for (let i = 0; i < 6; i++) plate(g, steel, -16 + i * 4.68, 23.1, z, 4.43, 1.48, 12.6)
  for (const k of sides) plate(g, iron, -4, 24, z + k * 4, 25, 1.1, 1.28)
  // Two separate banks of scarlet panels, split at their real seams.
  shell(g, red, z, 15.9, [
    [-47, 13],
    [-44, 13],
    [-33, 21],
    [-33, 28],
    [-42, 28],
    [-47, 22],
  ])
  shell(g, crimson, z, 15.8, [
    [-32.15, 21],
    [-23, 21],
    [-23, 25],
    [-28, 28],
    [-32.15, 28],
  ])
  plate(g, iron, -45, 15, z, 2, 6, 14)
  for (const h of [8.8, 11.8]) plate(g, graphite, -46.25, h, z, 1.76, 2.77, 12.7)
  plate(g, steel, -44, 17, s * 32, 7, 5.5, 1.4).rotation.z = -0.1
  shell(g, red, z, 15.5, [
    [7, 21],
    [16, 21],
    [16, 27],
    [11, 26],
    [7, 23],
  ])
  shell(g, red, z, 15.5, [
    [16.7, 21],
    [28, 21],
    [28, 23],
    [24, 27],
    [16.7, 27],
  ])
  for (const x of [-35, 19]) {
    const y = x < 0 ? 28.3 : 27.3
    plate(g, 0x771b13, x, y, z, 4.35, 0.63, 2.78)
    plate(g, iron, x, y + 0.12, z, 3.72, 0.74, 2.18)
  }
  for (const k of sides) {
    plate(g, steel, -44.5, 23.14, z + k * 7.9, 1, 7, 0.8).rotation.z = -0.66
    plate(g, steel, 28, 21.5, z + k * 7.26, 3.5, 2.14, 0.91)
  }
  plate(g, iron, 29, 22, z, 2.7, 4.8, 12.1).rotation.z = -0.49
  plate(g, red, 29, 23.7, z, 3.4, 4.7, 12.6).rotation.z = -0.7
  for (const k of sides) {
    plate(g, iron, 24.5, 24.4, z + k * 7.85, 3.7, 2.6, 0.6).rotation.z = -0.74
    plate(g, crimson, -37, 24, z + k * 8.01, 8.1, 2.46, 0.63)
  }
  for (const [x, y] of [
    [-40, 28],
    [-29, 28],
    [20, 27],
    [12, 26],
  ]) {
    plate(g, crimson, x, y + 0.05, z, 1.8, 0.7, 11)
    for (const k of sides) stud(g, x, y + 0.38, z + k * 5, 0.52, steel)
    for (const k of sides) stud(g, x + k * 2.5, 22.7, s * 31.89, 0.48, steel)
  }
}
function deck(g) {
  bevel(g, graphite, 0, 5, 0, 87, 9, 38, 95, 41, 4)
  shell(g, iron, 0, 37, [
    [-46, 12],
    [48, 12],
    [48, 14],
    [32, 24],
    [-42, 24],
    [-46, 21],
  ])
  plate(g, graphite, 40, 19.5, 0, 18, 2, 17).rotation.z = -0.55
  plate(g, iron, 40, 20.63, 0, 14.4, 0.74, 14.1).rotation.z = -0.55
  for (const k of sides) {
    plate(g, steel, 38, 22.1, k * 6.66, 10, 0.46, 0.63).rotation.z = -0.55
    stud(g, 44, 18.64, k * 6.1, 0.56, graphite)
  }
  for (const s of sides) {
    plate(g, steel, 40, 19.67, 12 * s, 18.6, 2.7, 6.1).rotation.z = -0.55
    plate(g, silver, 41, 20.78, 12 * s, 14, 1.5, 4.4).rotation.z = -0.55
    plate(g, iron, 46, 16.6, s * 17, 7, 3, 2.4).rotation.z = -0.55
    for (const x of [36, 45]) stud(g, x, 22 - (x - 40) * 0.61, 12 * s, 0.6, graphite)
    plate(g, graphite, 29, 24, 12 * s, 6.8, 1.9, 6)
    plate(g, silver, 30, 25, 12 * s, 3.9, 1, 4.5)
    plate(g, steel, -44, 16, 16 * s, 6, 14, 2)
  }
  plate(g, black, -38, 24, 0, 13, 1.5, 29)
  plate(g, black, -46.3, 17, 0, 1.5, 11, 28)
  for (let j = -5; j <= 5; j++) {
    plate(g, iron, -38, 25, j * 2.43, 12, 1.4, 1.35)
    box(g, iron, -47, 17, j * 2.43, 0.88, 10, 0.78)
  }
  for (let j = -2; j <= 2; j++) box(g, steel, -47.5, 17 + j * 1.95, 0, 0.6, 0.51, 27)
  plate(g, iron, -46.6, 7.6, 0, 2.6, 6, 30)
  plate(g, graphite, -48, 7.6, 0, 0.8, 4, 19)
  for (const k of sides) stud(g, -48.3, 7.6, k * 11, 0.72, steel)
  for (const y of [10.5, 23]) plate(g, steel, -47, y, 0, 1.4, 2, 32)
  tube(g, black, -4, 25, 0, 20, 3.6, 1, 40)
  tube(g, steel, -4, 26.8, 0, 19, 1, 1, 40)
}
function crown(g, s) {
  const z = s * 6.28
  shell(g, iron, z, 11.8, [
    [-20, 28],
    [21, 28],
    [21, 34],
    [13, 40],
    [-8, 40],
    [-20, 35],
  ])
  shell(g, 0x64615c, z, 9.3, [
    [4, 39.4],
    [13, 39.4],
    [21, 34],
    [21, 35.4],
    [13, 41],
    [4, 41],
  ])
  plate(g, iron, -2, 40, z, 11, 1.4, 10.6)
  for (const x of [-5, 1, 6, 12]) stud(g, x, x > 4 ? 41.38 : 40.76, z + s * 3.48, 0.45, iron)
  plate(g, steel, -11, 39, z, 6, 1.37, 9.7).rotation.z = 0.39
  plate(g, steel, 20, 32.8, z, 6.4, 9.2, 10.76)
  for (const [x, r, len, c] of [
    [24, 4.3, 3, graphite],
    [26, 3.8, 1.2, steel],
    [46, 2.81, 41, graphite],
    [44, 2.95, 0.6, iron],
    [61, 3, 1, black],
    [65, 3.27, 6, graphite],
    [68, 3.09, 0.6, steel],
    [68.35, 2.25, 0.25, black],
  ]) {
    tube(g, c, x, 32.9, z, r, len, 1, 32).rotation.z = PI / 2
  }
  plate(g, iron, 1, 33, 16.2 * s, 5.1, 3.6, 1)
  for (const x of [3, 10]) stud(g, x, 32.4, 16.33 * s, 0.58, steel)
  shell(g, graphite, 14 * s, 4.3, [
    [-17, 28],
    [14, 28],
    [14, 34],
    [7, 37],
    [-15, 37],
  ])
  shell(g, steel, 15 * s, 3.2, [
    [-13, 31],
    [-3, 31],
    [-3, 37],
    [-9, 37],
    [-13, 34],
  ])
  plate(g, crimson, -22, 31, 11 * s, 11.4, 8.4, 13.2)
  plate(g, red, -22, 35, 11 * s, 11.75, 3.4, 13.55)
  plate(g, iron, -25.5, 34.4, 17.83 * s, 1.6, 5.1, 0.69)
  plate(g, steel, -27.9, 33, 13 * s, 0.83, 2.2, 4.1)
  for (const k of sides) stud(g, -22 + 4 * k, 33, 17.8 * s, 0.69, steel)
  for (const [y, r, h, c] of [
    [37, 2.74, 2, iron],
    [39, 1.72, 3.4, graphite],
    [46, 0.65, 14, black],
    [53, 1.04, 2, steel],
  ]) {
    tube(g, c, -23, y, 12 * s, r, h, 1, 12)
  }
}
export function heavyTank(g) {
  deck(g)
  bevel(g, graphite, -3, 27, 0, 51, 7, 31, 46, 31, 5)
  plate(g, iron, -14, 34, 0, 20, 4, 11)
  plate(g, graphite, -22, 30, 0, 10, 6, 9)
  plate(g, red, -26, 32, 0, 3.8, 3, 6.6)
  plate(g, steel, 10, 37, 0, 12, 1.6, 2.2)
  for (const k of sides) {
    plate(g, iron, 10, 33, 16.3 * k, 6.8, 1.6, 1)
    plate(g, graphite, 3, 21, 31.72 * k, 7.4, 1.55, 1.12)
  }
  for (const s of sides) {
    runningGear(g, s)
    crown(g, s)
  }
}
