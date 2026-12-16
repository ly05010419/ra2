import { soviet } from '../../../faction.js'
// Apron end slabs, footpath turf, the kerbs, cement rubble and drying thatch.
import * as T from 'three'
// The long apron ends in a row of wider cut slabs. Their outside ends
// are exposed to the sea, with a narrow strip of soil before the wall.
import { PI, R, base, box, cube, mat, part, vec } from '../../../engine/kit.js'
import { aprons, foliageMesh } from '../../layout.js'
import { jitter, natural, sample, shoulder, site, stream, tri } from './shared.js'
import { clump, meadow } from './meadow.js'
const apron = base.children.find(
  g => g.isGroup && g.children.length === 148 && g.position.distanceTo(site(1323, 232, 0)) < 0.01,
)
if (apron) {
  for (const slab of apron.children) {
    if (slab.position.x < 140 || slab.position.y < 0) continue
    const add = (3.1 + 0.68 * jitter()) / R
    slab.position.x += add / 2
    slab.scale.x += add
  }
}

// A lower, wind-laid sward along the footpaths. Each blade has an
// upright heel and turns outwards along its upper third.
stream.seed(16059)
function fan() {
  const blades = []
  for (let i = 0; i < 13; i++) {
    const k = i * 2.39996 + 0.5 * jitter(),
      r = Math.sqrt(sample())
    const root = natural(k, 0.56 * r)
    const h = (0.76 + 0.4 * sample()) * (1.12 - 0.49 * r)
    const side = natural(k + PI / 2, 0.095 + sample() * 0.056)
    const heel = natural(k, 0.63 * r, h * 0.71).add(vec(0.03, 0, -0.11))
    const tip = natural(k, 0.85 * r, h * (1.04 - 0.33 * r)).add(vec(0.09, 0.03, -0.33))
    const left = heel.clone().addScaledVector(side, -0.4),
      right = heel.clone().addScaledVector(side, 0.4)
    tri(blades, root, left, right)
    tri(blades, left, tip, right)
  }
  return foliageMesh(blades)
}
const turf = fan()
const volunteer = new Set([0x666935, 0x7e8047, 0x545e2e, 0x666932, 0x444e27])
for (const m of base.children) {
  if (!m.isMesh || m.position.y !== -2 || !volunteer.has(m.material.color.getHex())) continue
  const u = 1088 + m.position.x * R,
    v = 64 + m.position.z * R
  if (u > 1091 && u < 1201 && v > 15 && v < 597) m.scale.y *= 0.92
  if (u > 663 && u < 814 && v > 598 && v < shoulder) {
    m.position.z += (shoulder - v + 5 * jitter()) / R
    m.scale.y *= 0.67
  }
}

// The old stone kerb on the west side of the road has a deeper return.
// The paving beds on the opposite side sit lower and are broken at
// several of the joints, letting grass reach up from the shoulder.
stream.seed(10403)
const curbTones = new Set([0xada491, 0x958773])
for (const b of base.children) {
  if (!b.isMesh || b.userData.pose !== 95 || b.geometry !== cube || !curbTones.has(b.material.color.getHex())) continue
  const u = 1088 + b.position.x * R,
    v = 64 + b.position.z * R
  const pale = b.material.color.getHex() === 0x958773
  if (u < 700) {
    b.material = mat(pale ? 0xeaddcc : 0xe0d5c6)
    const gain = v > 60 ? 2.05 : 0.75
    b.position.x += (v > 60 ? 3.52 : 1.28) / R
    b.position.y += gain * 0.5
    b.scale.x += (v > 60 ? 3.31 : 1.28) / R
    b.scale.y += gain
  } else {
    b.material = mat(pale ? 0xd4c4ae : 0xc9baa4)
    b.position.x += 4.65 / R
    b.scale.x += 1.46 / R
    b.scale.y *= 0.6
    b.position.y -= 0.22
  }
}
for (const v of [372.8, 382.9, 413.1, 433.2, 453.3, 553.7]) {
  if (soviet && v < 462) continue
  const p = site(823.65 + 0.55 * jitter(), v, 0.69)
  const slab = box(
    meadow,
    sample() < 0.42 ? 0xc9baa4 : 0xd4c4ae,
    p.x,
    p.y,
    p.z,
    9.5 / R,
    1.55 + 0.33 * sample(),
    9.2 / R,
  )
  slab.rotation.set(0.04 * jitter(), 0.046 * jitter(), 0.03 * jitter())
  slab.userData.pose = 95
}
stream.seed(19803)
const stray = [0x444e27, 0x6d6f49, 0x7e8047, 0x666935, 0x565c34]
for (const [u, v, n] of [
  [818, 343, 25],
  [819, 357, 8],
  [819, 418, 16],
  [818, 446, 20],
  [816, 579, 24],
  [812, 596, 18],
  [827, 602, 12],
  [659, 489, 24],
  [660, 409, 8],
  [658, 382, 6],
  [658, 223, 10],
  [658, 118, 9],
]) {
  if (soviet && u > 800 && v < 462) continue
  for (let i = 0; i < n; i++) {
    const k = i * 2.4,
      t = Math.sqrt(sample())
    const color = stray[i % 5],
      s = 2.9 + 3.7 * sample()
    clump(u + 4 * t * Math.sin(k), v + 10 * t * Math.cos(k), s, s * (1.27 + 0.85 * sample()), color, turf)
  }
}

// Angular pieces of old cement collect around chipped corners and the
// recessed joints. The heavier pieces stay closest to the broken lip.
stream.seed(55523)
export const fragment = new T.IcosahedronGeometry(1)
export function rubble(u, v, n, spread) {
  for (let i = 0; i < n; i++) {
    const k = i * 2.4,
      t = Math.sqrt((i + 0.5) / n)
    const x = u + spread * t * Math.cos(k),
      z = v + 0.64 * spread * t * Math.sin(k)
    const hard = (x > 663 && x < 814 && z < shoulder) || aprons.some(([a, b, c, d]) => x > a && x < b && z > c && z < d)
    const p = site(x, z, hard ? 0.51 : -1.98)
    const r = (0.62 + 1.01 * sample()) * (1.08 - 0.48 * t)
    const color = i % 4 ? 0x352d23 : 0x756451
    const pebble = part(meadow, fragment, color, p.x, p.y, p.z, r, 0.56 * r, 0.61 * r)
    pebble.rotation.set(0.44 * jitter(), k, 0.43 * jitter())
    pebble.userData.pose = 95
  }
}
for (const [u, v, n] of [
  [1434, 319, 6],
  [1432, 265, 6],
  [1436, 209, 6],
  [1386, 151, 5],
  [1341, 166, 8],
  [1345, 103, 10],
  [1418, 92, 7],
  [1297, 381, 9],
  [1357, 472, 6],
  [1206, 430, 8],
  [1207, 136, 8],
  [819, 578, 25],
  [819, 445, 14],
  [819, 343, 17],
  [921, 598, 9],
  [962, 598, 8],
  [1178, 608, 11],
  [673, 236, 9],
  [668, 157, 8],
]) {
  rubble(u, v, n, 5.6 + n * 0.51)
}
stream.seed(54125)
for (const [u, v, w, h] of [
  [1058, 302, 19, 17],
  [1087, 571, 10, 9],
  [1195, 151, 11, 13],
  [1201, 433, 8, 7],
  [922, 597, 7, 9],
  [970, 600, 7, 9],
  [831, 598, 9, 10],
  [1200, 599, 11, 12],
]) {
  if (soviet && v < 597) continue
  for (let i = 0; i < 8; i++) {
    const k = i * 2.4,
      t = Math.sqrt(i / 9)
    const color = i % 2 ? 0x2d391f : 0x444e27
    clump(
      u + w * 0.43 * t * Math.cos(k),
      v + w * 0.57 * t * Math.sin(k),
      w * (0.65 - 0.22 * t),
      h * (1.02 - 0.39 * t),
      color,
      turf,
    )
  }
}

// Fine layers of drying thatch sit low under the upright grass, with
// a scatter of long blades still visible where the roots bunch up.
stream.seed(8934)
function litter() {
  const blades = []
  for (let i = 0; i < 12; i++) {
    const k = i * 2.39996 + 0.27 * jitter(),
      r = 0.57 + 0.53 * sample()
    const root = natural(k, 0.21 * r, -0.23)
    const tip = natural(k, 0.87 * r, 0.51 + 0.38 * sample())
    const heel = natural(k, 0.54 * r, 0.89 + 0.34 * sample())
    const side = natural(k + PI / 2, 0.062 + 0.045 * sample())
    const l = heel.clone().add(side),
      m = heel.clone().sub(side)
    tri(blades, root, m, l)
    tri(blades, m, tip, l)
  }
  return foliageMesh(blades)
}
const straw = litter()
const strawColor = [0x5a5732, 0xd4ba7e, 0x5a5732, 0x666935]
stream.seed(24429)
for (let i = 0; !soviet && i < 648; i++) {
  const u = 1091 + sample() * 109,
    v = 18 + 573 * sample()
  if (u > 1196 || (v < 112 && u > 1180)) continue
  const t = (u - 1091) / 109
  const r = 5.7 + sample() * 8.4
  const h = 1.75 + 0.39 * Math.sin(PI * t) + 0.56 * sample()
  clump(u, v, r, h, strawColor[i % 4], straw)
}
