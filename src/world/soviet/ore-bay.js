import * as T from 'three'
import { PI, box, createRandom, part, sides, tube } from '../../engine/kit.js'
import { ring } from '../buildings/architecture/shared.js'
import { drum, plate, radial } from '../buildings/machinery.js'
import { lathe, local } from '../buildings/utilities/shared.js'
import { bevel } from './parts.js'

const steel = 0x938a77,
  cast = 0x47443c,
  rubber = 0x211f1a,
  red = 0xb72a16,
  gold = 0xeaa83d
function conveyor(g) {
  const belt = local(g, 96, 189, 24)
  belt.rotation.z = -0.49
  plate(belt, cast, 0, -8, 0, 208, 19, 66)
  box(belt, rubber, 0, 3, 0, 206, 6, 56)
  for (const x of [-103, 103]) tube(belt, cast, x, -3, 0, 13, 76).rotation.x = PI / 2
  for (const s of sides) {
    plate(belt, gold, 0, 6, s * 27, 210, 4, 6)
    for (let i = 0; i < 21; i++) tube(belt, cast, -100 + i * 10, 8, s * 27, 1.8, 1.4, 1, 6)
    plate(g, cast, 121, 94, 34 * s + 18, 18, 119, 14)
    plate(g, steel, 118, 161, 34 * s + 18, 30, 25, 17)
    tube(g, cast, 119, 164, 45 * s + 18, 8, 7).rotation.x = PI / 2
    plate(g, cast, 147, 129, 34 * s + 18, 15, 85, 11).rotation.z = -0.66
    for (const x of [115, 127]) tube(g, steel, x, 58, 34 * s + 18, 6, 9, 1, 8)
  }
  for (let i = 0; i < 7; i++) {
    const x = i * 31 - 93
    plate(belt, gold, x, 8, 0, 4, 6, 57)
    for (const s of sides) tube(belt, steel, x, 12, 24 * s, 2.4, 1.6)
    for (let j = 1; j <= 6; j++) box(belt, cast, x + j * 4, 6, 0, 1.1, 1, 46)
  }
}
function hopper(g) {
  drum(g, rubber, 146, 39, 52)
  lathe(
    g,
    cast,
    [
      [0, 50],
      [144, 50],
      [150, 70],
      [149, 83],
      [136, 85],
      [130, 72],
      [0, 59],
    ],
    80,
  )
  for (const y of [51, 58, 77, 84]) ring(g, y === 58 ? rubber : steel, 0, y, 0, y <= 58 ? 146 : 148, 1.8)
  radial(g, 20, -0.26, (p, i) => {
    plate(p, cast, 0, 68, 149, 22, 32, 12)
    for (const y of [55, 61, 79]) box(p, steel, 0, y, 156, 20, 2, 2)
    if (i % 5 === 1) tube(p, 0xff2909, 0, 70, 157, 4, 4).rotation.x = PI / 2
  })
  // Several irregular crystalline cuts, distributed in rings over the heap.
  const rand = createRandom(2204)
  const cuts = Array.from({ length: 6 }, (_, k) => {
    const geo = new T.DodecahedronGeometry(1, 0)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i)
      const scale = 1 + 0.16 * Math.sin(13 * x + 5 * y + 4 * z + k)
      pos.setXYZ(i, x * scale, y * scale, z * scale)
    }
    geo.computeVertexNormals()
    const norm = geo.attributes.normal
    for (let i = 0; i < pos.count; i++) {
      const n = new T.Vector3().fromBufferAttribute(norm, i)
      n.lerp(new T.Vector3().fromBufferAttribute(pos, i).normalize(), 0.48).normalize()
      norm.setXYZ(i, n.x, n.y, n.z)
    }
    return geo
  })
  drum(g, 0x985613, 123, 62, 151, 0.15)
  const shades = [0xf1ad35, 0xf5b338, 0xd88317, 0xffc356, 0xd18c2a]
  for (let j = 0; j <= 8; j++) {
    const n = 1 + 6 * j
    for (let i = 0; i < n; i++) {
      const a = (2 * PI * (i + rand() * 0.63)) / n,
        r = j * 14.15 + rand() * 5
      const x = r * Math.cos(a),
        z = r * Math.sin(a)
      const h = 67 + 107 * (1 - r / 132) - 0.08 * x + rand() * 15
      const size = 10 + rand() * 8
      part(
        g,
        cuts[i % 6],
        shades[Math.floor(rand() * 5)],
        x,
        h,
        z,
        size,
        size * (0.7 + rand() * 0.56),
        size * 0.86,
      ).rotation.set(rand() * 6, rand() * 6, rand() * 6)
    }
  }
}
function ramp(g) {
  const deck = local(g, 499, 17, 65)
  deck.rotation.z = -0.116
  plate(deck, cast, 0, 0, 0, 217, 23, 369)
  for (const s of sides)
    for (let i = 0; i < 8; i++) {
      const z = -165 + 47 * i
      tube(deck, steel, 107 * s, 16, z, 2, 2, 1, 6)
      box(deck, steel, 106 * s, 16, z + 10, 1, 1, 16)
    }
  for (let row = -4; row <= 4; row++) {
    for (let i = 0; i < 5; i++) {
      const z = row * 40,
        x = i * 43 - 86
      plate(deck, 0x48433a, x, 13, z, 42, 6, 39)
      if (row % 2 === 0) for (let k = -2; k <= 2; k++) box(deck, rubber, x + k * 4, 16, z, 2.4, 1.4, 20)
    }
  }
  for (const z of [-181, -60, 60, 181]) plate(deck, steel, 0, 16, z, 216, 2, 2)
  for (const s of sides) {
    tube(g, cast, 398, 41, 61 + s * 119, 8, 147).rotation.x = PI / 2
    bevel(g, red, 407, 4, 61 + s * 187, 63, 59, 32, 35, 29, 4)
    plate(g, red, 440, 14, 61 + 187 * s, 60, 27, 28)
    tube(g, cast, 405, 38, 61 + 207 * s, 11, 39).rotation.x = PI / 2
    plate(g, cast, 405, 13, 61 + 219 * s, 33, 28, 25)
    plate(g, red, 407, 36, 61 + 202 * s, 33, 24, 7)
    plate(g, cast, 406, 19, 61 + s * 226, 37, 9, 21)
    plate(g, steel, 405, 34, 61 + 224 * s, 16, 24, 9).rotation.x = 0.32 * s
    plate(g, steel, 408, 11, 61 + s * 235, 36, 12, 5)
    for (const x of [393, 418]) tube(g, steel, x, 24, 61 + 225 * s, 3, 7, 1, 6)
    plate(g, red, 441, 25, 61 + s * 202, 49, 10, 6)
    for (const x of [431, 448, 460]) tube(g, steel, x, 25, 61 + 206 * s, 2.1, 4, 1, 6).rotation.x = PI / 2
    tube(g, steel, 405, 38, 61 + 213 * s, 13, 4).rotation.x = PI / 2
    for (const x of [-15, 15]) tube(g, steel, 407 + x, 31, 61 + 207 * s, 3, 6, 1, 6).rotation.x = PI / 2
    for (const z of [-8, 8]) tube(g, cast, 406, 25, 61 + 219 * s + z, 2.6, 4, 1, 6)
  }
}
export function oreBay(g) {
  ramp(g)
  hopper(local(g, 234, 0, 33))
  conveyor(g)
}
