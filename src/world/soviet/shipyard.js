import * as T from 'three'
import { PI, beam, box, part, sides, tube, vec } from '../../engine/kit.js'
import { foundationScale } from '../buildings/footprints.js'
import { bevel } from './parts.js'
import {
  local,
  plate,
  drum,
  radial,
  rod,
  stud,
  fasteners,
  elbow,
  flange,
  steel,
  iron,
  shadow,
  red,
  panel,
} from './energy/shared.js'

const yellow = 0xfac049,
  bronze = 0xa57953,
  trim = 0xd7b794

function platform(g) {
  for (const x of sides)
    for (const z of sides) {
      const foot = local(g, x * 274, 0, z * 274)
      drum(foot, steel, 47, -24, 104)
      for (const y of [10, 87]) {
        drum(foot, shadow, 49, y - 15, y + 15)
        drum(foot, steel, 51, y - 13, y + 13)
        radial(foot, 10, 0, p => stud(p, 0, y, 50, 5))
      }
      bevel(foot, iron, 0, 100, 0, 88, 78, 88, 88, 88, 19)
      bevel(foot, steel, 0, 151, 0, 92, 26, 92, 92, 92, 19)
      stud(foot, 0, 177, 0, 7)
    }
  bevel(g, iron, 0, 89, 0, 608, 76, 608, 608, 608, 20)
  bevel(g, steel, 0, 161, 0, 619, 17, 619, 619, 619, 23)
  for (let i = -4; i < 4; i++)
    for (let j = -4; j < 4; j++) {
      if (Math.abs(i + 0.5) + Math.abs(j + 0.5) === 7) continue
      box(g, (i + j) % 3 ? steel : 0xaaa19b, (i + 0.5) * 75, 179, (j + 0.5) * 75, 74, 3, 74)
    }
  radial(g, 4, 0, p => {
    for (const y of [105, 147]) {
      plate(p, red, 0, y, 310, 537, 18, 12)
      for (let x = -246; x <= 246; x += 41) stud(p, x, y, 316, 3.8)
    }
    for (const x of sides) {
      const axle = local(p, x * 140, 105, 311)
      axle.rotation.z = PI / 2
      drum(axle, steel, 17, -37, 37)
      for (const a of [-35, 0, 35]) drum(axle, iron, 19, a - 3, a + 3)
      stud(p, x * 275, 164, 321, 7)
      stud(p, x * 275, 111, 319, 7)
    }
    for (let i = -3; i <= 3; i++) stud(p, i * 76, 179, 304, 3)
  })
  bevel(g, iron, 31, 180, 0, 314, 35, 182, 308, 176, 12)
  for (let i = -2; i <= 2; i++)
    for (const s of sides) {
      box(g, steel, 31 + i * 60, 216, s * 43, 59, 5, 85)
      stud(g, 31 + i * 60, 219, s * 79, 2.6)
    }
  for (const [x, z, yaw] of [
    [0, 85, 0],
    [183, 0, PI / 2],
    [-78, 85, 0],
  ]) {
    const stair = local(g, x, 180, z)
    stair.rotation.y = yaw
    for (let i = 0; i < 9; i++) box(stair, iron, 0, 34 - 4 * i, 5 + i * 9, 67, 6, 9)
    for (const s of sides) beam(stair, steel, vec(s * 34, 38, 0), vec(s * 34, 3, 84), 10, 10)
  }
}

function housings(g) {
  for (const s of sides) {
    const vent = local(g, s * 198, 180, 197)
    // Paired front intake hoods above a recessed frame.
    for (let i = 0; i < 2; i++)
      for (let j = -1; j <= 1; j++) {
        panel(vent, i ? trim : bronze, 43 * j, 14 + 28 * i, 0, 42, 27, 118, 2.5)
      }
    box(vent, shadow, 0, 78, 0, 100, 47, 94)
    for (const a of sides) for (const b of sides) plate(vent, iron, 49 * a, 78, 48 * b, 15, 51, 14)
    panel(vent, yellow, 0, 118, 0, 136, 41, 131)
    const hood = local(vent, 0, 165, 0)
    hood.rotation.x = 0.54
    const wedge = new T.Shape()
    wedge.moveTo(-34, 134)
    wedge.lineTo(62, 134)
    wedge.lineTo(62, 190)
    wedge.closePath()
    const cheek = new T.ExtrudeGeometry(wedge, { depth: 122, bevelEnabled: false })
    part(vent, cheek, yellow, -61, 0, 0).rotation.y = PI / 2
    for (const a of sides) {
      for (const b of sides) {
        stud(vent, 61 * a, 144, b * 12, 3)
        stud(vent, 64 * a, 43, b * 46, 3)
      }
      stud(vent, 61 * a, 173, -48, 3)
      for (const y of [26, 67, 156, 193]) for (const b of sides) stud(g, s * 187 + 64 * a, 180 + y, -209 + 30 * b, 2.7)
    }
    plate(hood, yellow, 0, -6, 0, 137, 24, 156)
    plate(hood, shadow, 0, 6, 0, 99, 5, 126)
    for (let i = -3; i <= 3; i++) {
      plate(hood, red, 0, 14, i * 17, 98, 8, 19).rotation.x = 0.48
    }
    for (const a of sides) {
      plate(hood, red, 47 * a, 12, 0, 7, 10, 124)
      for (const b of sides) stud(hood, 57 * a, 6, b * 66, 4, iron)
    }
    flange(vent, 61 * s, 25, 0, 26, [s, 0, 0])
    elbow(
      vent,
      [
        [73 * s, 25, 0],
        [98 * s, 22, 0],
        [109 * s, 1, 0],
        [109 * s, -38, 0],
      ],
      15,
      iron,
    )
    const tower = local(g, 187 * s, 180, -209)
    box(tower, shadow, 0, 107, 0, 118, 202, 68)
    for (let i = 0; i < 9; i++) {
      const opening = i === 4 || i === 5
      const count = i % 2 ? 3 : 2
      const w = 130 / count
      for (let j = 0; j < count; j++) {
        if (opening) continue
        const x = (j - (count - 1) / 2) * w
        panel(tower, (i + j) % 3 ? bronze : 0xb68f69, x, 12 + 23 * i, 0, w - 1, 22.4, 87, 2.3)
      }
      if (opening) for (const a of sides) plate(tower, bronze, 52 * a, 12 + i * 23, 0, 26, 22, 89)
    }
    for (const a of sides) {
      plate(tower, 0x714931, 0, 211, a * 40, 140, 17, 14)
      panel(tower, red, 66 * a, 70, 37, 8, 139, 14, 1.9)
    }
    bevel(tower, red, 0, 210, 0, 127, 13, 70, 104, 53)
    for (const x of [-38, 0, 38]) stud(tower, x, 223, 0, 3)
    elbow(
      g,
      [
        [64 * s, 232, -184],
        [90 * s, 232, -184],
        [108 * s, 221, -184],
        [108 * s, 180, -184],
      ],
      10,
      iron,
    )
    tube(g, steel, 108 * s, 186, -184, 18, 9)
  }
  const tank = local(g, 0, 232, -184)
  tank.rotation.z = PI / 2
  drum(tank, 0x86803e, 46, -61, 61)
  for (const s of sides) {
    drum(tank, 0x716b37, 39, 61 * s - 7, 61 * s + 7)
    drum(tank, iron, 48, 45 * s - 3, 45 * s + 3)
    fasteners(tank, 66 * s, 32, 8, 2.4)
  }
}

function crane(g) {
  const mast = local(g, -202, 0, 0)
  bevel(mast, iron, 0, 180, 0, 159, 68, 184, 158, 183, 12)
  bevel(mast, steel, 0, 248, 0, 162, 28, 187, 127, 151, 12)
  radial(mast, 4, 0, (p, i) => {
    const z = i % 2 ? 80 : 92
    for (const x of [-41, 0, 41]) panel(p, shadow, x, 221, z, 38, 24, 4, 2.3)
  })
  drum(mast, 0x767370, 69, 273, 509, 0.73)
  for (const s of sides) {
    const skin = new T.CylinderGeometry(51, 66, 182, 14, 1, true, 0, PI * 0.48)
    part(mast, skin, red, 0, 414, 0).rotation.y = s === 1 ? 0 : PI
  }
  radial(mast, 8, 0, p => {
    beam(p, iron, vec(0, 272, 68), vec(0, 385, 60), 10, 12)
    stud(p, 0, 284, 72, 4)
    stud(p, 0, 377, 65, 4)
    stud(p, 0, 490, 52, 3)
  })
  drum(mast, steel, 65, 378, 387)
  drum(mast, shadow, 55, 501, 512)
  drum(mast, steel, 59, 512, 523)
  fasteners(mast, 523, 53, 14, 3)
  const head = local(mast, 0, 0, 0)
  head.rotation.y = 0.23
  plate(head, iron, -23, 558, 0, 188, 77, 114)
  bevel(head, yellow, -132, 459, 0, 81, 151, 115, 113, 130, 12)
  for (const s of sides) {
    panel(head, yellow, -133, 561, s * 63, 102, 83, 10, 4)
    panel(head, yellow, -130, 495, s * 58, 73, 55, 10, 3)
    const drumAxis = local(head, -46, 550, s * 74)
    drumAxis.rotation.z = PI / 2
    drum(drumAxis, steel, 31, -55, 55)
    for (const y of [-51, -17, 17, 51]) drum(drumAxis, iron, 33, y - 3, y + 3)
    fasteners(drumAxis, -55, 24, 9, 2.7)
    drum(drumAxis, iron, 14, -67, -55)
    for (const t of sides) {
      const base = vec(t * 74, 621, s * 54)
      beam(head, iron, base, vec(-5, 729, s * 18), 12)
      beam(head, iron, base, vec(t * 64, 538, s * 54), 11)
      if (t > 0) beam(head, iron, base, vec(-74, 621, s * 54), 12)
      beam(head, iron, base, vec(-t * 63, 550, s * 54), 8)
      stud(head, base.x, base.y, s * 61, 5)
    }
    beam(head, iron, vec(-148, 604, s * 45), vec(-5, 725, s * 17), 11)
    rod(head, shadow, vec(-4, 734, s * 13), vec(419, 648, s * 23), 2.6)
    beam(head, iron, vec(-4, 722, s * 19), vec(-4, 611, s * 49), 9)
  }
  for (const [x, y, r] of [
    [-5, 724, 18],
    [646, 630, 18],
  ]) {
    tube(head, shadow, x, y, 0, r, 38).rotation.x = PI / 2
    for (const s of sides) {
      tube(head, steel, x, y, s * 20, r, 5).rotation.x = PI / 2
      stud(head, x, y, s * 23, 8, iron)
    }
  }
  jib(head)
}

function jib(g) {
  const point = (i, s, t) => vec(67 + 52.5 * i, 609 + i * 1.9 + t * (36 - i * 2), s * (43 - 2.6 * i))
  for (const s of sides) {
    for (const t of sides) {
      beam(g, yellow, point(0, s, t), point(11, s, t), 10)
      for (let i = 0; i <= 11; i++) {
        const a = point(i, s, t)
        stud(g, a.x, a.y, a.z + 5 * s, 2.7, iron)
        if (i === 11) continue
        beam(g, yellow, a, point(i + 1, s, -t), 5)
        if (s === (i % 2 ? 1 : -1)) beam(g, yellow, a, point(i + 1, -s, t), 5)
      }
    }
    for (let i = 0; i <= 11; i++) beam(g, yellow, point(i, s, 1), point(i, s, -1), 6)
  }
  rod(g, shadow, vec(662, 631, 0), vec(662, 439, 0), 3)
  const hook = local(g, 662, 402, 0)
  hook.rotation.y = -0.42
  part(hook, new T.TorusGeometry(9, 3, 8, 24), iron, 0, 38, 0)
  part(hook, new T.SphereGeometry(1, 32, 20), red, 0, 0, 0, 27, 27, 27)
  drum(hook, shadow, 27.5, -5, 4)
  drum(hook, iron, 12, -42, -23)
  elbow(
    hook,
    [
      [0, -42, 0],
      [-1, -50, 0],
      [-16, -65, 0],
      [-17, -78, 0],
      [-7, -87, 0],
      [9, -86, 0],
      [19, -75, 0],
    ],
    8,
    iron,
  )
  rod(hook, iron, vec(19, -76, 0), vec(19, -59, 0), 8, 2)
}

export function shipyard(g) {
  // Leave the perimeter of the four-cell berth open for access. Match the
  // Allied crane's 3.54-cell height above water, including the upper pulley.
  g.scale.setScalar(foundationScale('NAYARD', 840, 840))
  platform(g)
  housings(g)
  crane(g)
}
