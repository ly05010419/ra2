import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { PI, sides, part, tube, vec } from '../../engine/kit.js'
import { lathe, local } from '../buildings/utilities/shared.js'
import { plate } from '../buildings/machinery.js'
import { rod, stud } from './castings.js'

const gold = 0xf5c265,
  brass = 0xb68138,
  iron = 0x464145,
  steel = 0x837f7b,
  silver = 0xc4bfb9,
  red = 0xd80c09,
  darkRed = 0x760a0c,
  black = 0x111016
const outline = [
  [-144, 0.1],
  [-142, 5],
  [-136, 9],
  [-120, 15],
  [-92, 23],
  [-68, 30],
  [-43, 34],
  [0, 36],
  [42, 36],
  [69, 35],
  [90, 32],
  [114, 26],
  [132, 18],
  [143, 10],
  [147, 4],
  [147.5, 0.1],
]
const curve = new T.SplineCurve(outline.map(p => new T.Vector2(...p))).getPoints(170)
function radius(x) {
  const i = curve.findIndex(p => p.x >= x)
  if (i < 1) return 0
  const p = curve[i - 1],
    q = curve[i]
  return p.y + ((q.y - p.y) * (x - p.x)) / (q.x - p.x)
}
function radialPoint(x, a, lift = 0) {
  const r = radius(x) + lift
  return vec(x, r * Math.sin(a), r * Math.cos(a))
}
function seam(g, x, w, c, bolts) {
  const r = radius(x)
  tube(
    g,
    c,
    x,
    0,
    0,
    radius(x + w / 2) + 0.62,
    w,
    (radius(x - w / 2) + 0.62) / (radius(x + w / 2) + 0.62),
    96,
  ).rotation.z = PI / 2
  for (const s of sides) {
    const t = x + (s * w) / 2
    part(g, new T.TorusGeometry(radius(t) + 0.53, 0.39, 6, 96), c === red ? darkRed : iron, t, 0, 0).rotation.y = PI / 2
  }
  for (let i = 0; i < bolts; i++) {
    const a = (2 * PI * i) / bolts
    stud(g, x, (r + 0.69) * Math.sin(a), (r + 0.69) * Math.cos(a), 0.84, silver)
  }
}
function engine(g) {
  plate(g, red, 0, 0, 42, 10, 5, 21)
  plate(g, darkRed, 0, 0, 37, 14, 7, 5)
  const pod = local(g, 0, 0, 54)
  pod.rotation.z = -PI / 2
  lathe(
    pod,
    red,
    [
      [1, -13],
      [5, -12],
      [8, -9],
      [9, -6],
      [9, 7],
      [8, 9],
      [5, 11],
      [0.1, 11.8],
    ],
    32,
  )
  for (let i = 0; i < 8; i++) {
    const a = (PI * i) / 4
    stud(pod, 9.2 * Math.cos(a), 6.1, 9.2 * Math.sin(a), 0.55, iron)
    stud(pod, 9.2 * Math.cos(a), -7, 9.2 * Math.sin(a), 0.55, steel)
  }
  for (const y of [-7, 6]) tube(pod, darkRed, 0, y, 0, 9.52, 1.3, 1, 32)
  tube(pod, darkRed, 0, 10.64, 0, 5.73, 1.56, 1, 32)
  tube(pod, red, 0, 11.44, 0, 4.76, 0.98, 0.89, 32)
  tube(pod, black, 0, 11.96, 0, 1.64, 0.52, 1, 24)
  tube(pod, black, 0, -12, 0, 4, 2, 1, 24)
  tube(pod, iron, 0, -13, 0, 2.1, 1.6, 1, 20)
  for (const s of sides) {
    plate(pod, red, 0, 0, 9 * s, 7, 9, 1)
    for (const k of sides) stud(pod, k * 2, 3, 9.52 * s, 0.46, iron)
  }
}
function fin(g) {
  const shape = new T.Shape(
    [
      [-140, 8],
      [-109, 13],
      [-118, 38],
      [-141, 45],
      [-132, 29],
    ].map(p => new T.Vector2(...p)),
  )
  const blade = new T.ExtrudeGeometry(shape, { depth: 3, bevelSize: 0.72, bevelThickness: 0.6, bevelSegments: 2 })
  part(g, blade, red, 0, 0, -1.5)
  for (const s of sides) rod(g, darkRed, vec(-113, 17, 2 * s), vec(-123, 38, 2 * s), 0.64)
  for (let j = -2; j <= 2; j++) {
    const a = j * 0.238,
      p = local(g, -131, 41 * Math.cos(a), 41 * Math.sin(a))
    p.rotation.x = a
    plate(p, darkRed, 0, 0, 0, 24, 3.8, 10.5)
    plate(p, red, 0, 1.67, 0, 23, 1.78, 9.47)
    for (const s of sides) {
      stud(p, s * 9, 2.5, 0, 0.62, iron)
      plate(p, red, s * 11.7, 0, 0, 1, 4.66, 10.2)
      stud(p, s * 12.23, 0, 0, 0.5, iron)
    }
  }
}
function cabin(g) {
  plate(g, iron, 0, -40, 0, 42, 20, 19)
  plate(g, steel, 0, -46, 0, 49, 21, 17)
  plate(g, iron, -4, -55, 0, 46, 6, 16)
  for (const x of [-14, 3, 16]) {
    plate(g, iron, x, -46, 0, 4.7, 23, 19.5)
    for (const s of sides) for (const y of [-52, -45, -39]) stud(g, x, y, 10 * s, 0.77, silver)
  }
  for (const y of [-52, -46, -40]) plate(g, silver, 22, y, 0, 8, 4.8, 19.8)
  for (const s of sides) {
    plate(g, black, -5, -47, 9 * s, 9, 9, 1.2)
    for (let i = -1; i <= 1; i++) plate(g, steel, -5, -47 + i * 3, 9.8 * s, 8, 1.2, 1)
  }
  plate(g, iron, -22, -55, 0, 11, 9, 14)
}
export function kirovGeometry() {
  const g = new T.Group()
  lathe(
    g,
    gold,
    curve.map(p => [p.y, p.x]),
    96,
  ).rotation.z = -PI / 2
  for (const [x, w, c, count] of [
    [-69, 2.7, red, 20],
    [-52, 6, red, 28],
    [0, 7, iron, 32],
    [65, 7, iron, 32],
  ])
    seam(g, x, w, c, count)
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    for (const x of [-43, -15, 12, 39, 55]) stud(g, ...radialPoint(x, a, 1.33), 0.48, steel)
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    for (const [x, end] of [
      [-52, -26],
      [-26, 0],
      [0, 33],
      [33, 65],
    ])
      rod(g, iron, radialPoint(x, a, 0.41), radialPoint(end, a, 0.41), 0.92)
  }
  for (const s of sides) {
    for (const x of [0, -52]) {
      const arm = local(g, x, 0, 0)
      if (s < 0) arm.rotation.x = PI
      engine(arm)
    }
    const crown = local(g, -52, 0, 0)
    crown.rotation.x = (s * PI) / 2
    engine(crown)
    for (const a of [0.56, -0.39]) {
      for (let j = 0; j < 3; j++)
        for (const k of sides) {
          const x = 97 + j * 6,
            angle = (s < 0 ? PI - a : a) + 0.095 * k
          const pane = local(g, ...radialPoint(x, angle, 0.4))
          pane.rotation.x = -angle
          const face = local(pane, 0, 0, 0)
          face.rotation.y = 0.27
          plate(face, brass, 0, 0, 0, 6.6, 5.63, 0.93)
          plate(face, black, 0, 0, 0.5, 5.67, 4.65, 0.68)
        }
    }
  }
  for (let j = 0; j < 4; j++) fin(local(g, 0, 0, 0).rotateX(PI / 4 + (j * PI) / 2))
  cabin(g)
  // Bake the rigid fittings once. The entire formation reuses one geometry.
  g.updateMatrixWorld(true)
  const pieces = []
  g.traverse(o => {
    if (!o.isMesh) return
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    geo.applyMatrix4(o.matrixWorld)
    geo.deleteAttribute('uv')
    const color = o.material.color.clone().convertLinearToSRGB()
    const colors = new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3)
    for (let i = 0; i < colors.count; i++) colors.setXYZ(i, color.r, color.g, color.b)
    geo.setAttribute('color', colors)
    pieces.push(geo)
  })
  return mergeGeometries(pieces)
}
