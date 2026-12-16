import * as T from 'three'
import { PI, box, part, sides, tube, vec } from '../../engine/kit.js'
import { cellSize } from '../buildings/footprints.js'
import { assembly, bevel, star } from './parts.js'
import { local, plate, rod, stud, panel } from './energy/shared.js'

const keel = 0x33363a,
  seam = 0x232224,
  deck = 0x625e56,
  gunmetal = 0x737073
const aluminium = 0xb8b7b0,
  ivory = 0xf0dfbb,
  chrome = 0xe7e6df
const glass = 0x302b46,
  enamel = 0xed1a10,
  wine = 0x80170f

// Stations from transom to bow. Each row gives the longitudinal position,
// half-beam and rise at the sheer line. The submerged chine draws in forward.
const launch = [
  [-142, 25, 0],
  [-140, 33, 0],
  [-134, 40, 0],
  [-124, 43, 0],
  [-86, 44, 0],
  [-36, 45, 0],
  [10, 45, 0],
  [53, 44, 1],
  [84, 40, 3],
  [108, 32, 5],
  [125, 21, 7],
  [139, 7, 9],
  [142, 1, 9],
]
const cruiser = [
  [-210, 30, 0],
  [-203, 37, 0],
  [-148, 40, 0],
  [-105, 42, 0],
  [-70, 45, 0],
  [-24, 47, 0],
  [15, 48, 0],
  [55, 49, 0],
  [88, 47, 1],
  [121, 42, 3],
  [149, 35, 5],
  [175, 25, 7],
  [195, 13, 9],
  [210, 1, 11],
]

function hull(g, stations, small) {
  function contour(y, scale, cut) {
    const row = stations.map(([x, w, rise]) =>
      vec(x - (x > 0 ? (cut * x * x) / stations.at(-1)[0] ** 2 : 0), y + rise, w * scale),
    )
    return [
      ...row,
      ...row
        .slice()
        .reverse()
        .map(v => vec(v.x, v.y, -v.z)),
    ]
  }
  let prev = contour(-12, 0.68, 26)
  function strake(color, y, scale, cut = 0) {
    const next = contour(y, scale, cut)
    const points = []
    for (let i = 0; i < prev.length; i++) {
      const j = (i + 1) % prev.length
      for (const p of [prev[i], prev[j], next[j], prev[i], next[j], next[i]]) points.push(p.x, p.y, p.z)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.computeVertexNormals()
    part(g, geo, color, 0, 0, 0)
    prev = next
  }
  strake(keel, 1, 0.91, 18)
  strake(0x444648, small ? 12 : 8, 0.98, 9)
  strake(seam, 14, 1, 6)
  strake(0x9f9074, 16, 1.005, 5)
  const chine = prev
  strake(small ? aluminium : 0x939494, 32, 1, 0)
  const shoulder = prev
  strake(chrome, 35, 0.95)
  strake(aluminium, 36, 0.88, 5)
  strake(seam, 35, 0.86, 7)
  const rim = prev
  strake(deck, 35, 0, 7)
  for (const s of sides) {
    for (let i = 1; i < stations.length - 1; i++) {
      const a = rim[i].clone(),
        b = rim[i + 1].clone()
      a.z *= s
      b.z *= s
      rod(g, gunmetal, a, b, 1.5, 1.5, 8)
      if (i < 2) continue
      const low = chine[i].clone(),
        high = shoulder[i].clone()
      low.z *= s
      high.z *= s
      rod(g, gunmetal, low, high, 0.58, 0.58, 6)
      for (const t of [0.18, 0.83]) {
        const joint = low.clone().lerp(high, t)
        stud(g, joint.x, joint.y, joint.z, 1.1)
      }
      if (i % 2 === 0) tube(g, chrome, a.x, a.y + 2, a.z * 0.9, 2, 4, 1, 8)
    }
    for (let i = -2; i < 3; i++) {
      const x = i * (small ? 36 : 51)
      box(g, seam, x, 35.35, s * 33, small ? 32 : 47, 0.7, 6)
      for (let j = -3; j <= 3; j++) box(g, gunmetal, x + j * 4, 36, s * 33, 2, 1, 5)
    }
  }
  const bow = stations.at(-1)[0]
  plate(g, gunmetal, bow - 39, 43, 0, 34, 4, 13).rotation.z = 0.085
  for (const s of sides) tube(g, aluminium, bow - 34, 47, s * 4, 2.1, 7)
  rod(g, aluminium, vec(bow - 28, 46, 0), vec(bow - 9, 48, 0), 2.2)
}

function deckhouse(g, x, y, w, d, h, c) {
  bevel(g, seam, x, y, 0, w + 3, 4, d + 3, w + 2, d + 2, 8)
  bevel(g, c, x, y + 3, 0, w, h, d, w - 22, d - 11, 9)
  bevel(g, gunmetal, x, y + h + 3, 0, w - 21, 2, d - 10, w - 22, d - 11, 8)
  bevel(g, c, x, y + h + 5, 0, w - 22, 2, d - 12, w - 25, d - 15, 7)
  for (const s of sides) {
    const side = local(g, x, y + 3, (s * d) / 2)
    side.rotation.x = -s * Math.atan2(5.5, h)
    box(side, seam, 0, h * 0.68, 0, w - 36, h * 0.5, 1.6)
    box(side, glass, 0, h * 0.68, s * 0.6, w - 37, h * 0.42, 1.2)
    box(side, chrome, 0, h * 0.87, s * 1.1, w - 37, 0.7, 0.5)
    for (let i = 0; i < 6; i++) box(side, gunmetal, -w * 0.24 + i * 2.7, h * 0.22, s * 0.4, 1.3, h * 0.19, 1)
    for (const a of [-1, 0, 1]) box(side, c, (a * (w - 38)) / 2, h * 0.68, s * 1.1, 1.7, h * 0.46, 1.4)
    for (const a of sides) stud(side, (a * (w - 32)) / 2, h * 0.18, 0, 1.3, chrome)
  }
  const front = local(g, x + w / 2, y + 3, 0)
  front.rotation.z = Math.atan2(11, h)
  for (const s of sides) {
    box(front, glass, 0, h * 0.67, (s * (d - 25)) / 4, 2, h * 0.52, (d - 28) / 2)
    box(front, chrome, 1, h * 0.92, (s * (d - 25)) / 4, 0.6, 0.9, (d - 28) / 2)
    for (const a of sides) stud(g, x + a * (w * 0.5 - 21), y + h + 7, s * (d * 0.5 - 12), 1.2)
  }
}

function smallBoat(g) {
  hull(g, launch, true)
  bevel(g, ivory, 30, 35, 0, 103, 10, 53, 98, 50, 10)
  deckhouse(g, 42, 41, 77, 49, 19, ivory)
  plate(g, seam, 33, 68, 0, 21, 3, 25)
  plate(g, gunmetal, 33, 70, 0, 17, 2, 21)
  plate(g, aluminium, -85, 41, 0, 30, 13, 23)
  plate(g, chrome, -85, 48, 0, 24, 2, 18)
  for (const s of sides) {
    box(g, gunmetal, 56, 52, s * 22.6, 1, 18, 1.1).rotation.x = -s * 0.27
    for (let i = 0; i < 6; i++) box(g, seam, -117 + i * 2.3, 59, s * 17, 1.3, 1, 10)
  }
  for (const s of sides) {
    const z = s * 17
    plate(g, wine, -117, 43, z, 31, 16, 28)
    plate(g, enamel, -117, 54, z, 30, 10, 28)
    for (const a of sides) stud(g, -117 + 10 * a, 59, z, 1.5)
    panel(g, enamel, -37, 46, s * 19, 42, 18, 11, 2)
    plate(g, wine, -34, 57, s * 16, 31, 7, 9).rotation.z = -0.42
    tube(g, aluminium, -35, 54, s * 22, 6, 6).rotation.x = PI / 2
  }
  plate(g, aluminium, -141, 24, 0, 8, 35, 12)
  tube(g, keel, -36, 43, 0, 20, 16)
  const stripe = local(g, -38, 55, 0)
  stripe.rotation.z = 0.59
  for (const [color, y, h, r, tip] of [
    [wine, 0, 12, 17, 17],
    [chrome, 12, 26, 16.5, 15],
    [enamel, 38, 27, 15, 12.5],
    [0xfffefa, 65, 21, 12.5, 10],
    [chrome, 86, 17, 10, 8],
    [gunmetal, 103, 2, 8.5, 8.5],
    [wine, 105, 1, 6.6, 6.6],
  ])
    tube(stripe, color, 0, y + h / 2, 0, r, h, tip / r, 32)
}

function largeBoat(g) {
  hull(g, cruiser, false)
  bevel(g, gunmetal, -76, 34, 0, 253, 12, 81, 238, 77, 10)
  bevel(g, ivory, -47, 46, 0, 146, 14, 82, 138, 76, 8)
  deckhouse(g, -27, 56, 86, 72, 29, ivory)
  deckhouse(g, -142, 46, 73, 62, 18, 0xa39a88)
  plate(g, seam, -90, 51, 0, 19, 9, 38)
  for (let i = -4; i <= 4; i++) box(g, gunmetal, -90, 57, i * 4, 16, 3, 2)
  for (const s of sides) {
    const side = local(g, 0, 0, 0)
    if (s < 0) side.rotation.y = PI
    panel(side, wine, -s * 132, 27, 45, 139, 36, 19, 3)
    bevel(side, enamel, -s * 145, 13, 47, 106, 35, 21, 74, 14, 5)
    plate(side, keel, -s * 132, 26, 56.9, 87, 6, 1.8)
    box(side, aluminium, -s * 132, 26, 57.9, 80, 1.6, 0.8)
    for (let i = 0; i < 6; i++) box(side, keel, -s * (120 + i * 4), 38, 55.7, 2.1, 8, 1.3)
    for (const a of sides) for (const h of [18, 33]) stud(side, -s * 182 + a * 4, h, 56, 1.5)
    for (const a of sides) {
      const x = s * (-46 + a * 21)
      box(side, gunmetal, x, 51, 40.5, 1.2, 12, 1)
      for (let i = 0; i < 4; i++) box(side, seam, x + s * (4 + 2 * i), 55, 39.6, 1.2, 5, 1.4)
    }
    panel(side, enamel, -s * 40, 30, 49, 57, 51, 22, 3)
    star(side, -s * 40, 30, 61, 19, 0, 0xfffdf4)
    for (const a of sides) {
      plate(side, aluminium, s * (-79 + a * 11), 43, 43, 11, 22, 8)
      for (let i = 0; i < 4; i++) box(side, keel, s * (-79 + a * 11), 39 + i * 4, 47, 7, 1, 2)
    }
    for (const x of [-25, -145]) {
      const y = x === -25 ? 92 : 71,
        z = x === -25 ? s * 15 : 0
      if (z === 0 && s < 0) continue
      tube(g, keel, x, y + 2, z, 7, 5)
      tube(g, aluminium, x, y + 7, z, 5, 5)
      tube(g, chrome, x, y + 26, z, 2.7, 36, 0.72)
      tube(g, gunmetal, x, y + 44, z, 2.2, 2)
    }
    const pod = local(g, 0, 0, s * 21)
    plate(pod, keel, 89, 41, 0, 116, 7, 27)
    for (const x of [51, 110]) {
      plate(pod, 0xb39568, x, 45, 0, 12, 7, 23)
      for (const a of sides) stud(pod, x, 47, 11 * a, 1.8)
    }
    for (const [color, x, len, r, tip] of [
      [keel, 33, 5, 10, 10],
      [chrome, 38, 29, 11, 13],
      [0xfffefa, 67, 61, 13, 11],
      [enamel, 128, 10, 11, 8],
      [enamel, 138, 10, 8, 2],
      [wine, 148, 2, 2, 0],
    ])
      tube(pod, color, x + len / 2, 59, 0, r, len, tip / r, 32).rotation.z = -PI / 2
    for (const a of sides) {
      bevel(pod, enamel, 54, 57, a * 11, 35, 5, 9, 30, 7, 2)
    }
    bevel(pod, enamel, 51, 59, 0, 33, 19, 4, 21, 4, 1)
    plate(g, aluminium, -183, 44, s * 23, 22, 8, 13)
    for (let i = 0; i < 4; i++) box(g, seam, -189 + i * 4, 48, s * 23, 2, 2, 9)
    for (let i = 0; i < 5; i++) {
      const x = 57 + 20 * i,
        y = 37 + 0.052 * (x - 55)
      plate(g, gunmetal, x, y, s * 5, 18, 2, 9)
      stud(g, x - 6, y + 1, s * 5, 1.1)
    }
  }
  plate(g, gunmetal, -157, 76, 0, 10, 12, 5)
  plate(g, enamel, -157, 83, 0, 9, 9, 5)
}

assembly(78, '苏军快艇', 2053, 433, -1.68, g => {
  g.scale.setScalar((1.65 * cellSize) / 284)
  g.userData.motionIndex = 13
  g.userData.vessel = { radius: 63, speed: 132, frame: new T.Matrix4() }
  smallBoat(g)
})
assembly(79, '苏军巡洋舰', 1764, 204, 3.38, g => {
  g.scale.setScalar((2.5 * cellSize) / 420)
  g.userData.motionIndex = 14
  g.userData.vessel = { radius: 93, speed: 98, frame: new T.Matrix4() }
  largeBoat(g)
})
