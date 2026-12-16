import * as T from 'three'
import { PI, box, part, sides, tube, vec } from '../../engine/kit.js'
import { foundationScale } from '../buildings/footprints.js'
import { bevel } from './parts.js'
import { local, lathe, plate, drum, radial, ring, rod, stud, fasteners, elbow, flange } from './energy/shared.js'
import { roofSteel, roofShade, bright as silver, steel, dark as shadow, iron } from './factory-machinery.js'

const bronze = 0xca9744,
  rust = 0x794635,
  black = 0x201e1c

function tank(g) {
  lathe(
    g,
    roofSteel,
    [
      [0, 0],
      [116, 0],
      [118, 5],
      [118, 297],
      [116, 306],
      [110, 318],
      [97, 332],
      [78, 345],
      [58, 352],
      [37, 356],
      [0, 356],
    ],
    72,
  )
  for (const y of [10, 103, 198, 294]) {
    drum(g, steel, 121, y - 4, y + 4)
    for (const dy of [-4, 4]) ring(g, iron, 0, y + dy, 0, 120, 1.3)
    radial(g, 28, 0, p => stud(p, 0, y, 121, 2.4, silver))
  }
  radial(g, 14, 0.2, p => {
    box(p, iron, 0, 151, 118, 2, 286, 1.8)
    for (let i = 0; i < 6; i++) stud(p, 0, 25 + i * 48, 119, 1.35)
    elbow(
      p,
      [
        [0, 297, 118],
        [0, 318, 110],
        [0, 332, 97],
        [0, 345, 78],
        [0, 353, 56],
      ],
      1.25,
      iron,
    )
    for (const [y, z] of [
      [307, 117],
      [327, 103],
      [344, 82],
    ])
      for (const x of [-4, 4]) stud(p, x, y, z, 1.6)
  })
  for (const [y, r, h] of [
    [355, 55, 9],
    [364, 45, 11],
    [375, 31, 16],
    [391, 24, 21],
    [412, 15, 12],
  ]) {
    drum(g, iron, r, y - 4, y + 2)
    drum(g, steel, r, y + 2, y + 5)
    drum(g, iron, r * 0.65, y + 5, y + h + 1)
    if (r > 22) fasteners(g, y + 5, r * 0.86, 12, 2)
  }
  drum(g, silver, 16, 422, 426)
  const ladder = local(g, 0, 0, 0)
  ladder.rotation.y = -0.12
  for (const x of [-14, 14]) {
    box(ladder, steel, x, 156, 129, 4, 311, 7)
    for (const y of [32, 109, 203, 296]) box(ladder, iron, x, y, 122, 5, 6, 14)
  }
  for (let i = 1; i <= 16; i++) rod(ladder, steel, vec(-14, i * 19, 129), vec(14, i * 19, 129), 1.8)
  const gauge = local(g, 100, 255, 64)
  gauge.quaternion.setFromUnitVectors(vec(0, 1, 0), vec(100, 0, 64).normalize())
  drum(g, iron, 14, -4, 4)
  drum(g, bronze, 11, 4, 9)
  drum(g, shadow, 6, 9, 10)
}

function shed(g) {
  bevel(g, steel, 0, 0, 0, 164, 108, 151, 164, 151, 3)
  for (let j = 0; j < 5; j++) {
    plate(g, j % 2 ? steel : roofShade, 82, 54, j * 29 - 58, 3, 106, 28)
    for (const y of [10, 98]) stud(g, 84, y, j * 29 - 46, 1.5)
  }
  for (const x of [-38, 38]) {
    plate(g, black, x, 52, 76, 68, 101, 6)
    for (let i = 0; i < 9; i++) plate(g, steel, x, i * 10 + 12, 81, 61, 4, 11).rotation.x = 0.42
    for (const dx of [-33, 33]) {
      plate(g, iron, x + dx, 53, 79, 5, 102, 9)
      for (const y of [10, 54, 94]) stud(g, x + dx, y, 84, 1.5)
    }
  }
  bevel(g, roofShade, 0, 107, 0, 176, 44, 163, 111, 100, 3)
  for (let i = -2; i <= 2; i++) {
    const x = i * 22
    box(g, steel, x, 152, 0, 1.7, 2, 101)
    for (const s of sides) {
      rod(g, steel, vec(x, 152, s * 50), vec(x * 1.54, 108, s * 81), 1.3)
      stud(g, x, 152, s * 47, 1.8)
      stud(g, x * 1.48, 112, s * 79, 1.8)
      rod(g, steel, vec(s * 55, 152, x), vec(s * 88, 108, x * 1.55), 1.3)
    }
  }
}

// Cut the silhouette and the mark from the same gently bowed sheet of cloth.
function standard(g) {
  tube(g, iron, 0, 170, 0, 6, 339)
  for (const y of [6, 211, 255, 294, 327]) tube(g, steel, 0, y, 0, 8, 4)
  stud(g, 0, 337, 0, 9, silver)
  const shape = new T.Shape()
  shape.moveTo(6, 325)
  for (let i = 1; i <= 8; i++) shape.lineTo(6 + i * 15, 325 + Math.sin(i * 0.48) * 7)
  for (const [x, y] of [
    [143, 322],
    [137, 312],
    [151, 313],
    [148, 279],
    [141, 280],
    [148, 268],
    [143, 232],
    [135, 233],
    [145, 211],
    [88, 211],
    [47, 217],
    [38, 209],
    [33, 217],
    [6, 211],
  ])
    shape.lineTo(x, y)
  shape.closePath()
  const tear = new T.Path()
  tear.moveTo(117, 310)
  tear.lineTo(122, 306)
  tear.lineTo(126, 312)
  tear.closePath()
  shape.holes.push(tear)
  const geo = new T.ShapeGeometry(shape)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, 6 * Math.sin(p.getX(i) * 0.035))
  geo.computeVertexNormals()
  part(g, geo, 0xffd10c, 0, 0, 0)
  for (const s of sides) {
    const sign = local(g, 77, 264, s * 6.9)
    sign.rotation.y = s > 0 ? 0 : PI
    box(sign, black, 4, -31, 0, 65, 6, 2)
    for (const k of sides) box(sign, black, k * 11, -11, 0, 4, 46, 2).rotation.z = k * 0.45
    box(sign, black, -1, 13, 0, 68, 8, 2).rotation.z = -0.25
    box(sign, black, -33, 17, 0, 10, 23, 2).rotation.z = -0.25
    box(sign, black, 28, -15, 0, 4, 44, 2)
    box(sign, black, 24, -22, 0, 16, 16, 2)
    for (const k of sides) box(sign, black, 0, -18, 0, 27, 3, 2).rotation.z = k * 0.53
  }
}

function jack(g) {
  for (const s of sides) {
    const x = s * 46
    plate(g, iron, x, 7, 0, 21, 14, 138)
    for (const t of sides) {
      const strut = local(g, x, 89, t * 28)
      strut.rotation.x = -t * 0.34
      plate(strut, rust, 0, 0, 0, 15, 171, 15)
      for (const y of [-73, 73]) stud(strut, s * 8, y, 0, 2.7)
    }
    plate(g, rust, x, 56, 0, 14, 11, 81)
    rod(g, steel, vec(x, 0, 58), vec(x, 21, 58), 6)
    const wheel = local(g, s * 33, 78, -119)
    wheel.rotation.z = PI / 2
    const rim = ring(wheel, iron, 0, 0, 0, 52, 6)
    rim.scale.z = 1.6
    ring(wheel, steel, 0, -s * 6, 0, 54, 2.4)
    radial(wheel, 8, 0, p => plate(p, iron, 0, 0, 27, 7, 9, 46))
    drum(wheel, steel, 15, -14, 14)
    plate(g, rust, s * 34, 114, -119, 11, 91, 14).rotation.x = -0.39
    rod(g, bronze, vec(s * 46, 64, -102), vec(s * 46, 121, -143), 5)
  }
  plate(g, iron, 0, 15, -117, 85, 29, 98)
  plate(g, iron, 0, 47, -121, 52, 56, 49)
  for (const [z, y] of [
    [0, 172],
    [-119, 78],
    [-137, 152],
  ]) {
    rod(g, iron, vec(-51, y, z), vec(51, y, z), 11)
    for (const s of sides) stud(g, s * 52, y, z, 6, steel)
  }
  const rocker = local(g, 0, 182, 0)
  rocker.rotation.x = -0.145
  plate(rocker, 0xab792f, 0, 0, 0, 22, 32, 289)
  for (const y of [-17, 17]) plate(rocker, bronze, 0, y, 0, 33, 5, 298)
  for (const s of sides) {
    plate(rocker, bronze, 0, 0, s * 137, 35, 38, 26)
    for (const dy of [-12, 12]) for (const dz of [-8, 8]) stud(rocker, 18, dy, s * 137 + dz, 2.2, silver)
  }
  for (const s of sides) {
    for (const y of [168, 190])
      for (const z of [-129, -109, -9, 9, 133]) {
        stud(g, s * 13, y + z * 0.145, z, 2.4, steel)
      }
    plate(g, iron, s * 39, 168, 0, 27, 24, 34)
    stud(g, 52 * s, 170, 0, 7, silver)
    rod(g, steel, vec(s * 39, 77, -119), vec(s * 39, 114, -148), 7)
    plate(g, rust, s * 35, 130, -143, 10, 55, 14).rotation.x = 0.19
    plate(g, iron, s * 32, 7, -115, 24, 14, 106)
    for (const z of [-157, -75, 59, -59]) stud(g, s * 36, 14, z, 3.7)
  }
  plate(g, bronze, 0, 190, 146, 34, 56, 19).rotation.x = -0.13
  tube(g, steel, 0, 137, 156, 5, 153)
  for (const y of [93, 158, 213]) tube(g, iron, 0, y, 156, 10, 6)
  const pump = local(g, 0, 0, 156)
  plate(pump, iron, 11, 10, 0, 96, 19, 77)
  tube(pump, iron, 0, 49, 0, 30, 63)
  flange(pump, 0, 69, 0, 24)
  flange(pump, 0, 48, 27, 25, [0, 0, 1])
  elbow(
    pump,
    [
      [0, 48, 36],
      [0, 48, 58],
      [0, 41, 69],
      [0, 9, 70],
    ],
    13,
    roofShade,
  )
  flange(pump, 0, 4, 70, 21)
  elbow(
    pump,
    [
      [22, 45, 0],
      [63, 45, 0],
      [74, 39, 0],
      [74, 5, 0],
    ],
    7,
    steel,
  )
  for (const x of [32, 51]) tube(pump, iron, x, 45, 0, 9, 4).rotation.z = PI / 2
  for (const x of [-35, 41]) for (const z of [-28, 28]) stud(pump, x, 20, z, 4)
  tube(pump, iron, 0, 23, 70, 15, 4)
  tube(pump, iron, 74, 25, 0, 9, 4)
  plate(pump, steel, 74, 4, 0, 28, 8, 26)
}

export function derrick(g) {
  g.scale.setScalar(foundationScale('CAOILD', 460, 460))
  bevel(g, iron, 0, -2, 0, 460, 12, 460, 460, 460, 3).userData.solidFoundation = true
  bevel(g, 0xb7aa94, 0, 10, 0, 458, 5, 458, 458, 458, 2)
  for (const s of sides)
    for (let j = -2; j <= 2; j++) {
      plate(g, steel, j * 91, 5, 228.5 * s, 90, 8, 3)
      plate(g, steel, 228.5 * s, 5, j * 91, 3, 8, 90)
    }
  tank(local(g, -94, 13, -101))
  shed(local(g, -90, 13, 115))
  standard(local(g, -204, 13, 205))
  jack(local(g, 103, 13, -20))
}
