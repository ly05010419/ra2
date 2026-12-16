import { foundationScale } from '../buildings/footprints.js'
import * as T from 'three'
import { PI, box, part, sides, tube, vec } from '../../engine/kit.js'
import { local, shared } from '../buildings/utilities/shared.js'
import { plate, radial } from '../buildings/machinery.js'
import { bevel } from './parts.js'
import { hammerAndSickle } from './emblem.js'
import { steel, silver, iron, shadow, red, primer, stud, rod } from './castings.js'

const stone = 0xb6a48a,
  tin = 0xb5b0aa
// Turn a continuous bevelled band for each horizontal seam. The opening
// tapers towards the belt, revealing the recessed dark lining of the coat.
function sheets(g, rows, paint, coat = false) {
  for (let j = 1; j < rows.length; j++) {
    const [y0, a, b] = rows[j - 1],
      [y1, c, d] = rows[j]
    const h = y1 - y0
    const liner = new T.CylinderGeometry(1, 1, h, 48)
    const pos = liner.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const high = pos.getY(i) > 0
      pos.setXYZ(i, pos.getX(i) * ((high ? c : a) - 3), pos.getY(i), pos.getZ(i) * ((high ? d : b) - 3))
    }
    liner.computeVertexNormals()
    part(g, liner, shadow, 0, (y0 + y1) / 2, 0)
    const points = [],
      indices = []
    for (const [y, inset] of [
      [0.7, 4],
      [0.7, 1.3],
      [1.9, 0],
      [h - 1.9, 0],
      [h - 0.7, 1.3],
      [h - 0.7, 4],
    ]) {
      const offset = points.length / 3
      const gap = coat ? 0.009 + 0.095 * Math.max(0, (424 - y0 - y) / 250) : 0
      for (let i = 0; i <= 64; i++) {
        const angle = gap + ((2 * PI - 2 * gap) * i) / 64
        points.push(
          (a + ((c - a) * y) / h - inset) * Math.sin(angle),
          y0 + y,
          (b + ((d - b) * y) / h - inset) * Math.cos(angle),
        )
        if (offset && i) {
          const k = offset + i
          indices.push(k - 66, k - 65, k, k - 66, k, k - 1)
        }
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    part(g, geo, paint, 0, 0, 0)
  }
}
function head(g) {
  // Plane changes at the temples, cheekbones, jaw and chin.
  const contour = [
    [0, 20, 30, 31],
    [8, 32, 46, 34],
    [26, 43, 47, 44],
    [47, 50, 54, 49],
    [64, 49, 44, 52],
    [76, 52, 54, 54],
    [102, 49, 49, 49],
  ]
  const vertices = []
  for (const [y, x, z, back] of contour) {
    for (const [u, v] of [
      [0, z],
      [0.45, z - 4],
      [0.83, z - 14],
      [1, 8],
      [0.93, -back * 0.54],
      [0.52, -back],
      [0, -back],
      [-0.52, -back],
      [-0.93, -back * 0.54],
      [-1, 8],
      [-0.83, z - 14],
      [-0.45, z - 4],
    ])
      vertices.push(u * x, y, v)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  const indices = []
  for (let row = 1; row < contour.length; row++)
    for (let i = 0; i < 12; i++) {
      const a = 12 * (row - 1) + i,
        b = 12 * (row - 1) + ((i + 1) % 12)
      indices.push(a, b, b + 12, a, b + 12, a + 12)
    }
  geo.setIndex(indices)
  const planes = geo.toNonIndexed()
  planes.computeVertexNormals()
  part(g, planes, tin, 0, 0, 0)
  for (const s of sides) {
    plate(g, steel, s * 49, 53, 0, 12, 30, 18)
    plate(g, iron, s * 18, 59, 48, 29, 6, 6).rotation.y = s * 0.28
    plate(g, shadow, s * 18, 58, 51, 24, 3, 7).rotation.y = s * 0.28
    const brow = plate(g, steel, s * 20, 66, 48, 39, 9, 13)
    brow.rotation.set(0, s * 0.27, s * 0.12)
    rod(g, iron, vec(s * 13, 36, 49), vec(s * 26, 15, 39), 2.3, 1.3, 6)
    plate(g, steel, s * 10, 26, 47, 19, 5, 8).rotation.z = -s * 0.18
    plate(g, shadow, s * 9, 23, 51, 19, 2, 6).rotation.z = -s * 0.18
  }
  bevel(g, silver, 0, 37, 53, 18, 31, 20, 9, 7, 3)
  plate(g, iron, 0, 37, 56, 19, 4, 10)
  plate(g, tin, 0, 19, 48, 25, 5, 6)
  bevel(g, steel, 0, 3, 41, 21, 12, 13, 35, 15, 4)
  tube(g, iron, 0, 78, 0, 58, 9, 1, 48)
  sheets(
    g,
    [
      [79, 63, 61],
      [101, 63, 61],
      [136, 62, 60],
    ],
    tin,
  )
  tube(g, steel, 0, 136, 0, 61, 3, 0.97, 64)
}
function boot(g, s) {
  g.rotation.y = s * 0.45
  tube(g, iron, 0, 121, 0, 37, 72, 1.03, 10)
  sheets(
    g,
    [
      [40, 34, 35],
      [114, 38, 38],
      [143, 44, 41],
      [180, 39, 38],
    ],
    steel,
  )
  // Rolled toe, heel and overlapping instep plates.
  const profile = [
    [-44, 14, 42],
    [-38, 27, 52],
    [-26, 34, 58],
    [11, 35, 59],
    [29, 34, 48],
    [49, 34, 37],
    [68, 29, 30],
    [80, 21, 26],
    [86, 10, 22],
    [87, 1, 16],
  ]
  const points = []
  for (const [z, w, h] of profile) {
    const row = []
    for (let i = 0; i <= 12; i++) {
      const a = (i * PI) / 12
      row.push(vec(w * Math.cos(a), 10 + (h - 10) * Math.pow(Math.sin(a), 0.73), z))
    }
    row.push(vec(-w, 1, z), vec(w, 1, z), row[0])
    points.push(row)
  }
  for (let i = 1; i < points.length; i++) {
    const verts = []
    for (let j = 1; j < points[i].length; j++) {
      const a = points[i - 1][j - 1],
        b = points[i - 1][j],
        c = points[i][j],
        d = points[i][j - 1]
      verts.push(...a.toArray(), ...b.toArray(), ...c.toArray(), ...a.toArray(), ...c.toArray(), ...d.toArray())
      if ((i === 4 || i === 6) && j < 13) rod(g, iron, d, c, 1.4, 1.4, 6)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    geo.computeVertexNormals()
    part(g, geo, tin, 0, 0, 0)
  }
}
function sleeve(g, a, b, widths) {
  const arm = local(g, ...a)
  const delta = vec(...b).sub(vec(...a))
  arm.quaternion.setFromUnitVectors(vec(0, 1, 0), delta.clone().normalize())
  sheets(
    arm,
    widths.map((w, i) => [(delta.length() * i) / (widths.length - 1), w, w]),
    steel,
  )
}
function figure(g) {
  for (const s of sides) boot(local(g, 51 * s, -4, 0), s)
  sheets(
    g,
    [
      [174, 129, 105],
      [208, 128, 104],
      [262, 123, 101],
      [323, 118, 95],
      [391, 111, 89],
      [460, 105, 83],
      [483, 103, 84],
      [553, 114, 92],
      [607, 125, 94],
      [663, 126, 91],
      [701, 75, 68],
    ],
    steel,
    true,
  )
  tube(g, iron, 0, 705, 0, 50, 45, 1, 16)
  sheets(
    g,
    [
      [690, 68, 64],
      [714, 61, 57],
    ],
    tin,
  )
  sheets(
    g,
    [
      [468, 114, 93],
      [501, 113, 91],
    ],
    tin,
  )
  plate(g, tin, 1, 484, 94, 45, 34, 9)
  for (const s of sides) {
    plate(g, iron, s * 103, 476, 21, 39, 77, 52)
    plate(g, steel, s * 113, 486, 24, 35, 44, 56)
    for (const y of [451, 482]) stud(g, s * 127, y, 41)
  }
  const face = local(g, 0, 711, 0)
  face.rotation.y = -0.08
  face.rotation.x = -0.068
  face.scale.y = 1.04
  head(face)
  sleeve(g, [-95, 648, 0], [-187, 591, 72], [46, 46, 41, 40])
  sleeve(g, [-190, 591, 74], [-45, 607, 124], [41, 42, 38, 35])
  stud(g, -188, 591, 74, 40, steel)
  plate(g, tin, -27, 610, 121, 53, 31, 57)
  for (let i = 0; i < 4; i++) plate(g, silver, 8 - i * 2, 612 - i * 2, 100 + i * 12, 60 - i * 4, 11, 11)
  plate(g, steel, -18, 598, 147, 44, 13, 14)
  plate(g, steel, -45, 609, 121, 33, 40, 59)
  stud(g, -47, 609, 120, 31, tin)
  sleeve(g, [97, 646, 0], [130, 489, 9], [45, 47, 40, 39])
  sleeve(g, [130, 489, 9], [150, 527, 95], [38, 39, 32])
  stud(g, 130, 489, 9, 38)
  // Upright metal silhouette, cast as part of the monument.
  const standard = local(g, 129, 0, 106)
  for (const [y, h, r, c] of [
    [430, 79, 29, iron],
    [496, 50, 26, steel],
    [550, 56, 21, iron],
    [630, 105, 23, tin],
    [696, 58, 21, steel],
    [759, 64, 19, iron],
    [818, 56, 23, steel],
    [859, 21, 24, silver],
    [923, 103, 14, steel],
    [998, 42, 16, tin],
  ]) {
    tube(standard, c, 0, y, 0, r, h, 1, 32)
    tube(standard, shadow, 0, y - h / 2, 0, r + 1.5, 4, 1, 32)
  }
  plate(standard, steel, 13, 639, 0, 25, 68, 44)
  plate(standard, iron, -23, 707, 0, 11, 148, 17)
  plate(standard, steel, 10, 530, -8, 55, 57, 38)
  for (let i = 0; i < 4; i++) {
    plate(standard, tin, 10, 510 + i * 11, 24, 44, 11, 16).rotation.z = -0.12
    plate(standard, steel, 32, 508 + i * 11, 8, 12, 11, 35)
  }
  plate(standard, tin, -15, 562, 22, 15, 54, 17).rotation.z = 0.15
}
function footing(g) {
  bevel(g, stone, 0, -6, 0, 610, 31, 442, 607, 439, 6)
  for (const s of sides) {
    plate(g, stone, 0, 10, 255 * s, 372, 31, 83)
  }
  bevel(g, shadow, 0, 24, 0, 439, 245, 432, 346, 325, 35)
  bevel(g, iron, 0, 264, 0, 373, 40, 356, 374, 357, 16)
  bevel(g, steel, 0, 302, 0, 378, 33, 366, 379, 365, 8)
  bevel(g, iron, 0, 335, 0, 352, 34, 340, 259, 259, 9)
  bevel(g, tin, 0, 367, 0, 239, 24, 263, 240, 262, 8)
  radial(g, 4, 0, p => {
    const panel = local(p, 0, 23, 218)
    panel.rotation.x = -0.24
    plate(panel, iron, 0, 88, 0, 164, 170, 18)
    plate(panel, steel, 0, 167, 4, 156, 22, 29)
    hammerAndSickle(panel, 0, 92, 11, 48, red, 72)
    for (const s of sides) {
      plate(panel, iron, s * 92, 79, -5, 30, 153, 43)
      const pier = local(p, s * 100, 24, 258)
      pier.rotation.x = -0.31
      plate(pier, primer, 0, 144, 0, 45, 286, 57)
      plate(pier, 0xa35946, 0, 199, 0, 49, 26, 63)
      plate(p, stone, s * 100, 36, 257, 55, 23, 63)
      plate(p, iron, s * 100, 24, 257, 58, 7, 66)
      plate(p, steel, s * 100, 189, 190, 55, 22, 49)
    }
    plate(p, iron, 0, 240, 161, 195, 94, 41)
    plate(p, shadow, 0, 244, 183, 124, 69, 9)
    for (let j = -1; j <= 1; j++) plate(p, iron, 0, 245 + j * 21, 191, 110, 8, 17)
    for (const s of sides) plate(p, steel, s * 62, 245, 185, 16, 96, 23)
    plate(p, steel, 0, 319, 183, 201, 37, 28)
    plate(p, red, 141, 321, 141, 105, 45, 105)
    plate(p, red, 176, 319, 175, 46, 38, 48)
    for (const x of [112, 175]) for (const z of [113, 176]) stud(p, x, 345, z, 7)
    for (const x of [121, 173]) {
      stud(p, x, 319, x === 173 ? 202 : 193, 7)
      stud(p, x === 173 ? 202 : 193, 319, x, 7)
    }
    plate(p, steel, 136, 281, 136, 89, 51, 91)
    plate(p, iron, 148, 290, 148, 82, 23, 82)
    for (const y of [233, 268]) {
      plate(p, steel, 143, y, 143, 83, 33, 86)
    }
    plate(p, stone, 0, 338, 148, 197, 6, 56)
    plate(p, steel, 166, 221, 166, 39, 71, 41)
    plate(p, iron, 151, 257, 151, 71, 9, 72)
    const corner = local(p, 142, 0, 142)
    corner.rotation.y = PI / 4
    plate(corner, iron, 0, 164, 1, 81, 194, 68)
    for (const y of [95, 164]) {
      const elbow = shared('barracks-elbow', () => new T.TorusGeometry(50, 22, 16, 24, PI * 0.78))
      const joint = local(corner, 0, y, 0)
      joint.rotation.y = -PI * 0.11
      part(joint, elbow, steel, 0, 0, 0).rotation.x = PI / 2
      for (const k of [-1, 0, 1]) {
        const collar = local(corner, 0, y, 0)
        collar.rotation.y = k * 0.69
        tube(collar, iron, 0, 0, 50, 23, 5).rotation.z = PI / 2
      }
    }
    plate(p, steel, 0, 358, 145, 106, 27, 96).rotation.x = 0.36
  })
  for (const s of sides) {
    for (const z of [-114, 0, 114]) box(g, iron, s * 270, 25.5, z, 70, 2, 2)
    for (const x of [-137, -71, 0, 71, 137]) box(g, iron, x, 26, 255 * s, 2, 2, 81)
  }
  for (const s of sides)
    for (const t of sides) {
      plate(g, stone, s * 223, 35, 169 * t, 79, 21, 69)
      plate(g, iron, s * 223, 48, 169 * t, 37, 8, 32)
    }
}
export function barracks(g) {
  g.scale.setScalar(foundationScale('NAHAND', 604, 646))
  const base = local(g, 0, 0, 0)
  base.scale.set(0.99, 1.055, 1.09)
  footing(base)
  const guard = local(g, 0, 411, 0)
  guard.rotation.y = 0.417
  guard.scale.y = 1.046
  figure(guard)
}
