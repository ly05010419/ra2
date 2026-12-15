import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import { PI, box, cube, createRandom, part, sides, tube, vec } from '../../engine/kit.js'
import { local, lathe } from '../buildings/utilities/shared.js'
import { ring } from '../buildings/architecture/shared.js'
import { bevel, coal, drum, iron, zinc } from './parts.js'
import { hammerAndSickle } from './emblem.js'
import { salvageArm } from './yard-arm.js'

const stone = [0xe3d2ad, 0xe8d8ba, 0xf6e4be, 0xdac6a0, 0xeee0c2, 0xe5d1b3]
const paint = 0xc52c26,
  oxide = 0x822723,
  slate = 0x544e4a,
  brass = 0xe6b953,
  edging = 0xb3a38c

// Form the end section of a casting in the YZ plane and pull it across X.
function casting(parent, c, x, width, outline) {
  const shape = new T.Shape(outline.map(([z, y]) => new T.Vector2(z, y)))
  const geo = new T.ExtrudeGeometry(shape, {
    depth: width - 1.2,
    bevelSize: 0.6,
    bevelThickness: 0.6,
    bevelSegments: 1,
  })
  geo.translate(0, 0, 0.6 - width / 2)
  part(parent, geo, c, x, 0, 0).rotation.y = -PI / 2
}

function pad(g) {
  bevel(g, slate, 0, 0, 0, 336, 3, 308, 336, 308, 32)
  bevel(g, 0xb8a998, 0, 3, 0, 336, 2, 308, 335, 307, 32)
  // Individual slab joints follow the chamfered perimeter.
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 7; j++) {
      const x = -147 + 42 * i,
        z = -132 + 44 * j
      const c = [0xc9bdac, 0xccc1b2, 0xd7cbb9, 0xc3b7a3][(i * 7 + j * 3) % 4]
      if (Math.abs(x) === 147 && Math.abs(z) === 132) {
        const slab = local(g, x, 5, z)
        slab.rotation.y = x < 0 ? PI : 0
        const s = Math.sign(z * x)
        const outline = [
          [-20.6, -21.6],
          [20.6, -21.6],
          [20.6, -10.4],
          [-11.4, 21.6],
          [-20.6, 21.6],
        ]
        const shape = new T.Shape(outline.map(([a, b]) => new T.Vector2(a, -b * s)))
        part(slab, new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }), c, 0, 0, 0).rotation.x = -PI / 2
      } else box(g, c, x, 5.5, z, 41.3, 1, 43.3)
    }
  }
  const loading = local(g, -47, 6.1, 108)
  box(loading, 0x645f52, 0, 0.06, 0, 45, 0.11, 47)
  box(loading, 0xd1c4aa, 0, 0.15, 0, 43.5, 0.1, 45.5)
  for (const s of sides) {
    for (const k of sides) tube(loading, iron, s * 18, 0.24, k * 19, 1, 0.28, 1, 6)
    box(loading, iron, 0, 0.28, s * 20, 11, 0.17, 1.3)
  }
  for (const s of sides) {
    for (let i = 0; i < 8; i++) {
      box(loading, i % 2 ? 0xf6d447 : coal, (i - 3.5) * 10, 0.15, s * 37, 10, 0.4, 6)
      box(loading, i % 2 ? coal : 0xf6d447, s * 37, 0.15, (i - 3.5) * 8.5, 6, 0.4, 8.5)
    }
  }
}

// Return bends are continuous tubes. The highlight travels around the elbow.
function conduit(g, color, points, r) {
  const path = new T.CatmullRomCurve3(points.map(p => vec(...p)))
  part(g, new T.TubeGeometry(path, points.length * 5, r, 12, false), color, 0, 0, 0)
}

function engineRoom(g) {
  bevel(g, coal, 0, 6, -65, 151, 12, 153, 148, 150, 6)
  box(g, slate, 0, 49, -65, 132, 69, 125)
  box(g, iron, 0, 85, -67, 137, 8, 121)
  for (let i = -3; i <= 3; i++) {
    box(g, i % 2 ? 0x918a7f : 0x716964, i * 18, 91, -65, 17.4, 6, 118)
    for (const z of [-114, -25]) tube(g, coal, i * 18, 94, z, 1.3, 1.3, 1, 6)
  }
  for (const i of [-1, 0, 1]) {
    box(g, coal, i * 16, 94, -65, 14, 2, 97)
    box(g, paint, i * 16, 98, -65, 10, 7, 93)
    box(g, 0xe34733, i * 16, 102, -65, 8, 1, 91)
  }
  for (const s of sides) {
    const x = s * 51
    // Canted red grilles above the two rear air intakes.
    box(g, coal, x, 67, -102, 38, 77, 47)
    box(g, edging, x, 85, -126, 42, 38, 7)
    const vent = local(g, x, 110, -99)
    vent.rotation.x = 0.59
    box(vent, oxide, 0, 0, 0, 38, 12, 56)
    box(vent, coal, 0, 6, 0, 34, 2, 53)
    for (const side of sides) {
      box(vent, 0xe85443, side * 18, 6, 0, 3, 7, 58)
      box(vent, paint, 0, 6, side * 27, 38, 7, 3)
    }
    for (let j = 0; j < 5; j++) {
      box(vent, paint, 0, 9, j * 10 - 20, 34, 3, 10).rotation.x = -0.39
      box(vent, 0xee7455, 0, 12, j * 10 - 15.6, 34, 1, 1.5)
    }
    for (const side of sides) {
      box(vent, 0xf5b294, side * 18, 10, 0, 1.25, 1, 54)
      for (const j of [-24, 0, 24]) tube(vent, iron, side * 18, 10.6, j, 1.12, 0.8, 1, 8)
    }
    for (const z of [-78, -51]) {
      conduit(
        g,
        0x888888,
        [
          [s * 54, 94, z],
          [s * 64, 91, z],
          [s * 70, 82, z],
          [s * 73, 67, z],
          [s * 73, 26, z],
          [s * 61, 20, z],
        ],
        5.8,
      )
      for (const y of [41, 63]) {
        tube(g, iron, s * 73, y, z, 6.7, 3, 1, 16)
        ring(g, 0xb7b4ad, s * 73, y + 1, z, 6.45, 0.64)
        tube(g, iron, s * 80, y, z, 1.4, 2, 1, 6).rotation.z = PI / 2
      }
      box(g, 0x292a2b, s * 67, 54, z, 5, 21, 18)
      for (const j of [-1, 1]) box(g, 0x77726c, s * 68, 56, z + j * 10, 3, 44, 2)
    }
    // Horizontal yellow reservoir, its support bands and its slatted heat shield.
    const reservoir = local(g, s * 79, 34, -91)
    reservoir.rotation.x = PI / 2
    drum(reservoir, 0, 0, [
      [iron, 0, 15.6, 60],
      [0xdabc51, 1, 17, 54],
      [zinc, 32, 8, 8],
    ])
    for (const y of [-27, -15, 21, 28]) ring(reservoir, iron, 0, y, 0, 17, 1.5)
    tube(reservoir, 0x363638, 0, 29, 0, 12, 4, 1, 20)
    ring(reservoir, zinc, 0, 30, 0, 10.1, 0.86)
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4
      tube(reservoir, 0xd0c3aa, 10 * Math.sin(a), 31, 10 * Math.cos(a), 1.1, 2, 1, 6)
    }
    conduit(
      g,
      0x92979e,
      [
        [s * 79, 34, -53],
        [s * 79, 34, -45],
        [s * 77, 27, -37],
        [s * 64, 25, -36],
      ],
      6,
    )
    box(g, coal, s * 94, 32, -91, 6, 20, 37)
    for (let j = 0; j < 4; j++) box(g, zinc, s * 97, 25 + j * 5, -91, 3, 2, 35)
    drum(g, s * 81, -132, [
      [coal, 17, 14, 20],
      [oxide, 40, 13, 35],
      [paint, 57, 14, 5],
      [coal, 60, 10, 2],
    ])
    for (const y of [27, 49, 59]) ring(g, 0x69201e, s * 81, y, -132, 13.3, 1.12)
    box(g, iron, s * 71, 78, -108, 4, 49, 32)
    for (let i = 0; i < 5; i++) box(g, 0x211d1e, s * 73.4, 65 + i * 6, -108, 1.1, 3.8, 24)
    for (const j of [-1, 1]) box(g, 0xb09d85, s * 73, 78, -108 + j * 15, 3, 50, 3)
    for (const z of [-22, -4, 14]) {
      conduit(
        g,
        0x959294,
        [
          [s * 65, 38, z],
          [s * 78, 36, z],
          [s * 82, 26, z],
          [s * 80, 14, z],
          [s * 71, 12, z],
        ],
        3.8,
      )
    }
    box(g, iron, s * 79, 10, -79, 38, 7, 128)
    box(g, coal, s * 96, 14, -84, 3, 4, 113)
    for (let j = 0; j < 7; j++) tube(g, zinc, s * 94, 15, -133 + 16 * j, 1.6, 2, 1, 6)
    for (let i = -1; i <= 1; i++) box(g, iron, x + 9 * i, 47, -130, 6, 50, 5)
    box(g, zinc, x, 21, -135, 36, 3, 9)
  }
}

function loadingBay(g) {
  const sample = createRandom(9245)
  const block = () => stone[Math.floor(sample() * stone.length)]
  // A sloping sandstone shield with staggered courses of individual blocks.
  const rake = Math.atan(33 / 108)
  casting(g, 0xb29e81, 0, 146, [
    [-24, 7],
    [22, 7],
    [-11, 115],
    [-24, 115],
  ])
  for (let i = 0; i < 7; i++) box(g, block(), (i - 3) * 20.9, 115, -17, 20.5, 2.1, 13)
  const wall = local(g, 0, 7, 22)
  wall.rotation.x = -rake
  for (let row = 0; row < 10; row++) {
    const start = -73 - (row % 2 ? 10 : 0)
    for (let col = 0; col < 8; col++) {
      const left = Math.max(start + 21 * col, -73),
        right = Math.min(start + 21 * (col + 1), 73)
      if (right - left < 1) continue
      box(wall, block(), (left + right) / 2, 5.62 + row * 11.25, 0.25, right - left - 0.27, 11.02, 2.1 + sample() * 0.5)
    }
  }
  for (const s of sides) {
    const x = 62 * s
    casting(g, 0xb6a483, x, 20, [
      [-29, 7],
      [57, 7],
      [57, 16],
      [36, 36],
      [12, 40],
      [-11, 115],
      [-30, 91],
    ])
    for (let i = 0; i < 2; i++) box(g, 0xb9a588, x, 21 + 10 * i, 51 - 10 * i, 21, 5, 13.7).rotation.x = PI / 4
    for (let row = 0; row < 9; row++) {
      const y = 12.7 + 11 * row
      const end = 22 - (y - 2) * Math.tan(rake)
      for (let z = -24; z < end;) {
        const next = Math.min(end, z + (z === -24 && row % 2 ? 10 : 20))
        if (next - z > 1) box(g, block(), s * 73.3, y, (z + next) / 2, 1.4, 10.4, next - z - 0.6)
        z = next
      }
    }
    box(g, block(), x, 12, 55, 21, 11, 8)
    const vent = local(wall, s * 31, 101, 2)
    box(vent, 0x805031, 0, 0, 0, 22, 17, 2)
    box(vent, coal, 0, 0, 1.1, 19, 14, 1)
    for (let k = -3; k <= 3; k++) box(vent, 0xb1855d, k * 2.6, 0, 1.8, 0.85, 14, 0.9)
    for (let k = -2; k <= 2; k++) box(vent, 0xa27b54, 0, k * 2.7, 2, 19, 0.7, 0.6)
  }
  // Black rolling door, ramp and the casting that projects over the opening.
  casting(g, 0x302d2c, 0, 99, [
    [6, 7],
    [52, 7],
    [35, 69],
    [4, 84],
    [-8, 75],
  ])
  const door = local(g, 0, 9, 52)
  door.rotation.x = -Math.atan(17 / 62)
  for (let i = 0; i < 10; i++) box(door, i < 3 ? 0xb7a891 : 0x6a6158, 0, 3.3 + i * 6.4, 0, 96, 6.32, 1.7)
  for (const s of sides) box(door, coal, s * 48.5, 32, 1, 3, 65, 4)
  const stencil = hammerAndSickle(door, 0, 25, 1.1, 22, 0xf72d2a, 2)
  for (const mesh of stencil.children) mesh.userData.aggregate = 1.34
  box(door, iron, 0, 1, 1.9, 100, 3, 5)
  box(g, 0x736b65, 0, 75, 18, 104, 23, 48)
  box(g, 0xb6aaa0, 0, 88, 18, 109, 4, 50)
  box(g, coal, 0, 76, 43, 98, 15, 2)
  box(g, iron, 0, 67, 44, 107, 4, 4)
  for (let i = -3; i <= 3; i++) {
    box(g, i % 2 ? 0x272324 : 0x2d2929, i * 13.8, 76, 44.2, 13.35, 12.7, 0.8)
    for (const y of [71, 81]) tube(g, iron, i * 13.8 + 5, y, 44.7, 0.76, 1, 1, 6).rotation.x = PI / 2
  }
  box(g, zinc, 0, 84, 44.1, 106, 1.44, 2.4)
  for (const s of sides) {
    box(door, 0x958579, s * 46.5, 33, 1.7, 1.25, 63, 2)
    for (let i = 0; i < 7; i++) tube(door, zinc, s * 48.5, 6 + i * 8, 3, 1.05, 1, 1, 6).rotation.x = PI / 2
    for (const x of [19, 42]) for (const z of [1, 37]) tube(g, iron, x * s, 90, z, 1.05, 1, 1, 6)
  }
  box(g, coal, 0, 61, 40, 99, 10, 4)
  const stripe = new T.Shape(
    [
      [-9, -5],
      [0, -5],
      [9, 5],
      [0, 5],
    ].map(([x, y]) => new T.Vector2(x, y)),
  )
  const marking = new T.ExtrudeGeometry(stripe, { depth: 0.6, bevelEnabled: false })
  for (let j = -2; j <= 2; j++) part(g, marking, 0xffd451, j * 19, 61, 42.1)
  for (const s of sides) {
    const x = s * 30
    for (const d of sides) {
      box(g, iron, x + 4 * d, 91, 16, 5, 4, 39)
      box(g, paint, x + 4 * d, 94, 30, 6, 5, 13)
      tube(g, coal, x + 4 * d, 97, 30, 1.9, 2, 1, 8)
    }
    box(g, oxide, x, 93, 35, 18, 3, 4)
    box(g, edging, 52 * s, 75, 18, 3, 22, 50)
  }
}

// A ribbed onion dome. Each flute twists slightly from the lower band
// to the finial, so the highlight stays attached when the view changes.
function cupola(g) {
  const profile = [
    [12, 119],
    [17, 121],
    [21, 126],
    [23, 133],
    [22.5, 139],
    [20, 145],
    [16, 151],
    [10, 158],
    [5, 164],
    [2.5, 171],
    [2, 178],
  ]
  const points = [],
    indices = [],
    n = 128
  const curve = new T.SplineCurve(profile.map(([r, y]) => new T.Vector2(r, y)))
  for (const { x: r, y } of curve.getPoints(48)) {
    const start = points.length / 3
    for (let j = 0; j < n; j++) {
      const a = (2 * PI * j) / n
      const radius = r * (0.958 + 0.042 * Math.cos(16 * a))
      const angle = a + 0.0016 * (y - 120)
      points.push(radius * Math.sin(angle), y, radius * Math.cos(angle))
      if (start) {
        const p = start + j,
          q = start + ((j + 1) % n)
        indices.push(p - n, q - n, p, q - n, q, p)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  part(g, geo, 0xffd878, 0, 0, 0)
  const orb = new T.SphereGeometry(1, 20, 12)
  part(g, orb, brass, 0, 182, 0, 5, 6, 5)
  tube(g, brass, 0, 194, 0, 1.25, 22, 0.55, 10)
  box(g, brass, 0, 198, 0, 14, 1.5, 1.6).rotation.y = -0.45
}

function tower(g) {
  bevel(g, iron, 0, 6, 0, 114, 10, 100, 110, 96, 8)
  bevel(g, edging, 0, 16, 0, 108, 7, 94, 108, 94, 6)
  drum(
    g,
    0,
    0,
    [
      [coal, 29, 39, 14],
      [iron, 58, 32, 52],
      [edging, 84, 33, 6],
      [coal, 91, 23, 9],
      [brass, 96, 26, 3],
      [iron, 100, 25, 5],
      [coal, 110, 18, 17],
      [brass, 120, 18, 3],
    ],
    24,
  )
  lathe(g, zinc, [
    [28, 98],
    [28, 101],
    [22, 104],
    [18, 105],
  ])
  for (const [r, y] of [
    [35, 33],
    [33, 71],
    [32, 86],
    [23, 94],
    [27, 101],
    [19, 120],
  ])
    ring(g, y > 93 ? brass : iron, 0, y, 0, r, 1.2)
  for (let j = 0; j < 10; j++) {
    const a = (PI * j) / 5
    const column = local(g, 19 * Math.sin(a), 110, 19 * Math.cos(a))
    column.rotation.y = a
    box(column, 0xd9c8ac, 0, 0, 0, 5, 16, 5)
    for (const side of sides) box(column, brass, 0, side * 7, 0, 7, 2.3, 7)
    box(g, 0x635b52, 32 * Math.sin(a), 56, 32 * Math.cos(a), 3, 43, 3).rotation.y = a
  }
  for (const s of sides) {
    const cheek = local(g, 0, 0, 0)
    cheek.rotation.y = (s * PI) / 2
    casting(cheek, 0xbcb19d, 0, 28, [
      [23, 23],
      [50, 23],
      [50, 65],
      [34, 85],
      [24, 85],
    ])
    for (const k of sides) {
      box(cheek, zinc, k * 13, 74, 42, 2, 26, 2).rotation.x = -0.67
      for (let j = 0; j < 3; j++) tube(cheek, iron, k * 10, 73 + j * 4, 45 - j * 3, 1, 2, 1, 6).rotation.x = PI / 2
    }
    for (const y of [33, 52]) {
      box(cheek, iron, 0, y, 48, 38, 14, 19)
      box(cheek, zinc, 0, y + 7, 49, 39, 2, 21)
    }
    box(g, coal, 0, 47, s * 31, 38, 33, 9)
    for (let j = 0; j < 3; j++) box(g, zinc, 0, 38 + j * 9, s * 37, 32, 4, 7)
  }
  for (const y of [39, 63]) box(g, iron, -63, y, 0, 83, 12, 22)
  const dome = local(g, 0, 9.6, 0)
  dome.scale.set(1.05, 0.92, 1.05)
  cupola(dome)
}

export function constructionYard(g) {
  g.scale.setScalar(0.94)
  pad(g)
  const shed = local(g, -52, 0, -6)
  shed.scale.set(1, 1.055, 1)
  const housing = local(shed, -4, 0, 0)
  housing.scale.set(0.95, 0.96, 1)
  engineRoom(housing)
  loadingBay(shed)
  const spire = local(g, 108, 0, -94)
  spire.scale.set(0.945, 1.005, 0.945)
  tower(spire)
  const crane = local(g, 92, 0, 105)
  crane.scale.set(0.98, 0.93, 0.93)
  salvageArm(crane)

  const rounded = new RoundedBoxGeometry(1, 1, 1, 1, 0.1)
  rounded.userData.rolledEdge = true
  g.traverse(o => {
    if (o.geometry === cube && Math.min(...o.scale.toArray()) > 1.3) o.geometry = rounded
  })

  // Keep the apron in front of the door open to the two yard workers.
  for (const section of [shed, spire, crane]) {
    section.traverse(o => {
      if (o.isMesh) o.userData.footprint = section.uuid
    })
  }
  g.userData.crewStations = [vec(-143, 6, 94), vec(-112, 6, 94)]
  const localPoint = vec()
  g.userData.deckHeight = position => {
    g.worldToLocal(localPoint.copy(position))
    const x = Math.abs(localPoint.x),
      z = Math.abs(localPoint.z)
    const inset = Math.min(168 - x, 154 - z, (290 - x - z) * Math.SQRT1_2)
    return 6 * g.scale.y * T.MathUtils.smoothstep(inset, -4, 4)
  }
}
