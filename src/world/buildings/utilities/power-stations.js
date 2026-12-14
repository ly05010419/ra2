// The two power stations: cowls, chamber, service boxes, covers, footing, shields and hatch.
import * as T from 'three'

import { PI, beam, box, part, sides, tube, vec } from '../../../engine/kit.js'
import { assembly, iron, lathe, local, metal, polishedSteel, shared } from './shared.js'
const blue = 0x28394a
const coal = 0x141619,
  bright = 0xf0f4fc
// A spun cowl and a rolled stainless edge surround a deep open throat.
// A coarse safety grille is recessed below the lip.
function cowl(g, x, h, z) {
  const cap = local(g, x, h, z)
  lathe(cap, 0x4562a1, [
    [12.16, -9.79],
    [14.45, -8.2],
    [15.34, -7.7],
    [15.51, -6.35],
    [15.22, -3.58],
    [14.68, -2.62],
    [13.2, -2.38],
  ])
  lathe(cap, polishedSteel, [
    [15.15, -3.84],
    [15.35, -3.42],
    [15.23, -2.84],
    [14.51, -2.21],
    [11.03, -0.43],
    [10.58, -0.38],
  ])
  lathe(cap, 0xd1d7de, [
    [11.55, -0.84],
    [10.93, -0.33],
    [10.16, 0.19],
    [8.58, 0.34],
    [8.27, 0.17],
    [8.08, -0.27],
    [8.04, -0.83],
  ])
  lathe(cap, coal, [
    [8.08, -0.67],
    [8.02, -1.43],
    [7.95, -7.85],
    [7.73, -8.11],
  ])
  tube(cap, 0x1e2228, 0, -7.42, 0, 8.65, 1.3, 1, 32)
  const fin = shared(
    'bead',
    () =>
      new T.LatheGeometry(
        [
          [15.39, -4.88],
          [15.51, -3.18],
          [15.12, -2.36],
          [13.74, -1.62],
          [13.49, -1.74],
        ].map(p => new T.Vector2(...p)),
        3,
        -0.066,
        0.132,
      ),
  )
  for (let j = 0; j < 12; j++) {
    const a = (PI * j) / 6,
      s = Math.sin(a),
      c = Math.cos(a)
    part(cap, fin, 0x8597ae, 0, 0, 0).rotation.y = a
    box(cap, blue, 15.25 * s, -5.42, 15.25 * c, 1.25, 3.27, 0.64).rotation.y = a
    tube(cap, 0x606d7b, 12.58 * s, -1.19, 12.58 * c, 0.63, 0.94, 1, 6)
  }
  for (const x of [-4, 0, 4]) {
    const span = 2 * Math.sqrt(78 - x * x)
    box(cap, iron, x, -3.71, 0, 0.41, 0.42, span)
    box(cap, iron, 0, -4.1, x, span, 0.42, 0.41)
  }
}
// A lined, flared chamber sits in a ribbed casing. The ceramic floor
// and individual segments of the liner receive light from the core.
function basin(g, first) {
  const bowl = local(g, first ? 0.28 : 0.15, 0, 0)
  lathe(bowl, coal, [
    [29.34, 70],
    [31.5, 73.6],
    [32.38, 75],
    [32.72, 85],
    [33.1, 87.7],
    [33.1, 90.5],
    [32.13, 92.4],
    [31.4, 94.1],
    [28.36, 94.14],
  ])
  for (const y of [74, 79, 84, 89]) {
    const scale = 1 + (y - 74) * 0.002
    const rib = lathe(bowl, coal, [
      [30.89, -1.31],
      [32.89, -0.76],
      [33.31, 0],
      [32.89, 0.66],
      [30.89, 1.26],
    ])
    rib.position.y = y
    rib.scale.set(scale, 1, scale)
  }
  lathe(bowl, 0x665f50, [
    [31.33, 92.3],
    [32.75, 92.93],
    [32.52, 93.98],
    [31.5, 94.92],
    [29.21, 95.03],
    [28.43, 94.24],
  ])
  lathe(bowl, first ? 0x39352a : 0x171519, [
    [29.78, 94.76],
    [28.77, 94.45],
    [27.7, 91.51],
    [26.3, 86.67],
    [23.15, 83.8],
    [17.71, 82.3],
    [14.57, 81.13],
    [13.2, 80.82],
  ])
  lathe(bowl, coal, [
    [10.83, 80.67],
    [14.93, 80.76],
    [15.4, 84.48],
    [13.08, 85.26],
    [11.93, 84.86],
    [11.55, 81.63],
  ])
  tube(bowl, bright, 0, 81.69, 0, 11.86, 1.59, 1, 32)
  for (let i = 0; i < 16; i++) {
    const a = (PI * i) / 8,
      c = Math.cos(a),
      s = Math.sin(a)
    beam(bowl, 0x574833, vec(23 * s, 83.81, 23 * c), vec(28.81 * s, 94.46, 28.81 * c), 1.01, 1.43)
    box(bowl, iron, 31.43 * s, 94.66, 31.43 * c, 0.84, 1.17, 3.54).rotation.y = a
  }
}
// Split the rear glass into paired channels. The two outer coils
// carry service boxes with folded copper covers and insulated pipes.
function services(g, name, first) {
  const transom = local(g, 2, 0, -49)
  transom.rotation.y = first ? -0.071 : 0.104
  const reflector = shared('reflector', () => new T.CylinderGeometry(14.38, 14.4, 39.54, 8, 1, true, -0.41, 0.82))
  const copper = 0xb4813f
  box(transom, 0xffae53, 0, 114.6, 14.39, 7.19, 39.46, 1.44).userData.asset = name
  box(transom, 0xffddb5, 0, 114.6, 15.23, 0.69, 39.53, 0.84)
  for (const s of sides) {
    if (!first) part(g, reflector, 0xb7aa9c, 2, 114.2, -49).rotation.y = s < 0 ? -1.09 : 0.86
    box(transom, copper, 4.25 * s, 114.6, 13.89, 1.44, 40.5, 2.4)
    const clamp = local(g, s < 0 ? -36.46 : 36.2, 0, 27)
    clamp.rotation.y = s * (s < 0 ? 1.08 : 1.04)
    const h = s < 0 ? 128.8 : 122.87
    box(clamp, iron, 0, h - 9.14, 17.85, 16.05, 16.9, 9.43)
    box(clamp, 0x263e69, 0, h - 9.74, 22.94, 12.33, 12.52, 1.63)
    box(clamp, copper, 0, h - 0.84, 18.33, 16.88, 1.96, 9.23)
    box(clamp, 0xd1d7de, 0, h + 0.54, 18.33, 13.2, 0.97, 3.55)
    for (const k of sides) {
      box(clamp, 0xc0843d, 0, h + 0.57, 18.33 + 3.29 * k, 16.48, 1.16, 1.26)
      box(clamp, copper, 7.43 * k, h - 9.28, 22.73, 1.32, 16.57, 1.19)
    }
    for (let i = 0; i < 4; i++) box(clamp, iron, 0, h - 14 + i * 2.83, 23.77, 9.81, 1.12, 0.87)
    for (const k of sides) {
      const x = 5.81 * k
      const curve = shared(
        'loop' + h,
        () =>
          new T.TubeGeometry(
            new T.CatmullRomCurve3([
              vec(0, h - 16.5, 18.7),
              vec(0, h - 23, 18.7),
              vec(0, 94, 23.67),
              vec(0, 80, 23.67),
            ]),
            14,
            0.91,
            8,
            false,
          ),
      )
      part(clamp, curve, iron, x, 0, 0)
      tube(clamp, metal, x, h - 18.42, 18.46, 1.92, 3.8, 1, 12)
      tube(clamp, metal, x, 81.7, 23.84, 1.57, 2.83, 1, 12)
    }
  }
}
// Tapered polishedSteel sections fill the spaces between the cast ribs.
// Darker sections face the hot chamber on the inner side of each tower.
function cover(g, s, name) {
  const drum = local(g, 38 * s, 0, 27)
  const sheet = shared(
    'neck',
    () =>
      new T.LatheGeometry(
        [
          [22.81, 82.64],
          [24.48, 83.53],
          [24.42, 84.77],
          [16.22, 93.68],
          [15.27, 93.37],
        ].map(q => new T.Vector2(...q)),
        5,
        -0.211,
        0.422,
      ),
  )
  const skirt = shared(
    'skirt',
    () =>
      new T.LatheGeometry(
        [
          [25.8, 13.69],
          [26.47, 14.18],
          [26.08, 14.95],
          [20.2, 26.24],
          [19.17, 26.46],
        ].map(q => new T.Vector2(...q)),
        5,
        -0.211,
        0.422,
      ),
  )
  const lower = shared('lower', () => new T.CylinderGeometry(20.24, 20.24, 10.22, 28, 1, true, -0.4 * PI, 0.8 * PI))
  part(drum, lower, 0xe2ddd1, 0, 33.15, 0).rotation.y = s * 0.4 * PI
  // Keep the seams clear of the service conduits on each machine.
  const keying = name === '能源站 A' ? -0.021 * s : 0.039 - 0.077 * s
  const finish = s < 0 ? bright : 0xd1d7de
  for (let i = 0; i < 12; i++) {
    const a = (PI * (i + 0.5)) / 6
    const light = s * Math.sin(a) > -0.48
    const plate = part(drum, sheet, light ? finish : iron, 0, 0, 0)
    plate.rotation.y = a + keying
    if (light) plate.userData.asset = name
    if (s * Math.sin(a) > 0.21) part(drum, skirt, 0xd1d7de, 0, 0, 0).rotation.y = a
  }
  lathe(drum, metal, [
    [22.2, 75],
    [24.35, 75.6],
    [24.82, 76.21],
    [24.43, 77.24],
    [22.72, 77.61],
  ])
  lathe(drum, polishedSteel, [
    [22.68, 74.55],
    [24.82, 74.77],
    [24.84, 75.36],
    [24.22, 75.83],
  ])
  lathe(drum, polishedSteel, [
    [22.67, 40.41],
    [24.31, 40.71],
    [24.46, 41.51],
    [24.19, 42.31],
    [22.75, 42.63],
  ])
  for (const z of [-1, 1]) {
    const a = s * 0.48 + z * 0.74
    tube(drum, metal, 24.34 * Math.sin(a), 57.9, 24.34 * Math.cos(a), 0.8, 31.1, 1, 8)
  }
}
// A single cast footing supports the three round housings. The two
// outboard pads on the casting have recessed hold-down bolts.
function footing(g, name) {
  const block = shared('casting', () => {
    const p = new T.Shape()
    p.moveTo(2, 81)
    p.bezierCurveTo(16, 81, 27, 73, 32, 62)
    p.lineTo(61, 1)
    p.bezierCurveTo(64, -8, 76, -6, 80, -14)
    p.bezierCurveTo(79, -30, 65, -60, 39, -60)
    p.bezierCurveTo(20, -60, 18, -44, 0, -44)
    p.bezierCurveTo(-18, -44, -20, -60, -39, -60)
    p.bezierCurveTo(-65, -60, -79, -30, -80, -14)
    p.bezierCurveTo(-76, -6, -64, -8, -61, 1)
    p.lineTo(-28, 62)
    p.bezierCurveTo(-23, 73, -12, 81, 2, 81)
    return new T.ExtrudeGeometry(p, {
      depth: 4.85,
      bevelSize: 0.73,
      bevelThickness: 0.54,
      bevelSegments: 2,
      curveSegments: 9,
    })
  })
  const pad = part(g, block, 0x5d5750, 0, 0.68, 0)
  pad.rotation.x = -PI / 2
  pad.userData.asset = name
  for (const s of sides) {
    tube(g, iron, s * 73.25, 6.17, 15.46, 3.54, 0.66, 1, 16)
    tube(g, 0x78512e, s * 73.25, 6.95, 15.46, 2.38, 1.56, 1, 6)
  }
}
// The furnace-facing sides of the shafts are protected by bowed copper
// heat shields. Their folded edges stand clear of the main jackets.
function shields(g, s) {
  const guard = local(g, 38 * s, 0, 27)
  guard.rotation.y = s < 0 ? 1.315 : -1.22
  const h = s < 0 ? 43.4 : 39.5
  const strip = shared('guard', () => new T.CylinderGeometry(14.21, 14.22, 1, 7, 1, true, -0.33, 0.66))
  part(guard, strip, 0xffdfb8, 0, 94.3 + h * 0.5, 0, 1, h, 1)
  tube(guard, 0x78512e, 4.78 * s, 94.3 + h * 0.5, 13.3, 0.61, h, 1, 8)
  tube(guard, 0x78512e, -4.75 * s, 94.3 + h * 0.5, 13.4, 0.74, h, 1, 8)
}
// Fasteners on the front access door and a pair of angle stays
// supporting the lowest hoop around the hot chamber.
function hatch(g) {
  box(g, iron, 0, 45, 41.1, 21, 36, 2)
  for (const s of sides) {
    const x = 10.6 * s
    beam(g, iron, vec(5.2 * s, 65, 33.2), vec(13.4 * s, 51.4, 41.8), 3.37, 3.54)
    beam(g, iron, vec(12.4 * s, 21.7, 40.5), vec(x, 47.1, 42.4), 2.52, 2.52)
    for (const h of [25, 35, 45]) tube(g, metal, x, h, 44, 1.42, 1.56, 1, 6).rotation.x = PI / 2
  }
  for (const y of [26, 35, 45, 55, 59]) box(g, metal, 0, y, 42.34, y > 48 ? 15 : 19, 2.19, 2.38)
  box(g, 0x775439, 0, 24, 42.7, 12, 2.36, 2)
}
// The two power stations have separate castings. Keep the existing
// column frames and replace the old closure discs, lining and base.
for (const [name, u, v] of [
  ['能源站 A', 504.42, 742.39],
  ['能源站 B', 793.07, 918.82],
]) {
  const [g] = assembly(u, v)
  const first = name === '能源站 A'
  g.updateMatrix()
  for (const obj of [...g.children]) {
    if (!obj.isMesh) continue
    const p = obj.position
    if (p.y > 130 || (p.y >= 82 && p.y < 93) || (Math.abs(p.x) > 52 && p.y > 80)) g.remove(obj)
  }
  for (const s of sides) {
    cover(g, s, name)
    shields(g, s)
  }
  footing(g, name)
  services(g, name, first)
  hatch(g)
  basin(g, first)
  cowl(g, first ? -39.31 : -37.74, first ? 147.19 : 145.67, 27)
  cowl(g, first ? 0.91 : 3.14, first ? 140.47 : 141.4, -49)
  cowl(g, first ? 37.83 : 37.92, first ? 142.64 : 143.49, 27)
}
