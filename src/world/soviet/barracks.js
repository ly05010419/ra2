import * as T from 'three'
import { PI, beam, box, part, sides, tube, vec } from '../../engine/kit.js'
import { cloth } from '../buildings/architecture/standards.js'
import { rail } from '../buildings/architecture/shared.js'
import { local } from '../buildings/utilities/shared.js'
import { bevel, brass, coal, gate, grille, iron, pale, port, red, star, steps, wine, zinc } from './parts.js'

// Cast figure of a standard bearer. Each bent limb follows three joints,
// with flared boot cuffs, a belted tunic and a separate helmet rim.
function monument(parent) {
  const g = local(parent, 0, 81, 0)
  g.rotation.y = 0.31
  const bronze = 0x9b754c,
    patina = 0x61563f,
    light = 0xc39c69
  const sphere = new T.SphereGeometry(1, 14, 9)
  const round = (at, w, h, d, c = bronze) => part(g, sphere, c, ...at, w, h, d)
  function casting(a, b, r, top, c = bronze) {
    const axis = vec(...b).sub(vec(...a))
    const mid = vec(...a).addScaledVector(axis, 0.5)
    const m = tube(g, c, mid.x, mid.y, mid.z, r, axis.length() + 1, top / r, 12)
    m.quaternion.setFromUnitVectors(vec(0, 1, 0), axis.normalize())
  }
  for (const s of sides) {
    const x = s * 10,
      z = s * 15
    const knee = [x, 30, z + 6],
      hip = [s * 7, 53, 0]
    round([x, 4, z + 4], 6, 5, 11, patina)
    box(g, patina, x, 1, z + 4, 11, 2, 20)
    casting([x, 5, z], knee, 4.6, 6, patina)
    casting([x, 20, z + 4], [x, 24, z + 5], 6.5, 6.8, light)
    round(knee, 6, 6, 6)
    casting(knee, hip, 6, 8.5)
  }
  bevel(g, bronze, 0, 45, 0, 38, 17, 28, 26, 19, 7)
  bevel(g, patina, 0, 61, 0, 30, 5, 22, 30, 22, 6)
  box(g, light, 0, 63, 12, 8, 5, 2)
  bevel(g, bronze, 0, 66, 0, 28, 23, 20, 39, 23, 7)
  for (const s of sides) {
    beam(g, light, vec(9 * s, 87, 11), vec(5 * s, 67, 10), 3, 2)
    box(g, patina, 10 * s, 70, 10, 7, 6, 4)
    round([s * 17, 84, 0], 7, 7, 8)
  }
  const salute = [-8, 103, 10],
    hand = [30, 90, 20]
  for (const [shoulder, elbow, fist] of [
    [[-17, 84, 0], [-31, 91, 9], salute],
    [[17, 84, 0], [24, 73, 9], hand],
  ]) {
    casting(shoulder, elbow, 7, 5.6)
    round(elbow, 5.6, 5.6, 5.6)
    casting(elbow, fist, 5.5, 4.2)
    round(fist, 4.5, 4.6, 5, light)
  }
  tube(g, patina, 0, 90, 0, 7, 9)
  round([0, 99, 1], 8.3, 11, 9)
  bevel(g, bronze, 0, 91, 5, 10, 11, 8, 15, 9, 2)
  round([0, 98, 10], 1.8, 2.4, 2, light)
  round([0, 106, 0], 10, 8, 11, patina)
  round([0, 104, 1], 11, 2, 13, light)
  star(g, 0, 108, 11, 3.8, 0, brass)
  const pole = local(g, 30, 0, 20)
  pole.rotation.y = 0.42
  tube(pole, light, 0, 73, 0, 1.8, 146, 1, 12)
  tube(pole, brass, 0, 149, 0, 3.9, 10, 0.05, 12)
  cloth(pole, 144, 63, 31, false)
}

export function barracks(g) {
  bevel(g, iron, 0, 0, 0, 210, 11, 170, 207, 167, 18)
  bevel(g, 0xaaa090, 0, 11, 0, 196, 39, 154, 180, 135, 13)
  bevel(g, wine, 0, 50, 0, 190, 7, 144, 191, 145, 12)
  bevel(g, zinc, 0, 57, 0, 195, 5, 148, 192, 145, 11)
  bevel(g, iron, 0, 62, 0, 185, 3, 139, 184, 138, 10)
  for (const s of sides) {
    const f = local(g, 0, 0, 0)
    if (s < 0) f.rotation.y = PI
    gate(f, 78, 43, 43, 14)
    steps(f, 84, 52, 5)
    for (const d of sides) {
      const x = d * 56
      port(f, x, 38, 74, 40, 13)
      box(f, red, x, 22, 77, 39, 4, 3)
      bevel(f, zinc, 32 * d, 11, 77, 15, 49, 21, 12, 14, 3)
      box(f, wine, 32 * d, 36, 86, 8, 43, 4).rotation.x = -0.07
      box(f, brass, 32 * d, 53, 87, 9, 3, 3)
    }
    box(f, red, 0, 55, 80, 74, 12, 17)
    star(f, 0, 56, 89, 12, 0, brass)
    for (const z of [-38, 0, 38]) grille(f, 95, 32, z, 28, 22, PI / 2)
    rail(f, 89, -47, 89, 47, 63, 10)
    const chest = local(f, 64, 65, 0)
    box(chest, iron, 0, 3, 0, 36, 6, 74)
    for (let i = -5; i <= 5; i++) box(chest, zinc, 0, 7, i * 6, 33, 3, 3)
    for (const z of [-52, 52]) {
      box(f, red, 62, 65, z, 47, 3, 10)
      for (let j = 0; j < 4; j++) tube(f, pale, 45 + j * 11, 67, z, 1.6, 2, 1, 8)
    }
  }
  bevel(g, coal, 0, 65, 0, 94, 5, 103, 93, 102, 12)
  bevel(g, 0x92867b, 0, 70, 0, 87, 9, 95, 76, 80, 10)
  bevel(g, brass, 0, 79, 0, 77, 2, 82, 76, 81, 9)
  monument(g)
}
