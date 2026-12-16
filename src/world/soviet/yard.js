import { foundationScale } from '../buildings/footprints.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { cupola } from './cupola.js'
import * as T from 'three'
import { PI, box, part, sides, tube, vec } from '../../engine/kit.js'
import { local, shared } from '../buildings/utilities/shared.js'
import { plate, drum, radial } from '../buildings/machinery.js'
import { ring } from '../buildings/architecture/shared.js'
import { bevel, coal, iron, zinc } from './parts.js'
import { stud, fasteners, rod, steel, silver } from './castings.js'
import { elbow as conduit } from './energy/shared.js'
import { hammerAndSickle } from './emblem.js'
import { salvageArm } from './yard-arm.js'

const brick = 0xb36343,
  red = 0xe01d14,
  gold = 0xefaf32,
  yellow = 0xfacf26,
  dark = 0x302b2a

// Extrude a side profile across the width of the corresponding casting.
function casting(g, c, x, w, profile) {
  const shape = new T.Shape(profile.map(([z, y]) => new T.Vector2(z, y)))
  const geo = new T.ExtrudeGeometry(shape, { depth: w - 0.8, bevelSize: 0.4, bevelThickness: 0.4, bevelSegments: 2 })
  geo.translate(0, 0, 0.4 - w / 2)
  part(g, geo, c, x, 0, 0).rotation.y = -PI / 2
}

function pad(g) {
  bevel(g, 0x897863, 0, 1, 0, 256, 5, 256, 256, 256, 28)
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      const x = (i - 3.5) * 32,
        z = (j - 3.5) * 32
      const c = [0xc9bdac, 0xccc1b2, 0xd7cbb9, 0xc3b7a3][(i * j + 3 * i + j) % 4]
      if (Math.abs(x) === 112 && Math.abs(z) === 112) {
        const slab = local(g, x, 5, z)
        slab.rotation.y = Math.atan2(x, z) - PI / 4
        const shape = new T.Shape(
          [
            [-15.85, -15.85],
            [15.85, -15.85],
            [15.85, -12],
            [-12, 15.85],
            [-15.85, 15.85],
          ].map(([u, v]) => new T.Vector2(u, -v)),
        )
        part(slab, new T.ExtrudeGeometry(shape, { depth: 1.6, bevelEnabled: false }), c, 0, 0, 0).rotation.x = -PI / 2
      } else plate(g, c, x, 5.25, z, 31.72, 2.7, 31.72)
    }
  const loading = local(g, -42, 6.69, 84)
  for (const s of sides)
    for (let i = 0; i < 10; i++) {
      box(loading, i % 2 ? yellow : coal, (i - 4.5) * 6.4, 0, s * 30, 6.4, 0.15, 4)
      box(loading, i % 2 ? coal : yellow, s * 30, 0, (i - 4.5) * 5.6, 4, 0.15, 5.6)
    }
}

function vent(g) {
  casting(g, iron, 0, 27, [
    [-17, 58],
    [17, 58],
    [17, 78],
    [-17, 104],
  ])
  const hood = local(g, 0, 93, 0)
  hood.rotation.x = 0.64
  plate(hood, dark, 0, 0, 0, 26, 6, 42)
  for (const s of sides) {
    plate(hood, red, s * 12.6, 2, 0, 3.8, 10, 44)
    plate(hood, red, 0, 2, s * 20, 24, 10, 3.5)
    for (let j = -2; j <= 2; j++) stud(hood, s * 12.6, 7, j * 9, 0.52)
  }
  for (let j = -3; j <= 3; j++) plate(hood, red, 0, 4, j * 5, 22, 1.35, 5.7).rotation.x = -0.44
}
function roof(g) {
  bevel(g, iron, 0, 6.6, -53, 113, 8, 113, 112, 112, 4)
  box(g, brick, 0, 44, -56, 108, 66, 103)
  for (let k = -2; k <= 2; k++) {
    for (let j = -1; j <= 1; j++) {
      plate(g, steel, k * 22, 77, -54 + j * 34, 21.8, 4, 33.85)
      for (const h of sides) stud(g, k * 22 + 8 * h, 79, -54 + j * 34 + 14, 0.58, iron)
    }
    for (const z of [-96, -15]) for (const s of sides) stud(g, k * 22 + s * 8, 79, z, 0.82)
  }
  plate(g, iron, 0, 80, -54, 47, 3, 68)
  plate(g, coal, 0, 82, -54, 41, 2, 57)
  for (let i = -2; i <= 2; i++) plate(g, red, i * 6, 84, -54, 3.6, 5.6, 53)
  for (const s of sides) {
    vent(local(g, s * 37, -5, -81))
    for (const z of [-51, -35, -85, -95]) {
      const x = s * 54
      const y = z < -80 ? 71 : 65
      conduit(
        g,
        [
          [x, y, z],
          [s * 58, y, z],
          [s * 61, y - 4, z],
          [s * 62, y - 12, z],
          [s * 62, 23, z],
          [x, 18, z],
        ],
        z < -80 ? 3.5 : 5.3,
        steel,
      )
      for (const h of [32, 52]) {
        tube(g, iron, s * 62, h, z, z < -80 ? 4 : 5.9, 2, 1, 24)
        ring(g, silver, s * 62, h + 0.8, z, z < -80 ? 4 : 5.9, 0.27)
      }
    }
    const panel = local(g, s * 55, 0, -34)
    panel.rotation.y = (s * PI) / 2
    plate(panel, iron, 0, 45, 0, 43, 59, 3)
    for (const k of sides) {
      plate(panel, steel, 20 * k, 36, 2, 6, 40, 5)
      for (const h of [21, 33, 48, 53]) stud(panel, 20 * k, h, 5, 0.88)
    }
    for (const h of [30, 45, 60]) plate(panel, coal, 0, h, 1, 39, 2, 4)
    const tank = local(g, s * 71, 27, -54)
    tank.rotation.x = PI / 2
    for (const [a, b, r, c] of [
      [-21, 21, 10, yellow],
      [-24, -20, 8, gold],
      [21, 25, 8, gold],
      [25, 44, 5, steel],
      [38, 43, 6.1, silver],
      [44, 46, 5.3, coal],
    ])
      drum(tank, c, r, a, b)
    for (const y of [-19, -14, 14, 20]) drum(tank, y === -19 ? gold : steel, 10.5, y - 1, y + 1)
    for (const z of [-70, -40]) {
      plate(g, iron, s * 71, 10, z, 24, 7, 9)
      for (const k of sides) stud(g, s * 71 + k * 9, 13.8, z, 1.1)
      plate(g, zinc, s * 71, 15, z, 12, 6, 4)
    }
    plate(g, iron, s * 71, 10, -5, 11, 7, 25)
    for (const z of [-12, 3, 14]) {
      const foot = local(g, s * 71, 0, z)
      drum(foot, iron, 4, 7, 10)
      drum(foot, steel, 3.8, 10, 12)
      drum(foot, iron, 3.2, 12, 16)
      stud(foot, 0, 16, 0, 2.9, steel)
    }
    for (const z of [-70, -40]) {
      plate(g, iron, s * 78, 14, z, 3.7, 13, 4)
      stud(g, s * 80, 14, z, 0.94)
    }
    for (const k of [0, 6])
      conduit(
        g,
        [
          [s * 71, 27, -10],
          [s * 71, 27, -7 + k],
          [s * 71, 22, -4 + k],
          [s * 71, 11, -4 + k],
        ],
        2.6,
        k ? iron : zinc,
      )
    const bottle = local(g, s * 65, 0, -84)
    drum(bottle, iron, 8.7, 7, 13)
    drum(bottle, red, 8.2, 13, 39)
    drum(bottle, red, 5.6, 39, 44)
    for (const h of [15, 38]) ring(bottle, 0x991914, 0, h, 0, 8.1, 0.45)
    ring(bottle, red, 0, 44, 0, 5.2, 0.55)
    for (const h of [15, 28]) stud(bottle, s * 8, h, 0, 1.35, steel)
    for (const h of [-18, 18]) ring(tank, steel, 0, h, 0, 10.05, 0.38)
    drum(bottle, coal, 3, 44, 44.5)
    for (const t of sides) {
      plate(bottle, iron, 0, 17, t * 8, 8, 19, 3)
      plate(bottle, steel, s * 4.3, 17, t * 8, 1.4, 18, 3.2)
      for (const h of [11, 23]) stud(bottle, s * 5, h, t * 8, 0.73, iron)
    }
  }
}

// Staggered courses wrap around the sloping corners of the entrance.
function buttress(g) {
  const reach = y => 45 - (y - 8) * 0.43
  const colors = [0xb4694b, 0xc17a58, 0xb96848, 0xb76041, 0xc46f50]
  casting(g, 0x684940, 0, 17.4, [
    [-8.5, 8],
    [44.2, 8],
    [4.6, 99.1],
    [-8.5, 99.1],
  ])
  for (let row = 0; row < 22; row++) {
    const step = 92 / 22,
      y = 8 + (row + 0.5) * step
    const front = reach(y)
    function block(x, z, width, depth, sloped) {
      const shape = shared('brick/' + [width, depth, sloped], () => {
        const geo = new RoundedBoxGeometry(width - 0.13, step - 0.12, depth - 0.13, 1, 0.32)
        if (sloped) {
          const { position, normal } = geo.attributes
          for (let i = 0; i < position.count; i++) {
            if (position.getZ(i) < 0) continue
            position.setZ(i, position.getZ(i) - 0.43 * position.getY(i))
            const n = vec().fromBufferAttribute(normal, i)
            n.y += 0.43 * n.z
            n.normalize()
            normal.setXYZ(i, n.x, n.y, n.z)
          }
        }
        return geo
      })
      const shade = Math.abs(Math.round(row * 3 + x * 1.7 + z * 2)) % colors.length
      part(g, shape, colors[shade], x, y, z)
    }
    const depth = row % 2 ? 7 : 4
    const cuts = row % 2 ? [-9, 0, 9] : [-9, -5, 4, 9]
    for (let i = 1; i < cuts.length; i++) {
      const left = cuts[i - 1],
        right = cuts[i]
      block((left + right) / 2, front - depth / 2, right - left, depth, true)
    }
    const span = front - depth + 9,
      count = Math.max(1, Math.round(span / 8))
    for (let i = 0; i < count; i++) block(0, -9 + ((i + 0.5) * span) / count, 18, span / count, false)
  }
}
function facade(g) {
  for (const s of sides) {
    buttress(local(g, s * 48, 0, 0))
    plate(g, 0x785442, s * 48, 8, 17, 19, 4, 55)
  }
  box(g, brick, 0, 51, -6, 80, 89, 20)
  box(g, brick, 0, 83, 4, 80, 7, 12)
  for (const x of [-24, 24]) {
    box(g, dark, x, 92, 4, 23, 11, 3)
    for (const k of sides) {
      plate(g, coal, x + k * 5.7, 92, 5.6, 11.1, 10, 0.65)
      stud(g, x + k * 9, 96, 6, 0.48, steel)
    }
    plate(g, iron, x, 99, 4, 26, 3, 6)
  }
  box(g, brick, 0, 92, 3, 30, 16, 6)
  for (let j = -4; j <= 4; j++) plate(g, 0xb96848, j * 8.46, 86, 9.3, 8.29, 3.88, 4.72)
  for (let j = -1; j <= 1; j++) plate(g, 0xc17a58, j * 9.1, 98, 3.4, 8.98, 4.1, 6.45)
  const door = local(g, 0, 7, 37)
  door.rotation.x = -0.33
  box(door, coal, 0, 28, -7, 79, 56, 14)
  for (let i = -1; i <= 1; i++)
    for (let j = 0; j < 2; j++) {
      const x = i * 25,
        y = 14 + j * 27
      plate(door, dark, x, y, 0.3, 24.5, 26.6, 1.8)
      for (const s of sides) for (const t of sides) stud(door, x + s * 10.8, y + t * 11.4, 1.36, 0.5)
    }
  for (const s of sides) {
    plate(door, iron, s * 38, 28, 1, 1.5, 56, 2)
    plate(door, iron, 0, 28 + s * 26, 1, 76, 1.5, 2)
  }
  hammerAndSickle(door, 2, 29, 1.65, 17.7, 0xf41c13, 12)
  casting(g, iron, 0, 79, [
    [0, 58],
    [23, 58],
    [28, 69],
    [0, 69],
  ])
  for (let i = -2; i <= 2; i++) {
    plate(g, steel, i * 15.8, 69, 16, 15.65, 5, 25)
    for (const z of [6, 25]) for (const k of sides) stud(g, i * 15.8 + k * 5, 71.5, z, 0.66)
  }
  for (let j = -2; j <= 2; j++) {
    plate(g, 0x77736f, 15.8 * j, 69, 28.22, 15.61, 4.9, 0.94)
    for (const k of sides) stud(g, 15.8 * j + 5.9 * k, 69, 28.74, 0.53, iron)
  }
  for (const x of [-20, 20]) {
    plate(g, coal, x, 71.8, 18, 14, 0.9, 12)
    for (let j = -1.5; j <= 1.5; j++) {
      box(g, red, x + j * 4.5, 72.7, 18, 1, 1.2, 13)
      box(g, red, x, 72.7, 18 + j * 4, 14, 1.2, 1)
    }
  }
}

function tower(g) {
  bevel(g, iron, 0, 6.6, 0, 82, 9, 83, 80, 80, 7)
  bevel(g, gold, 0, 15, 0, 82, 4, 83, 82, 83, 7)
  conduit(
    g,
    [
      [-37, 21, 30],
      [-36, 21, 36],
      [-26, 21, 38],
      [26, 21, 38],
      [36, 21, 36],
      [37, 21, 30],
    ],
    3.5,
    gold,
  )
  for (const s of sides) {
    for (const x of [18, 31]) tube(g, steel, x * s, 21, 38, 3.9, 1, 1, 18).rotation.z = PI / 2
  }
  drum(g, iron, 29, 17, 55)
  for (const y of [26, 54, 70, 88]) {
    drum(g, y === 54 ? gold : steel, y === 88 ? 15 : 20, y - 2, y + 2)
    fasteners(g, y + 2, y === 88 ? 13 : 18, 16, 0.68)
  }
  drum(g, coal, 16, 54, 68)
  drum(g, gold, 21, 65, 68)
  drum(g, steel, 16, 68, 70)
  drum(g, gold, 18.4, 73, 76)
  radial(g, 12, 0, p => plate(p, iron, 0, 60, 16, 4, 9, 3))
  drum(g, gold, 17, 72, 75)
  drum(g, dark, 13, 75, 87)
  radial(g, 12, 0, p => plate(p, steel, 0, 81, 13, 3.7, 11, 2.5))
  radial(g, 4, 0, p => {
    for (const y of [28, 42]) {
      plate(p, iron, 0, y, 30, 27, 11, 23)
      plate(p, zinc, 0, y + 5, 30, 28, 2, 24)
      for (const s of sides) stud(p, s * 9, y, 42, 1.2)
    }
    casting(p, iron, 0, 17, [
      [19, 48],
      [37, 48],
      [37, 62],
      [26, 73],
      [19, 73],
    ])
    for (const s of sides) {
      for (const y of [53, 60]) stud(p, s * 6, y, 37.4, 0.88)
      for (const y of [65, 70]) stud(p, s * 6, y, 100 - y, 1)
    }
  })
  for (const z of [-12, 11]) {
    rod(g, gold, vec(-79, 57, z), vec(-29, 57, z), 5)
    for (const x of [-66, -54, -35]) rod(g, steel, vec(x - 1, 57, z), vec(x, 57, z), 5.4)
  }
  cupola(g)
}
export function constructionYard(g) {
  g.scale.setScalar(foundationScale('NACNST', 256, 256))
  pad(g)
  const shed = local(g, -47, 0, 1)
  roof(shed)
  facade(shed)
  const spire = local(g, 85, 0, -76)
  tower(spire)
  const crane = local(g, 64, 0, 85)
  salvageArm(crane)
  for (const section of [shed, spire, crane])
    section.traverse(o => {
      if (o.isMesh) o.userData.footprint = section.uuid
    })
  g.userData.crewStations = [vec(-112, 6.6, 77), vec(-89, 6.6, 83)]
  const point = vec()
  g.userData.deckHeight = position => {
    g.worldToLocal(point.copy(position))
    const x = Math.abs(point.x),
      z = Math.abs(point.z)
    const inset = Math.min(128 - x, 128 - z, (228 - x - z) * Math.SQRT1_2)
    return 6.6 * g.scale.y * T.MathUtils.smoothstep(inset, -4, 4)
  }
}
