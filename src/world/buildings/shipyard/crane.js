import * as T from 'three'
import { PI, beam, box, part, sides, tube, vec } from '../../../engine/kit.js'
import { local, shared } from '../utilities/shared.js'
import { pipe } from '../architecture/shared.js'
import { graphite, steel, pearl, white, navy, enamel, zinc, seam, gold, bronze, plate, radial } from './metal.js'

// Each cheek is a quadrant with concentric stiffeners and a toothed rack.
function cheek(g, side) {
  function arc(c, r, t, z, depth) {
    const shape = shared('shipyard/' + [r, t, depth], () => {
      const path = new T.Shape()
      path.absarc(0, 0, r, 0, PI / 2, false)
      path.absarc(0, 0, r - t, PI / 2, 0, true)
      path.closePath()
      return new T.ExtrudeGeometry(path, { depth, bevelEnabled: false, curveSegments: 26 })
    })
    part(g, shape, c, 0, 0, z * side - depth / 2)
  }
  arc(graphite, 169, 74, 0, 14)
  for (let i = 0; i < 7; i++) arc(i === 6 ? steel : white, 166 - i * 10, 2.4, 10, 7)
  arc(seam, 181, 14, 0, 15)
  for (let i = 0; i < 30; i++) {
    const rack = local(g, 0, 0, 0)
    rack.rotation.z = ((i + 0.5) * PI) / 60
    box(rack, zinc, 175, 0, 0, 10, 5, 21)
  }
  arc(navy, 186, 6, 0, 25)
  arc(enamel, 192, 8, 0, 36)
  arc(steel, 97, 5, 0, 16)
  plate(g, graphite, 30, 125, side * 10, 59, 45, 10)
  for (let i = 0; i < 5; i++) {
    const y = 108 + i * 9
    beam(g, zinc, vec(2, y, side * 16), vec(14, y + 3, side * 16), 1.7)
    beam(g, zinc, vec(14, y + 3, side * 16), vec(57, y + 3, side * 16), 1.7)
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    tube(g, pearl, 61 + 17 * Math.cos(a), 126 + 17 * Math.sin(a), side * 21, 1.4, 2, 1, 6).rotation.x = PI / 2
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 24 + 0.055
    tube(g, white, 188 * Math.cos(a), 188 * Math.sin(a), side * 17, 1.1, 1, 1, 6).rotation.x = PI / 2
  }

  const pin = tube(g, zinc, 61, 126, side * 17, 20, 7, 1, 12)
  pin.rotation.x = PI / 2
  tube(g, graphite, 61, 126, side * 21, 16, 2, 1, 12).rotation.x = PI / 2
}

function cabin(g) {
  plate(g, graphite, 24, 164, 0, 41, 71, 81)
  for (const s of sides) {
    plate(g, steel, 19, 153, s * 39, 24, 57, 11)
    plate(g, navy, 5, 122, s * 53, 18, 37, 15)
    for (let j = 0; j < 5; j++) box(g, steel, 7, 128 + j * 2, s * 61, 10, 1, 1)
  }
  plate(g, zinc, 23, 190, 0, 49, 9, 107)
  for (const s of sides) {
    box(g, steel, 23, 195, 52 * s, 49, 2, 2)
    box(g, pearl, 46, 195, 25 * s, 2, 2, 52)
  }
  plate(g, steel, 15, 198, 0, 45, 5, 45)
  plate(g, zinc, 15, 209, 0, 44, 31, 43)
  plate(g, zinc, 15, 226, 0, 46, 3, 44)
  for (const s of sides) {
    plate(g, steel, 34, 224, s * 18, 16, 6, 6).rotation.z = -0.42
    for (let j = 0; j < 3; j++) plate(g, steel, 4 + j * 10, 207, s * 23, 6, 4, 3)
  }
  plate(g, graphite, 8, 228, 0, 19, 3, 12)
  for (let i = 0; i < 4; i++) box(g, steel, 1 + i * 4, 230, 0, 2, 2, 12)
  plate(g, graphite, 37, 212, 0, 3, 21, 32)
  for (const s of sides) plate(g, pearl, 39, 211, 15 * s, 2, 22, 3)
  for (let i = 0; i < 6; i++) box(g, zinc, 39, 204 + i * 3, 0, 2, 1.2, 25)
  for (let i = 0; i < 5; i++) tube(g, zinc, 1 + i * 6, 229, 12, 1.8, 4, 1, 8)
  for (const s of sides) {
    plate(g, steel, 0, 178, s * 49, 25, 36, 29)
    for (const x of sides) box(g, pearl, 11 * x, 178, s * 64, 1, 36, 1)
    for (let i = 0; i < 3; i++) box(g, steel, 0, 164 + i * 13, 65 * s, 22, 1.5, 2)
    plate(g, graphite, 0, 177, s * 64, 22, 17, 2)
    box(g, navy, 7, 140, s * 56, 15, 57, 9)
    box(g, seam, 13, 215, 22 * s, 39, 12, 1)
    for (let i = 0; i < 4; i++) box(g, steel, i * 10, 215, 23 * s, 1.8, 12, 2)
  }
  tube(g, graphite, 21, 234, -7, 1.3, 17)
  tube(g, steel, 21, 243, -7, 8, 5, 0.5).rotation.z = 1.2
  tube(g, pearl, 24, 242, -6, 7, 4, 0.63).rotation.z = -1.18
  for (let i = 0; i < 3; i++)
    pipe(
      g,
      zinc,
      [
        [-5, 210 + i * 8, 12],
        [-37, 210 + i * 8, 12],
        [-41, 207 + i * 8, 12],
      ],
      1,
    )
  for (const s of sides) {
    plate(g, bronze, 54, 151, s * 17, 27, 64, 14)
    for (let j = 0; j < 5; j++) tube(g, zinc, 63, 157 + j * 5, s * 24, 1.8, 2, 1, 6).rotation.x = PI / 2
    plate(g, gold, 62, 143, s * 17, 31, 35, 16).rotation.z = -0.42
    tube(g, gold, 78, 130, s * 17, 13, 31).rotation.x = PI / 2
    tube(g, graphite, 78, 130, s * 33, 8, 3).rotation.x = PI / 2
  }
  tube(g, zinc, 78, 130, 0, 7, 81).rotation.x = PI / 2
}
function grab(g) {
  tube(g, graphite, 0, 215, 0, 0.79, 172)
  tube(g, gold, 0, 142, 0, 3.8, 8)
  tube(g, bronze, 0, 135, 0, 6, 8)
  tube(g, gold, 0, 130, 0, 8, 10, 0.88)
  tube(g, bronze, 0, 124, 0, 8, 2)
  tube(g, gold, 0, 135, 0, 7, 4, 0.52)
  tube(g, seam, 0, 120, 0, 6, 10)
  tube(g, gold, 0, 115, 0, 11, 6)
  radial(g, 3, 0.06, p => {
    beam(p, bronze, vec(0, 119, 4), vec(0, 124, 27), 5)
    beam(p, gold, vec(0, 111, 8), vec(0, 119, 27), 6)
    for (const [a, b] of [
      [
        [0, 123, 27],
        [0, 105, 32],
      ],
      [
        [0, 105, 32],
        [0, 86, 20],
      ],
    ])
      beam(p, gold, vec(...a), vec(...b), 7, 8)
    beam(p, bronze, vec(0, 122, 31), vec(0, 105, 36), 3)
    beam(p, graphite, vec(0, 107, 36), vec(0, 100, 32), 4)
    for (const s of sides) {
      beam(p, bronze, vec(3 * s, 120, 27), vec(3 * s, 110, 30), 1.9)
      beam(p, gold, vec(4 * s, 120, 27), vec(4 * s, 110, 30), 1)
    }
    for (const [h, z] of [
      [121, 27],
      [105, 32],
    ]) {
      tube(p, bronze, 0, h, z, 5, 10).rotation.z = PI / 2
      tube(p, white, 0, h, z, 2, 11).rotation.z = PI / 2
    }
  })
}

function jib(g) {
  const end = vec(279, 300, 49)
  const joint = (i, side, h) => {
    const t = i / 9
    return vec(2 + t * (end.x - 2), 290 + t * 10 + h * (29 - 21 * t), -34 + t * 83 + side * (38 - 24 * t))
  }
  for (const s of sides) {
    for (let i = 0; i < 9; i++) {
      const a = joint(i, s, -1),
        b = joint(i, s, 1),
        c = joint(i + 1, s, -1)
      beam(g, gold, a, b, 1.9)
      beam(g, gold, b, c, 2.05)
      beam(g, gold, b, joint(i, -s, 1), 1.8)
      if (i < 4) beam(g, gold, b, joint(i + 1, -s, 1), 1.6)
      tube(g, bronze, b.x, b.y, b.z, 2.5, 4, 1, 8).rotation.x = PI / 2
      for (const h of sides) beam(g, gold, joint(i, s, h), joint(i + 1, s, h), 2.35)
      beam(g, gold, a, joint(i + 1, -s, -1), 1.5)
    }
    const anchor = vec(-40 - 14 * s, 351, -57 + s * 22)
    tube(g, bronze, anchor.x, anchor.y, anchor.z, 7, 12).rotation.x = PI / 2
    for (const h of sides) beam(g, zinc, anchor, joint(0, s, h), 5)
    beam(g, graphite, anchor, vec(-5, 244, s * 30 - 22), 5)
    for (const h of sides) beam(g, graphite, anchor, joint(3, s, h), 2.1)
    beam(g, bronze, joint(2, s, 1), joint(3, s, 1), 4.5)
    beam(g, bronze, joint(3, s, 1), joint(3, -s, 1), 3.7)
    beam(g, graphite, anchor, joint(2, s, 1), 2.1)
    // Route the stays over the raised crosshead, clear of the arch.
    const guide = joint(3, s, 1).add(vec(-4, 13, 0))
    for (const i of [2, 3]) beam(g, bronze, joint(i, s, 1), guide, 3)
    tube(g, gold, guide.x, guide.y, guide.z, 3.8, 5).rotation.x = PI / 2
    beam(g, graphite, anchor, guide, 1.8)
    beam(g, graphite, guide, joint(8, s, 1), 1.55)
    plate(g, bronze, 247, 300, 41 + 16 * s, 58, 25, 4).rotation.y = -0.24
    plate(g, gold, 247, 300, 41 + 18 * s, 54, 21, 2).rotation.y = -0.24
    for (const h of sides) beam(g, gold, joint(7, s, h), vec(286, 300 + h * 10, 49 + s * 16), 2)
    for (let i = 0; i < 4; i++)
      tube(g, bronze, 224 + i * 13, 294, 37 + i * 3 + 20 * s, 1.5, 3, 1, 6).rotation.x = PI / 2
    tube(g, bronze, end.x, end.y, end.z + s * 13, 14, 4).rotation.x = PI / 2
    tube(g, gold, end.x, end.y, end.z + s * 16, 8, 3).rotation.x = PI / 2
  }
  for (const z of sides) {
    beam(g, gold, vec(273, 315, 49 + z * 16), vec(292, 310, 49 + z * 16), 2)
    beam(g, gold, vec(292, 310, 49 + z * 16), vec(294, 292, 49 + z * 16), 2)
  }
  beam(g, gold, vec(294, 292, 33), vec(294, 292, 65), 2)
  tube(g, seam, end.x, end.y, end.z, 12, 28).rotation.x = PI / 2
  for (let i = -2; i <= 2; i++) tube(g, bronze, end.x, end.y, end.z + 4 * i, 12.6, 1.3).rotation.x = PI / 2
  grab(local(g, end.x + 12, 0, end.z))
}
export function crane(g) {
  const frame = local(g, -105, 221, -100)
  frame.rotation.y = -0.58
  for (const s of sides) cheek(local(frame, 0, 0, s * 49), s)
  plate(frame, zinc, 144, 3, 0, 85, 11, 103)
  for (const s of sides) {
    plate(frame, steel, 141, 8, s * 52, 92, 7, 25)
    plate(frame, graphite, 141, 12, s * 52, 87, 2, 22)
    for (let j = 0; j < 9; j++) tube(frame, pearl, 103 + j * 10, 13, s * 61, 1.6, 3, 1, 6)
  }
  plate(frame, steel, 103, 7, 0, 12, 11, 114)
  plate(frame, graphite, 134, 25, 0, 61, 40, 72)
  for (const side of sides) {
    plate(frame, bronze, 82, 108, side * 28, 22, 46, 14).rotation.z = 0.22
    for (let i = 0; i < 5; i++) plate(frame, gold, 87, 87 + i * 7, side * 36, 13, 3, 3)
    pipe(
      frame,
      gold,
      [
        [59, 168, 26 * side],
        [68, 149, 26 * side],
        [85, 143, 26 * side],
        [95, 128, 26 * side],
        [102, 121, 26 * side],
        [102, 72, 26 * side],
      ],
      3,
    )
    tube(frame, gold, 86, 138, side * 11, 14, 22).rotation.x = PI / 2
    for (let i = 0; i < 3; i++) tube(frame, bronze, 86, 138, side * (3 + i * 8), 14.7, 1.8).rotation.x = PI / 2
  }
  for (let i = 0; i < 3; i++) {
    tube(frame, i === 1 ? gold : bronze, 76 + i * 14, 94, 0, 9, 77).rotation.z = 0.34
    tube(frame, graphite, 72 + i * 14, 91, 0, 10, 7).rotation.z = 0.34
  }
  cabin(frame)
  jib(g)
}
