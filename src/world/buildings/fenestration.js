// The folded metal around the glazing is continuous around the vault.
// These trims are installed on both walls of each building.
import * as T from 'three'
import { PI, base, beam, box, ground, part, tube, vec } from '../../engine/kit.js'
import { foliageMesh } from '../layout.js'
{
  const at = (u, v) => base.children.find(o => o.isGroup && o.position.distanceToSquared(ground(u, v)) < 0.001)
  const blueTrim = 0x335ca1,
    polished = 0xc4d1db,
    latch = 0x7d91a7,
    seal = 0x22252a
  const tenements = at(333, 397)
  for (const house of tenements.children.filter(o => o.isGroup && Math.abs(o.position.x) === 51)) {
    // Formed seams and maintenance straps. The inner roof is radius 45.
    for (const z of [-17, -96]) {
      const band = new T.CylinderGeometry(47.32, 47.32, 5.3, 48, 1, true, -PI * 0.5, PI)
      part(house, band, blueTrim, 0, 37, z).rotation.x = -PI / 2
      for (let j = 1; j < 16; j++) {
        const a = (PI * j) / 16
        tube(house, polished, 47.32 * Math.cos(a), 37 + 47.32 * Math.sin(a), z, 0.75, 0.91, 1, 7).rotation.z =
          a - PI / 2
      }
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const z = -12 - j * 20
        for (const dir of [-1, 1]) {
          box(house, blueTrim, 51.28 * side, 23, z + dir * 6.92, 1.3, 22.9, 1.49)
          box(house, latch, 52 * side, 23, z + dir * 5.7, 0.93, 21, 0.75)
        }
        box(house, seal, 51.6 * side, 33, z, 1.88, 1.49, 10.43)
        box(house, latch, 51.8 * side, 14, z, 1.88, 1.24, 10.48)
      }
      for (let i = 0; i < 14; i++) {
        const y = 9.02 + 2.7 * i
        const width = Math.sqrt(Math.max(3, 20 * 20 - Math.max(0, y - 28) ** 2)) - 1
        box(house, latch, side * (width * 0.5 + 1), y, 12.57, width, 0.48, 0.64).rotation.x = 0.23
      }
      const size = 4
      for (let i = 0; i < 5; i++) {
        const ped = box(house, i % 2 ? seal : 0x967336, side * (2.54 + i * 4.85), 7, 34.38, size, 2.1, 1.3)
        ped.rotation.z = 0.12
      }
    }
  }
  const garage = at(1166.75, 495.77)
  // Separate sheets of laminated glass, enclosed by the two arch frames.
  const t = z => Math.max(0, Math.min(1, (z + 26) / 29))
  function canopy(angle, z, r) {
    const u = t(z),
      k = u * u * (3 - 2 * u),
      x = r * Math.cos(angle)
    const lift = 48 + r * 0.73 * Math.sin(angle) * (1 - (0.108 + 0.00076 * x) * k)
    return [x + (-3.35 - 0.014 * x) * k, lift, z]
  }
  const glass = [],
    edge = []
  function strip(out, a, b, c, d) {
    out.push(...a, ...b, ...c, ...a, ...c, ...d)
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * PI + 0.031,
      b = ((i + 1) / 16) * PI - 0.031
    for (let j = 0; j < 5; j++) {
      const k = -19.73 + j * 3.04
      strip(glass, canopy(a, k, 88.82), canopy(a, k + 3.04, 88.82), canopy(b, k + 3.04, 88.82), canopy(b, k, 88.82))
      strip(
        edge,
        canopy(a, k, 89.07),
        canopy(a, k + 3.04, 89.07),
        canopy(a + 0.008, k + 3.04, 89.07),
        canopy(a + 0.008, k, 89.07),
      )
    }
  }
  part(garage, foliageMesh(glass), 0x255eac, 0, 0, 0)
  part(garage, foliageMesh(edge), latch, 0, 0, 0)
  // A box beam spanning the inner bay leaves room to drive through.
  for (const z of [-12.6, -40.2]) {
    box(garage, seal, 0, 85.45, z, 80, 4.36, 5.5)
    box(garage, latch, 0, 83.37, z, 81, 0.98, 6.43)
    for (const s of [-1, 1]) {
      beam(garage, 0x363941, vec(s * 60, 65, z), vec(s * 39, 85, z), 4, 4)
      beam(garage, latch, vec(s * 59, 64, z + 2.7), vec(s * 39, 83, z + 2.7), 0.67, 0.88)
    }
  }
  // The recess below each raised cap is dark. Narrow strips of zinc
  // extend down the side of the trays, with a bright turned lip.
  for (let i = 0; i < 6; i++) {
    const z = -32.7 - i * 29.12
    for (let j = 0; j < 3; j++) box(garage, seal, 12.13 + 5.73 * j, 119.45, z, 2.84, 0.85, 18.19)
    for (const s of [-1, 1]) box(garage, polished, -18 * s, 119.05, z - 12.4, 1.26, 0.9, 22.7)
  }
  for (const s of [-1, 1]) {
    const rail = tube(garage, polished, 19.5 * s, 119.22, -116, 0.58, 187, 1, 8)
    rail.rotation.x = PI * 0.5
  }
}
