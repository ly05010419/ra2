import { foundationScale } from '../buildings/footprints.js'
import * as T from 'three'
import { PI, box, part, sides, tube, vec } from '../../engine/kit.js'
import { lathe, local, shared } from '../buildings/utilities/shared.js'
import { drum, plate, radial } from '../buildings/machinery.js'
import { pipe, ring } from '../buildings/architecture/shared.js'
import { oreBay } from './ore-bay.js'

const shell = 0xbcb4a6,
  bright = 0xe5ded0,
  metal = 0x81796e,
  black = 0x383633,
  inset = 0x191816,
  enamel = 0x841d13,
  oxide = 0x571b13
const rivet = new T.SphereGeometry(1, 8, 6)
function bolt(g, x, y, z, r = 3.6) {
  part(g, rivet, bright, x, y, z, r, r, r * 0.79)
}
function downpipe(g, h) {
  const elbow = shared('return-pipe' + h, () => {
    const path = new T.CurvePath()
    path.add(new T.LineCurve3(vec(0, 51, 169), vec(0, h - 24, 169)))
    path.add(new T.CubicBezierCurve3(vec(0, h - 24, 169), vec(0, h - 10, 169), vec(0, h, 159), vec(0, h, 145)))
    path.add(new T.LineCurve3(vec(0, h, 145), vec(0, h, 133)))
    return new T.TubeGeometry(path, 32, 14, 16)
  })
  part(g, elbow, black, 0, 0, 0)
  tube(g, metal, 0, h, 138, 20, 11, 1, 24).rotation.x = PI / 2
  tube(g, black, 0, h, 144, 17, 4, 1, 24).rotation.x = PI / 2
  ring(g, metal, 0, 64, 169, 14, 1.4)
  const foot = local(g, 0, 0, 169)
  drum(foot, inset, 27, 36, 39)
  drum(foot, metal, 26, 39, 55, 0.77)
  drum(foot, black, 19, 55, 59)
  radial(foot, 8, 0, p => {
    box(p, black, 0, 47, 22, 6, 14, 5).rotation.x = -0.31
    tube(p, bright, 0, 42, 24, 2.4, 3, 1, 6)
  })
}
function furnace(g) {
  // Bell, riveted cylindrical shell and skirt. Leave the top of the flue open.
  lathe(
    g,
    shell,
    [
      [0, 36],
      [136, 36],
      [145, 42],
      [145, 48],
      [132, 74],
      [132, 82],
      [137, 86],
      [137, 243],
      [140, 247],
      [128, 273],
      [68, 367],
      [63, 370],
      [63, 432],
      [47, 452],
      [47, 511],
      [62, 515],
      [62, 602],
      [54, 602],
      [54, 532],
      [40, 510],
      [40, 430],
    ],
    80,
  )
  for (const [y, r, c] of [
    [43, 145, metal],
    [83, 135, black],
    [246, 139, metal],
    [273, 128, metal],
    [369, 65, metal],
    [431, 63, metal],
    [453, 47, metal],
    [513, 61, black],
    [600, 62, black],
  ])
    ring(g, c, 0, y, 0, r, 1.65)
  drum(g, inset, 52, 524, 530)
  lathe(
    g,
    black,
    [
      [61, 598],
      [67, 600],
      [69, 618],
      [68, 621],
      [51, 621],
      [49, 618],
      [49, 601],
      [54, 598],
    ],
    72,
  )
  ring(g, metal, 0, 620, 0, 68, 1)
  ring(g, metal, 0, 619, 0, 51, 1.1)
  radial(g, 12, 0.14, p => {
    box(p, black, 0, 558, 62, 1.6, 84, 1.4)
    box(p, metal, 1.4, 558, 62, 0.9, 84, 1.7)
  })
  radial(g, 8, 0.15, p => {
    box(p, black, 0, 164, 137, 2, 158, 1.6)
    box(p, metal, -2, 164, 137, 1, 158, 1.9)
    for (const s of sides) for (let j = 0; j < 9; j++) bolt(p, s * 10, 95 + 17 * j, 136.8, 3.96)
  })
  radial(g, 6, 0.64, p => {
    const seam = local(p, 0, 273, 128)
    seam.rotation.x = -Math.atan2(60, 94)
    box(seam, black, 0, 55, 0, 2, 111, 1.6)
    box(seam, metal, -2, 55, 0, 1.7, 111, 2)
    for (const s of sides) for (let j = 0; j < 7; j++) bolt(seam, s * 8, 8 + j * 15.3, 0, 4.2)
  })
  radial(g, 10, 0.64, p => {
    const lug = local(p, 0, 260, 134)
    lug.rotation.x = -0.45
    tube(lug, metal, 0, 0, 0, 9, 4).rotation.x = PI / 2
    tube(lug, bright, 0, 0, 3, 6, 6, 1, 6).rotation.x = PI / 2
    bolt(lug, 0, 0, 6, 3)
  })
  for (const [angle, height] of [
    [-0.49, 211],
    [-0.105, 142],
    [0.57, 178],
    [1.46, 211],
    [2.25, 172],
    [3.07, 207],
    [3.86, 171],
    [4.72, 205],
  ]) {
    const elbow = local(g, 0, 0, 0)
    elbow.rotation.y = angle
    downpipe(elbow, height)
  }
}

function ventilator(g) {
  plate(g, black, 0, 119, 0, 170, 165, 146)
  for (let row = 0; row < 8; row++) {
    for (const s of sides)
      for (let j = 0; j < 4; j++) plate(g, 0x755643, -63 + j * 42, 52 + row * 20, s * 73, 40, 18, 8)
  }
  // The duct fills the triangular void underneath the sloping louvers.
  const duct = shared('refinery-duct', () => {
    const shape = new T.Shape()
    shape.moveTo(-85, 197)
    shape.lineTo(85, 197)
    shape.lineTo(85, 203)
    shape.lineTo(-85, 317)
    shape.closePath()
    return new T.ExtrudeGeometry(shape, { depth: 146, bevelSize: 1, bevelThickness: 1, bevelSegments: 1 })
  })
  part(g, duct, black, 0, 0, -73)
  for (const s of sides) {
    for (let i = 0; i < 5; i++) {
      const h = 209 + 20 * i
      const w = 143 - 29 * i
      plate(g, i % 2 ? 0x664630 : 0x76513a, -84 + w * 0.5, h, s * 74, w, 18, 6)
      for (let j = 1; j * 40 < w; j++) box(g, inset, -85 + j * 40, h, s * 77, 1.4, 18, 1)
    }
    plate(g, metal, -82, 255, s * 75, 6, 109, 6)
  }
  const hood = local(g, 0, 275, 0)
  hood.rotation.z = -0.604
  plate(hood, oxide, 0, 0, 0, 215, 35, 162)
  box(hood, 0x100b09, 0, 18, 0, 204, 3, 126)
  for (const s of sides) {
    plate(hood, enamel, 0, 16, s * 72, 214, 21, 19)
    plate(hood, oxide, 0, -2, s * 78, 218, 25, 8)
    for (const x of [-96, -45, 10, 62, 99]) bolt(hood, x, -2, s * 83, 2.4)
  }
  plate(hood, enamel, -97, 20, 0, 22, 17, 162)
  for (let j = 0; j < 9; j++) {
    const x = -98 + j * 24.5
    plate(hood, enamel, x, 22, 0, 10, 21, 132)
    for (const s of sides) tube(hood, metal, x, 25, s * 71, 2.8, 3, 1, 6)
  }
  for (const s of sides) {
    pipe(
      g,
      black,
      [
        [-45, 42, s * 96],
        [-45, 126, s * 96],
        [-45, 140, s * 82],
        [-45, 140, s * 72],
      ],
      12,
    )
    for (const y of [44, 90, 120]) tube(g, metal, -45, y, s * 96, 14, 5)
    for (const [z, r] of [
      [75, 36],
      [87, 32],
      [94, 26],
      [99, 18],
      [105, 9],
    ])
      tube(g, r === 9 ? enamel : r === 26 ? black : metal, 19, 101, z * s, r, 10).rotation.x = PI / 2
  }
}

function mill(g) {
  plate(g, inset, -182, 151, 0, 440, 231, 254)
  for (const s of sides) {
    for (let i = 0; i < 10; i++) {
      for (let j = 0; j < 10; j++) plate(g, 0x805f47, -376 + 42 * j + 20 * (i % 2), 48 + 22 * i, s * 128, 40.5, 20, 11)
      for (let j = 0; j < 2; j++) plate(g, 0x795940, 35, 48 + 22 * i, s * (70 + j * 43 + 10 * (i % 2)), 19, 20, 41)
    }
    for (const x of [-391, -270, -167, -41]) {
      plate(g, oxide, x, 148, s * 136, 17, 222, 22)
      plate(g, enamel, x, 148, s * 147, 20, 222, 5)
      for (const y of [52, 144, 238]) bolt(g, x, y, s * 151, 6)
    }
    for (const y of [62, 237]) plate(g, enamel, -179, y, s * 138, 451, 16, 17)
    plate(g, black, 44, 138, 42 * s, 24, 206, 11)
    for (const [x, r, c] of [
      [50, 20, metal],
      [58, 16, black],
      [65, 11, metal],
    ])
      tube(g, c, x, 134, 91 * s, r, 12).rotation.z = PI / 2
    ventilator(local(g, -344, 0, s > 0 ? 132 : -213))
  }
  plate(g, oxide, -145, 267, 0, 413, 37, 266)
  for (const s of sides) {
    plate(g, oxide, 50, 174, 128 * s, 16, 160, 20)
    for (const y of [114, 205, 244]) tube(g, metal, 61, y, 128 * s, 5, 7, 1, 6).rotation.z = PI / 2
    pipe(
      g,
      black,
      [
        [61, 40, 27 * s],
        [64, 100, 27 * s],
        [72, 113, 27 * s],
        [84, 107, 27 * s],
        [84, 44, 27 * s],
      ],
      7.2,
    )
    tube(g, metal, 84, 49, 27 * s, 10, 6)
    plate(g, black, 54, 170, s * 63, 12, 174, 8)
    for (let j = 0; j < 4; j++) tube(g, metal, 62, 135 + 30 * j, s * 63, 3.8, 5, 1, 6).rotation.z = PI / 2
  }
  for (const s of sides) {
    plate(g, enamel, -138, 267, s * 135, 380, 28, 4)
    for (let i = 0; i < 14; i++) bolt(g, -318 + i * 28, 268, s * 138, 2.8)
    for (const z of [65, 106]) {
      plate(g, black, 54, 93, z * s, 12, 100, 6)
      for (const y of [62, 121]) tube(g, metal, 61, y, z * s, 5, 4, 1, 6).rotation.z = PI / 2
    }
  }
  plate(g, enamel, -145, 286, 0, 427, 9, 274)
  plate(g, inset, -120, 292, 0, 377, 6, 140)
  for (const s of sides) {
    plate(g, enamel, -120, 301, s * 73, 400, 17, 20)
    plate(g, metal, -120, 310, s * 73, 381, 2, 6)
    for (let j = 0; j < 20; j++) tube(g, black, -294 + j * 18, 309, s * 78, 1.8, 2, 1, 6)
    for (const x of [-309, -223, -88, 54]) tube(g, black, x, 311, s * 73, 4, 4, 1, 6)
    plate(g, inset, -115, 291, s * 108, 330, 3, 54)
    plate(g, enamel, -117, 285, s * 136, 355, 15, 12)
    for (let i = 0; i < 8; i++) plate(g, oxide, -270 + i * 42, 295, s * 108, 9, 10, 49)
    plate(g, enamel, -30, 280, s * 141, 62, 41, 23)
    for (const x of [-52, -9]) bolt(g, x, 282, s * 154, 6)
    // Braced jambs with locking handles and exposed return pipes.
    plate(g, enamel, -36, 152, s * 148, 12, 221, 10)
    for (const y of [65, 159, 230]) tube(g, black, -36, y, s * 155, 8, 7).rotation.x = PI / 2
    for (const y of [69, 162, 233]) tube(g, metal, -36, y, s * 159, 4, 5, 1, 6).rotation.x = PI / 2
    pipe(
      g,
      black,
      [
        [51, 47, s * 29],
        [65, 75, s * 29],
        [65, 105, s * 29],
        [52, 119, s * 29],
      ],
      8,
    )
  }
  for (let i = 0; i < 19; i++) plate(g, oxide, -295 + i * 19, 299, 0, 7, 10, 130)
  for (const x of [-308, 67]) plate(g, enamel, x, 300, 0, 14, 14, 163)
  for (const z of [-91, 0, 91]) box(g, inset, 62, 266, z, 4, 19, 40)
}

function plinth(g) {
  const outline = [
    [-529, -210],
    [-462, -326],
    [-294, -326],
    [-294, -374],
    [-191, -491],
    [7, -491],
    [112, -377],
    [112, -177],
    [395, -177],
    [395, 249],
    [111, 249],
    [111, 374],
    [-2, 470],
    [-195, 470],
    [-307, 375],
    [-307, 276],
    [-454, 276],
    [-528, 208],
  ]
  g.userData.foundation = new Float32Array(outline.flat())
  const path = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z)))
  const shape = new T.ExtrudeGeometry(path, { depth: 43, bevelSegments: 1, bevelSize: 3, bevelThickness: 3 })
  part(g, shape, 0x514b43, 0, -7, 0).rotation.x = -PI / 2
  for (const s of sides) {
    for (let i = 0; i < 10; i++) tube(g, metal, -462 + i * 24, 39, s * 254, 3, 2, 1, 6)
  }
}
export function refinery(g) {
  g.scale.setScalar(foundationScale('NAREFN', 1141, 967))
  plinth(g)
  mill(g)
  const pump = local(g, -365, 0, 226)
  plate(pump, black, 0, 86, 0, 110, 40, 52)
  plate(pump, metal, 0, 108, 0, 96, 5, 40)
  for (const x of [-36, 0, 36]) {
    tube(pump, black, x, 56, 0, 13, 35)
    tube(pump, metal, x, 43, 0, 16, 6)
    tube(pump, 0xfc2911, x, 89, 27, 3, 4).rotation.x = PI / 2
    pipe(
      pump,
      black,
      [
        [x, 103, 0],
        [x, 157, 0],
        [x, 168, -8],
        [x, 168, -31],
      ],
      11,
    )
    for (const y of [114, 143]) tube(pump, metal, x, y, 0, 12, 4)
  }
  for (const [z, r, c] of [
    [14, 34, black],
    [23, 30, metal],
    [30, 23, black],
    [36, 17, metal],
    [42, 9, enamel],
  ])
    tube(pump, c, -14, 165, z, r, 10).rotation.x = PI / 2
  for (let i = 0; i < 8; i++) bolt(pump, -14 + 25 * Math.cos((i * PI) / 4), 165 + 25 * Math.sin((i * PI) / 4), 33, 2.4)
  g.userData.vents = []
  for (const s of sides) {
    const stack = local(g, -103, 0, s * 278)
    if (s < 0) stack.scale.set(0.96, 0.95, 0.96)
    furnace(stack)
    g.userData.vents.push(stack.localToWorld(vec(0, 621, 0)).toArray())
  }
  oreBay(g)
}
