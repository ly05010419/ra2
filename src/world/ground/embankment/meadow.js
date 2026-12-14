// Verge trimming, the meadow group, low grasses, woody scrub and flowering stems.
import * as T from 'three'
// Stones shade the short blades that come through at the edge joints.
// Keep the taller stems in the wider openings between the aprons.
import { PI, R, base, part, tube, vec } from '../../../engine/kit.js'
import { foliageMesh } from '../../layout.js'
import { grass, jitter, lowColors, natural, sample, shoulder, site, stream, tri } from './shared.js'
const verge = new Set([0x656532, 0x7d7a43, 0x515326, 0x544f23])
for (const m of base.children) {
  if (!m.isMesh || !verge.has(m.material.color.getHex()) || m.position.lengthSq() !== 0) continue
  const p = m.geometry.attributes.position
  for (let i = 0; i < p.count; i += 3) {
    const u = 1088 + p.getX(i) * R
    if (Math.abs(u - 1093) < 10 || Math.abs(u - 1199) < 10) {
      p.setY(i + 2, -1 + (1 + p.getY(i + 2)) * 0.69)
      continue
    }
    if (Math.abs(u - 1446) > 12) continue
    for (let j = 0; j < 3; j++) p.setX(i + j, p.getX(i + j) + 3.1 / R)
    const k = i % 17 === 0 ? 0.72 : 0.39
    p.setY(i + 2, -1 + (1 + p.getY(i + 2)) * k)
  }
  p.needsUpdate = true
  m.geometry.computeVertexNormals()
}
export const meadow = new T.Group()
base.add(meadow)
function tuft(count) {
  const blades = []
  for (let i = 0; i < count; i++) {
    const k = i * 2.39996 + 0.72 * jitter(),
      r = Math.sqrt(sample())
    const side = natural(k + PI / 2, 0.054 + sample() * 0.079)
    const h = (0.69 + 0.66 * sample()) * (1.17 - 0.53 * r)
    const start = natural(k, 0.56 * r),
      bend = natural(k, 0.68 * r, h * 0.71)
    const tip = natural(k, r, h).add(vec(0.45, -0.18 * r, 0))
    const a = start.clone().add(side),
      b = bend.clone().addScaledVector(side, 0.71)
    tri(blades, start, b, a)
    tri(blades, start, bend, b)
    tri(blades, bend, tip, b)
  }
  return foliageMesh(blades)
}
export function brush(count) {
  const points = []
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996 + 0.62 * jitter(),
      r = Math.sqrt((i + 0.5) / count)
    const h = (0.83 + 0.24 * sample()) * (1 - 0.45 * r * r)
    const root = natural(a, 0.18 * r)
    const tip = natural(a, 0.78 * r, h)
    const side = natural(a + PI / 2, 0.028)
    tri(points, root, tip, root.clone().add(side))
    for (let j = 0; j < 6; j++) {
      const t = 0.23 + sample() * 0.75
      const base = root.clone().lerp(tip, t)
      const b = a + (j % 2 ? 1 : -1) * (0.35 + 1.6 * sample())
      const end = base.clone().add(natural(b, 0.12 + sample() * 0.22, 0.08 + sample() * 0.19))
      const fold = base.clone().lerp(end, 0.58)
      const cut = natural(b + PI / 2, 0.046 + sample() * 0.04)
      const L = fold.clone().add(cut),
        H = fold.clone().sub(cut)
      L.y -= 0.033
      H.y += 0.057 * jitter()
      tri(points, base, L, end)
      tri(points, base, end, H)
    }
  }
  return foliageMesh(points)
}
stream.seed(93701)
const fray = tuft(8)
stream.seed(1648208237)
const scrub = brush(21)
export function clump(u, v, r, h, color, form = fray) {
  const p = site(u, v)
  const m = part(meadow, form, color, p.x, p.y, p.z, r, h, r)
  m.rotation.y = sample() * 2 * PI
  return m
}
stream.seed(300217)
for (let i = 0; i < 1360; i++) {
  const u = 689 + sample() * 753,
    v = 636 + sample() * 79
  const patch =
    0.37 * Math.sin(0.024 * u + 0.037 * v) +
    0.46 * Math.cos(0.083 * u + 0.047 * v) +
    0.17 * Math.sin(0.074 * u - 0.11 * v)
  if (v < 670 - 34 * patch && sample() > 0.43) continue
  const r = 5 + sample() * 9
  clump(u, v, r, r * (0.54 + 0.34 * sample()), lowColors[i % 5])
}

// Woody growth in the natural recesses either side of the trees.
stream.seed(29517)
for (const [u, v, w, h] of [
  [819, 656, 39, 54],
  [838, 676, 25, 32],
  [802, 674, 28, 21],
  [1202, 667, 21, 24],
  [1227, 682, 29, 39],
  [1249, 656, 21, 28],
  [1305, 626, 20, 19],
]) {
  for (let i = 0; i < 9; i++) {
    const a = i * 2.39996,
      r = w * Math.sqrt(i / 9)
    const du = r * Math.cos(a) * R,
      dv = r * Math.sin(a) * R
    const width = w * (0.39 + 0.34 * sample()),
      height = h * (0.93 - 0.034 * i + 0.2 * jitter())
    clump(u + du, v + dv, width, height, lowColors[(i + 2) % 5], scrub)
  }
}

// Taller grass on the warm shoulders of the southern paving.
stream.seed(96683)
for (let i = 0; i < 413; i++) {
  const u = 681 + 758 * sample(),
    v = (u < 814 ? shoulder : 599) + sample() * (24 + 12 * Math.sin(0.03 * u))
  if (u > 794 && u < 847 && sample() < 0.73) continue
  const r = 5 + 7 * sample()
  clump(u, v, r, r * (0.47 + sample() * 0.44), grass[i % 5])
}

// Tiny flowering sprigs on the woody stems by the turn in the wall.
function bloom() {
  const p = []
  for (let i = 0; i < 24; i++) {
    const k = i * 2.4,
      r = Math.sqrt(sample())
    const origin = natural(k, 0.21 * r, -0.38)
    const end = natural(k, 0.87 * r, 0.45 + 0.37 * sample() - 0.41 * r)
    tri(p, origin, end, origin.clone().add(natural(k + PI / 2, 0.017)))
    for (let j = 0; j < 4; j++) {
      const a = sample() * 2 * PI
      const base = origin.clone().lerp(end, 0.78 + 0.22 * sample())
      const b = base.clone().add(natural(a, 0.09 + 0.13 * sample(), 0.15 * sample()))
      const rim = b.clone().add(natural(a + PI / 2, 0.051 + sample() * 0.09, -0.02))
      tri(p, base, b, rim)
    }
  }
  return foliageMesh(p)
}
export const petals = bloom()
const up = vec(0, 1, 0)
export function stem(root, tip, r) {
  const axis = tip.clone().sub(root)
  const p = root.clone().lerp(tip, 0.5)
  const m = tube(meadow, 0x47361f, p.x, p.y, p.z, r, axis.length() + 0.4, 0.51, 5)
  m.quaternion.setFromUnitVectors(up, axis.normalize())
}
stream.seed(241151)
for (const [u, v, w, h] of [
  [1421, 689, 31, 49],
  [1438, 683, 35, 59],
  [1445, 701, 32, 46],
  [1420, 704, 26, 47],
]) {
  const root = site(u, v)
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      t = w * Math.sqrt(i / 9)
    const p = root.clone().add(natural(a, t, h * (0.78 + 0.26 * sample() - (0.19 * i) / 9)))
    stem(root, p, 0.71)
    const size = 8.5 + sample() * 9.6
    part(meadow, scrub, lowColors[i % 3], p.x, p.y - size * 0.69, p.z, size, size * 0.89, size).rotation.y = a
    part(meadow, petals, i % 4 ? 0xa39e7e : 0xb7bd8e, p.x, p.y, p.z, size, 0.83 * size, size).rotation.y = -a
  }
}
// The scrub on the other side is taller and forks above the wall.
stream.seed(48361)
for (const [u, v, w, h] of [
  [1507, 811, 29, 121],
  [1529, 814, 28, 98],
]) {
  const root = site(u, v)
  const fork = root.clone().add(vec(-4, h * 0.39, -5))
  stem(root, fork, 1.53)
  for (let i = 0; i < 13; i++) {
    const t = Math.sqrt(i / 13),
      a = i * 2.4,
      r = w * t
    const p = root.clone().add(natural(a, r, h * (0.86 - 0.21 * t + 0.1 * sample())))
    stem(fork, p, 0.64)
    const width = w * (0.46 + 0.25 * sample()),
      height = h * (0.17 + 0.08 * sample())
    const color = i % 3 ? 0x354c22 : 0x557034
    part(meadow, scrub, color, p.x, p.y - height * 0.93, p.z, width, height * 0.97, width).rotation.y = a
    part(meadow, petals, color, p.x, p.y, p.z, width * 0.72, height * 0.47, width * 0.81).rotation.y = -a
  }
}
