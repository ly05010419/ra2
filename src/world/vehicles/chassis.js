// Fabricate the common chassis from a series of clipped horizontal sections.
import * as T from 'three'
import { PI, box, part, tube } from '../../engine/kit.js'
export function proceduralVehicle(hull, turret, index) {
  const tracked = index < 3,
    cargo = index >= 5
  const section = (x0, x1, z, y, chamfer) => [
    [x0 + chamfer, y, -z],
    [x1 - chamfer, y, -z],
    [x1, y, -z + chamfer],
    [x1, y, z - chamfer],
    [x1 - chamfer, y, z],
    [x0 + chamfer, y, z],
    [x0, y, z - chamfer],
    [x0, y, -z + chamfer],
  ]
  function press(parent, paint, sections) {
    const vertices = sections.flatMap(row => section(...row)).flat(),
      indices = []
    for (let row = 1; row < sections.length; row++)
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8,
          a = (row - 1) * 8,
          b = row * 8
        indices.push(a + i, b + i, b + j, a + i, b + j, a + j)
      }
    const last = (sections.length - 1) * 8
    for (let i = 1; i < 7; i++) indices.push(0, i, i + 1, last, last + i + 1, last + i)
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geometry.setIndex(indices)
    // Flat facets retain the hard edges of a pressed steel chassis.
    const solid = geometry.toNonIndexed()
    geometry.dispose()
    solid.computeVertexNormals()
    return part(parent, solid, paint, 0, 0, 0)
  }
  const gunmetal = 0x32353a,
    steel = 0xa4aaba,
    edge = 0xd4dce4,
    enamel = 0x405e8a
  const wide = cargo ? 34 : tracked ? 22.5 : 23.4
  press(hull, gunmetal, [
    [-36, 33, wide - 2, 3.8, 5],
    [-42, 40, wide, 8.6, 6],
    [-42, 39, wide, 13.7, 6],
  ])
  press(hull, cargo ? 0x8e815f : tracked ? 0x959a9e : 0x9fa1a2, [
    [-40, 42, wide, 10, 5],
    [-42, 42, wide + 1, 19.5, 6],
    [-37, 39, wide - 0.5, 23, 5],
    [-32, 27, wide - 4, tracked ? 27.7 : 32, 6],
  ])
  for (const side of [-1, 1]) {
    const z = side * (wide + (tracked || cargo ? 2 : -0.72))
    if (tracked) {
      press(hull, 0x3e4148, [
        [-36, 39, 3.7, 1.1, 4],
        [-41.5, 43, 4.8, 5.1, 5],
        [-42, 43, 4.8, 15.2, 5],
        [-37, 39, 3.7, 19.1, 5],
      ]).position.z = z
      for (let i = 0; i < 17; i++) {
        const x = -37 + i * 4.71
        for (const y of [1.6, 18.6]) box(hull, i % 3 === 0 ? 0x76808a : 0x505054, x, y, z, 4.32, 0.93, 9.24)
      }
      for (let i = 0; i < 7; i++) {
        const x = -32 + i * 10.45
        tube(hull, 0x55595e, x, 7.56, z + side * 4.23, 4.2, 1.3, 0.96, 14).rotation.x = PI / 2
        tube(hull, 0x82858b, x, 7.58, z + side * 4.94, 1.92, 0.34, 1, 10).rotation.x = PI / 2
      }
      box(hull, 0x8995a2, -1.7, 18.7, side * 27.4, 78.5, 2.1, 1.64)
    } else {
      const r = cargo ? 10.3 : 9.2
      for (const x of [-29, -3, 24]) {
        const tire = tube(hull, 0x353536, x, r + 1.1, z, r, 7.9, 0.95, 24)
        tire.rotation.x = PI / 2
        tube(hull, 0x737576, x, r + 1.1, z + side * 4.15, r * 0.53, 0.85, 1, 16).rotation.x = PI / 2
      }
    }
    const light = box(hull, edge, 40, 15.2, side * (wide - 5), 2.1, 4.9, 7.7)
    light.rotation.z = -0.42
  }
  if (tracked) {
    tube(hull, 0x283953, -2, 28.6, 0, 19.9, 4.2, 1, 28)
    tube(turret, 0x6a7c8c, -1.2, 36.2, 0, 16.3, 3.6, 0.9, 12)
    const barrel = tube(turret, 0x929eaf, 37, 38.52, 0, 2.1, 54.1, 0.88, 14)
    barrel.rotation.z = PI / 2
    tube(turret, edge, 61.5, 38.52, 0, 2.7, 4.5, 1, 12).rotation.z = PI / 2
    tube(turret, gunmetal, 63.85, 38.52, 0, 1.46, 0.46, 1, 12).rotation.z = PI / 2
    press(turret, steel, [
      [9, 26, 6, 32.4, 2],
      [9, 27, 6.8, 36.4, 2],
      [12, 24, 5.1, 42, 2],
    ])
  } else if (cargo) {
    press(hull, 0x625645, [
      [-41, 11, 31, 26, 3],
      [-41, 11, 32.4, 29, 3],
      [-41, 11, 32.3, 50.2, 2],
      [-38, 10, 31.1, 52, 2],
    ])
    for (const s of [-1, 1]) {
      for (const y of [33.8, 40.5, 48.6]) box(hull, 0x665742, -15, y, s * 34, 48, 1.7, 1.8)
      for (const x of [-36, -28, -8, 3, 7]) box(hull, 0x877456, x, 41.1, s * 34, 1.4, 17.2, 1.7)
      for (const z of [-19, 0, 19]) box(hull, 0x776951, -41, 40, z, 2.1, 17, 1.8)
    }
    press(hull, 0x5b6885, [
      [12, 43, 32, 25, 4],
      [12, 44, 33.3, 39.4, 4],
      [14, 38, 29, 47.8, 6],
    ])
    box(hull, 0x3e4b54, 42.7, 37.4, 0, 1.6, 9, 47).rotation.z = 0.22
    for (const z of [-29, 0, 29]) box(hull, 0x232931, -14, 52.4, z, 40, 1.1, 1.5)
  } else {
    press(hull, 0xa7b0be, [
      [-37, 31, 20, 22, 4],
      [-36, 31, 22, 27, 4],
      [-29, 19, 18, 35.6, 4],
    ])
    tube(turret, enamel, -7, 37, 0, 20, 6, 0.96, 24)
    for (const s of [-1, 1]) {
      press(turret, 0x858f9e, [
        [-27, 8, 11, 40, 2],
        [-29, 9, 12.4, 43, 2],
        [-28, 8, 12.4, 58, 2],
        [-26, 6, 11, 62, 2],
      ]).position.z = s * 11
      for (const u of [-5, 5])
        for (const v of [46, 55]) {
          box(turret, 0x414754, 9.3, v, s * 11 + u, 1, 6.4, 7)
          tube(turret, 0x282e36, 10, v, s * 11 + u, 2.44, 1, 1, 8).rotation.z = PI / 2
        }
    }
  }
  return 1.1
}
