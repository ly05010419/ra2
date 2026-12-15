import * as T from 'three'
import { PI, beam, box, part, sides, tube, vec } from '../../engine/kit.js'
import { local } from '../buildings/utilities/shared.js'
import { pipe, ring } from '../buildings/architecture/shared.js'
import { bevel, coal, drum, iron, zinc } from './parts.js'

const red = 0xd42623,
  cherry = 0xa51f1e,
  steel = 0x706963,
  gold = 0xf5c345,
  black = 0x1e1c20

function plate(g, c, outline, depth, z, edge = 1) {
  const shape = new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y)))
  const geo = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: edge > 0,
    bevelSegments: 3,
    bevelThickness: edge,
    bevelSize: edge,
  })
  part(g, geo, c, 0, 0, z - depth / 2)
}

function bolt(g, x, y, z, s, r = 1.2) {
  tube(g, black, x, y, z, r * 1.35, 0.8, 1, 12).rotation.x = PI / 2
  tube(g, 0xb7afa2, x, y, z + s * 0.6, r, 0.9, 1, 6).rotation.x = PI / 2
}
function axle(g, x, y, r, width) {
  tube(g, coal, x, y, 0, r, width, 1, 20).rotation.x = PI / 2
  for (const s of sides) {
    const cap = local(g, x, y, s * (width / 2 + 1.5))
    cap.rotation.x = PI / 2
    ring(cap, 0x332a24, 0, 0, 0, r * 0.78, 0.65)
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3
      bolt(g, x + 0.86 * r * Math.cos(a), y + 0.86 * r * Math.sin(a), s * (width / 2 + 1), s, 0.087 * r)
    }
    for (const [color, radius, offset] of [
      [steel, r, 0],
      [zinc, 0.77 * r, 1.8],
      [0xd7ac68, 0.55 * r, 3.2],
      [iron, 0.3 * r, 4.6],
    ])
      tube(g, color, x, y, s * (width / 2 + offset), radius, 2, 1, 16).rotation.x = PI / 2
  }
}

// Each link uses its own frame. Keep the tread stripes inside the strip
// at both ends, including the two half stripes on the shoulders.
function link(g, a, b, width, depth, count) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    length = Math.hypot(dx, dy)
  const link = local(g, a[0], a[1], 0)
  link.rotation.z = Math.atan2(dy, dx)
  const h = width / 2
  const outline = [
    [0, -h],
    [length * 0.68, -h * 0.88],
    [length, -h * 0.68],
    [length, h * 0.68],
    [length * 0.68, h * 0.88],
    [0, h],
  ]
  plate(link, cherry, outline, depth - 2, 0)
  // Two rolled seams and a recessed inspection strip follow the taper.
  const spine = local(link, 0, h + 1, 0)
  spine.rotation.z = -Math.atan((0.12 * h) / (length * 0.68))
  const run = length * 0.68
  box(spine, 0x821b1d, run / 2 + 4, 0, 0, run - 8, 0.85, depth * 0.62)
  for (const s of sides) {
    box(spine, 0xc73124, run / 2 + 4, 0.56, s * depth * 0.32, run - 8, 1.3, 1.55)
    for (const x of [15, run - 8]) tube(spine, steel, x, 1, s * depth * 0.2, 0.88, 1.2, 1, 6)
  }
  for (const s of sides) {
    plate(link, red, outline, 2, (s * depth) / 2, 0.7)
    const span = length - 22
    const z = s * (depth / 2 + 1.85)
    const inset = local(link, 12, h * 0.58, z)
    inset.rotation.z = -0.036
    box(inset, 0x8e1e1b, span * 0.47, 0, 0, span * 0.92, 2.4, 0.46)
    box(inset, 0xe54432, span * 0.47, -1.34, 0, span * 0.92, 0.6, 0.7)
    for (const x of [12, 22, length - 13]) bolt(link, x, h * 0.55 - 1, z, s, 0.84)
    const strap = local(link, 11, -3, s * (depth / 2 + 1.85))
    if (s < 0) strap.rotation.x = PI
    box(strap, black, span / 2, 0, 0, span, 8, 0.7)
    const step = span / count
    for (let i = 0; i < count; i++) {
      const x = i * step
      plate(
        strap,
        gold,
        [
          [x, -4],
          [x + step * 0.5, -4],
          [x + step * 0.99, 4],
          [x + step * 0.49, 4],
        ],
        0.28,
        0.49,
        0,
      )
    }
    for (const x of [6, length - 6]) tube(link, steel, x, -4, s * (depth / 2 + 2), 1.25, 1.1, 1, 8).rotation.x = PI / 2
  }
}

function pedestal(g) {
  bevel(g, iron, 0, 6, 0, 112, 7, 92, 111, 91, 6)
  bevel(g, coal, 0, 13, 0, 89, 35, 69, 76, 62, 7)
  box(g, steel, 0, 49, 0, 84, 8, 73)
  for (const s of sides) {
    const f = local(g, 0, 0, 0)
    if (s < 0) f.rotation.y = PI
    box(f, coal, -31, 30, 34, 29, 34, 17)
    box(f, steel, -31, 46, 34, 30, 4, 19)
    box(f, iron, 2, 31, 34, 11, 37, 8)
    for (const k of sides) {
      const x = k * 33
      box(f, steel, x, 12, 39, 20, 10, 14)
      box(f, black, x, 18, 40, 16, 4, 11)
      beam(f, zinc, vec(x - 4 * k, 44, 32), vec(x + 11 * k, 17, 40), 4)
      beam(f, 0xb79439, vec(x - 5 * k, 43, 33), vec(x + 7 * k, 19, 41), 2)
      box(f, coal, k * 19, 28, 34, 12, 30, 6)
      box(f, steel, k * 19, 22, 38, 10, 3, 7)
      tube(f, gold, k * 19, 26, 38, 3, 5, 1, 8)
    }
    box(f, steel, 46, 20, 0, 20, 13, 48)
    box(f, iron, 44, 32, 0, 7, 24, 30)
    for (let j = 0; j < 6; j++) box(f, 0x1e1f21, 48, 29 + j * 2.7, 0, 1.5, 1.4, 22)
    for (const z of [-17, 17]) {
      beam(f, 0xf4c842, vec(34, 44, z), vec(55, 14, z), 3.7)
      beam(f, coal, vec(39, 37, z), vec(45, 28, z), 4)
      box(f, zinc, 54, 11, z, 8, 7, 12)
      tube(f, iron, 54, 16, z, 2.5, 4, 1, 6)
    }
    for (const side of sides) {
      const x = side * 20
      box(f, iron, x, 27, 42, 16, 19, 3)
      box(f, 0x272327, x, 27, 44, 12, 16, 2)
      box(f, steel, x, 21, 46, 16, 3, 7)
      tube(f, 0xe1b566, x, 25, 46, 3.8, 5, 1, 6)
      bolt(f, x, 30, 46, 1, 1.6)
    }
    box(f, zinc, 1, 30, 40, 4, 30, 2)
    for (const x of [-35, 35]) bolt(f, x, 12, 46, 1, 1.7)
    for (const z of [-21, 21]) {
      box(f, 0xbba068, 41, 50, z, 9, 3, 8)
      tube(f, coal, 41, 52, z, 1.8, 3, 1, 6)
    }
    for (const z of [-17, 17]) beam(f, iron, vec(32, 46, z), vec(54, 13, z), 7)
    for (let i = 0; i < 4; i++) box(f, coal, 53, 28, i * 8 - 12, 7, 2, 4)
  }
  drum(g, 0, 0, [
    [coal, 54, 42, 6],
    [gold, 58, 42, 2],
    [steel, 63, 38, 7],
    [iron, 69, 33, 6],
  ])
  ring(g, 0xd1ad6b, 0, 58, 0, 42, 1)
  for (let i = 0; i < 32; i++) {
    const a = (PI * i) / 16
    box(g, steel, 41 * Math.sin(a), 55, 41 * Math.cos(a), 4.4, 4, 4).rotation.y = a
    if (i % 2) continue
    tube(g, iron, 39 * Math.sin(a), 60, 39 * Math.cos(a), 1.7, 2, 1, 6)
  }
}

function grab(g, x, y) {
  const wrist = local(g, x, y, 0)
  wrist.rotation.z = -0.29
  wrist.scale.set(0.805, 0.96, 0.79)
  plate(
    wrist,
    cherry,
    [
      [-14, 9],
      [13, 9],
      [17, -12],
      [10, -20],
      [-11, -20],
      [-16, -12],
    ],
    26,
    0,
  )
  for (const s of sides) {
    plate(
      wrist,
      red,
      [
        [-12, 8],
        [12, 8],
        [16, -12],
        [9, -19],
        [-10, -19],
        [-15, -12],
      ],
      3,
      s * 13,
    )
    const jaw = local(wrist, 2 * s, 0, 0)
    if (s < 0) jaw.rotation.y = PI
    plate(
      jaw,
      0xcc241d,
      [
        [7, -9],
        [16, -10],
        [30, -28],
        [31, -47],
        [18, -66],
        [6, -71],
        [15, -53],
        [17, -34],
        [6, -23],
      ],
      12,
      0,
      1.3,
    )
    plate(
      jaw,
      steel,
      [
        [7, -70],
        [15, -54],
        [18, -47],
        [19, -53],
        [14, -65],
      ],
      12.3,
      0,
      0.4,
    )
    // Wear plates, confined to the cheeks and the contact face of each jaw.
    for (const face of sides) {
      const cover = local(jaw, 0, 0, face * 7.42)
      plate(
        cover,
        0x862122,
        [
          [13, -19],
          [16, -18],
          [28, -30],
          [28, -45],
          [21, -55],
          [21, -33],
        ],
        0.48,
        0,
        0.24,
      )
      plate(
        cover,
        0xc92921,
        [
          [14, -20],
          [16, -19],
          [26, -31],
          [26, -44],
          [23, -49],
          [23, -32],
        ],
        0.6,
        face * 0.38,
        0.24,
      )
      plate(
        cover,
        0x7d7773,
        [
          [6, -71],
          [15, -53],
          [20, -45],
          [19, -59],
          [14, -66],
        ],
        0.76,
        0,
        0.24,
      )
      for (const [u, v] of [
        [15, -18],
        [25, -32],
        [24, -44],
        [16, -60],
      ])
        bolt(cover, u, v, face * 0.9, face, 0.94)
    }
    tube(jaw, iron, 11, -17, 0, 4.8, 20, 1, 12).rotation.x = PI / 2
  }
  axle(wrist, 0, 0, 7, 31)
  for (const s of sides) {
    for (const x of [-10, 10]) bolt(wrist, x, -10, s * 16, s, 1.3)
    box(wrist, zinc, 0, 0, s * 21, 4, 13, 1.8)
    box(wrist, zinc, 0, 0, s * 21, 13, 4, 1.8)
  }
}

export function salvageArm(g) {
  const base = local(g, 0, 0, 0)
  base.scale.set(1.08, 1, 1.04)
  pedestal(base)
  const arm = local(g, 0, 0, 0)
  arm.rotation.y = 0.006
  const shoulder = [24, 111],
    elbow = [-60, 196],
    wrist = [-113, 85]
  // Heavy counterweight behind the bearing and a pair of exposed rams.
  plate(
    arm,
    cherry,
    [
      [14, 119],
      [35, 116],
      [63, 86],
      [65, 75],
      [41, 75],
      [19, 92],
    ],
    27,
    0,
  )
  for (const s of sides) {
    const f = local(arm, 0, 0, 17 * s)
    plate(
      f,
      red,
      [
        [4, 119],
        [25, 122],
        [58, 92],
        [64, 78],
        [42, 78],
        [5, 108],
      ],
      3,
      0,
    )
    const a = vec(-12, 76, s * 12),
      b = vec(-29, 151, s * 12),
      m = a.clone().lerp(b, 0.63)
    pipe(arm, coal, [a.toArray(), m.toArray()], 6)
    pipe(arm, 0xdfdad2, [m.toArray(), b.toArray()], 3.5, 20)
    const ram = t => a.clone().lerp(b, t).toArray()
    for (const t of [0.09, 0.19, 0.54, 0.605]) pipe(arm, t > 0.58 ? zinc : iron, [ram(t), ram(t + 0.03)], 6.8, 16)
    const hose = new T.CatmullRomCurve3([
      vec(-13, 78, s * 14),
      vec(-29, 87, s * 16),
      vec(-34, 108, s * 17),
      vec(-33, 131, s * 15),
      vec(-22, 141, s * 14),
    ])
    part(arm, new T.TubeGeometry(hose, 22, 1.8, 9, false), 0x241e1a, 0, 0, 0)
    const cable = new T.CatmullRomCurve3([
      vec(-55, 194, s * 10),
      vec(-69, 195, s * 10),
      vec(-80, 170, s * 8),
      vec(-101, 135, s * 8),
      vec(-115, 91, s * 6),
    ])
    part(arm, new T.TubeGeometry(cable, 28, 1.06, 9, false), black, 0, 0, 0)
    tube(arm, steel, -12, 77, s * 12, 6, 17, 1, 12).rotation.x = PI / 2
  }
  link(arm, shoulder, elbow, 31, 31, 5)
  link(arm, elbow, wrist, 20, 14, 5)
  for (const s of sides) {
    const mount = local(arm, 0, 0, 24 * s)
    plate(
      mount,
      iron,
      [
        [-32, 70],
        [-32, 83],
        [-9, 87],
        [9, 124],
        [34, 124],
        [39, 78],
        [33, 69],
      ],
      7,
      0,
    )
    plate(
      mount,
      steel,
      [
        [3, 77],
        [14, 124],
        [34, 124],
        [27, 86],
      ],
      2,
      4 * s,
    )
    box(mount, steel, 2, 72, 0, 75, 8, 12)
    box(mount, 0xac9674, 2, 68, s * 5, 78, 2.6, 4)
    for (const x of [-27, 2, 29]) bolt(mount, x, 72, s * 6, s, 1.7)
    bolt(mount, 18, 87, s * 5.7, s, 2.1)
    for (const j of [0, 1, 2]) box(mount, coal, 32 + j, 92 + 5 * j, s * 5, 6, 2, 1)
    for (const x of [-18, -8, 2, 12]) box(mount, black, x, 76, s * 5, 6, 8, 3)
    plate(
      arm,
      red,
      [
        [-70, 186],
        [-67, 202],
        [-53, 209],
        [-39, 191],
        [-50, 181],
      ],
      3,
      s * 17,
    )
  }
  axle(arm, ...shoulder, 11, 60)
  axle(arm, ...elbow, 6.6, 39)
  grab(arm, ...wrist)
}
