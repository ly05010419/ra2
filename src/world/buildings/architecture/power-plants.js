// Coil covers, collars, feed pipes and spacers on the two energy units.
import * as T from 'three'

// Raised coil covers, collars, feed pipes and ceramic spacers around each
// energy unit. The reference mesh uses a slightly different scale and yaw
// at each station, so these fittings share its local transform.
import { PI, ball, beam, box, group, part, sides, tube, vec } from '../../../engine/kit.js'
import { collar, gunmetal, pipe, ring, section, steelwork } from './shared.js'
for (const [u, v, yaw, w, h] of [
  [504.42, 742.39, -0.138, 0.987, 0.984],
  [793.07, 918.82, -0.135, 0.991, 0.988],
]) {
  const g = group(u, v, yaw + PI / 4)
  g.scale.set(w, h, w)
  for (const [x, z, height] of [
    [-38, 27, 143],
    [38, 27, 139],
    [2, -49, 139],
  ]) {
    collar(g, 0xbec9d9, x, height + 1.6, z, 15.2)
    ring(g, 0x243650, x, height - 3.8, z, 15.9, 0.97)
    ring(g, 0x8597ae, x, height - 5.3, z, 14.4, 0.74)
    for (let j = 0; j < 12; j++) {
      const a = (PI * j) / 6
      tube(g, 0x606d7b, x + 12.4 * Math.cos(a), height + 2.01, z + 12.4 * Math.sin(a), 0.84, 0.85, 1, 6)
    }
  }
  for (const s of sides) {
    const x = s * 38,
      z = 27
    const shroud = section('shroud', () => new T.CylinderGeometry(1, 1, 1, 22, 1, true, -0.69, 1.38))
    const collar = section('collar', () => new T.CylinderGeometry(1, 1, 1, 24, 1, true, -0.83, 1.66))
    const cap = new T.Group()
    cap.position.set(x, 0, z)
    cap.rotation.y = s * 0.48
    g.add(cap)
    part(cap, collar, gunmetal, 0, 58, 0, 23.65, 33, 23.65)
    part(cap, shroud, 0x293f65, 0, 58, 0, 24.3, 30, 24.3)
    for (const y of [42, 74]) ring(g, 0x6a7280, x, y, z, 24.05, 0.72)
    for (const a of [-0.7, 0.7]) {
      const px = 24.2 * Math.sin(a),
        pz = 24.2 * Math.cos(a)
      tube(cap, steelwork, px, 58, pz, 0.9, 31, 1, 8)
      for (const y of [45, 71]) part(cap, ball, 0x929996, px, y, pz, 1.28, 1.28, 1.28)
    }
    for (const j of [40, 76, 94]) ring(g, gunmetal, x, j, z, j === 94 ? 15.6 : 23.6, 1)
    for (let j = 0; j < 20; j++) {
      const a = (PI * j) / 10
      box(g, 0x665f50, x + 20 * Math.sin(a), 34, z + 20 * Math.cos(a), 1.85, 10, 1.4).rotation.y = a
    }
    for (const offset of [-6, 6])
      pipe(
        g,
        gunmetal,
        [
          [s * 53, 112, z + offset],
          [s * 59, 105, z + offset],
          [s * 61, 96, z + offset],
          [s * 61, 81, z + offset],
        ],
        1.15,
        7,
      )
    for (const j of [17, 30, 43, 56]) {
      const x = s * (16 - j * 0.105)
      box(g, gunmetal, x, j, 34, 4, 8, 7).rotation.z = s * 0.12
      tube(g, 0x897a62, x, j, 38, 1.35, 1.2, 1, 6).rotation.x = PI / 2
    }
    beam(g, gunmetal, vec(16 * s, 11, 34), vec(9 * s, 63, 34), 3, 3)
  }
  for (let i = 0; i < 6; i++) box(g, 0x353639, 0, 15 + i * 9, 39.6, 25 - i, 3.8, 4)
  for (const y of [71, 75, 80]) ring(g, gunmetal, 0, y, 0, 31 - (y - 71) * 0.25, 1.25)
  ring(g, 0x76452c, 0, 83, 0, 14, 1.05)
  // The heated opening narrows towards the bright centre. Small clips
  // hold the flared lining under the upper hoop.
  collar(g, 0xc57840, 0, 82.8, 0, 13.2)
  ring(g, 0x713b21, 0, 82.9, 0, 9.3, 0.57)
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8
    box(g, 0x453e38, 29 * Math.sin(a), 90.9, 29 * Math.cos(a), 1.7, 1.8, 3.8).rotation.y = a
  }
}
