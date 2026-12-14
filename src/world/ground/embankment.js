// The two retaining walls meet on a bonded corner. Courses are laid
// in the local axes of the yard. All stones are closed, chamfered solids.
import * as T from 'three'
import { PI, R, ball, base, box, cube, mat, part, tube, vec } from '../../engine/kit.js'
import { aprons, foliageMesh, road } from '../layout.js'
;(() => {
  // The local u and v distances follow the slab plan used by aprons.
  const site = (u, v, h = -2) => vec((u - 1088) / R, h, (v - 64) / R)
  const shoulder = 633
  // Keep this work independent of the planting and model seeds.
  let state = 0x5f3d9
  const sample = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const jitter = () => sample() - 0.5
  const stone = (w, h, d, r, cap) => {
    const X = cap ? [-1, -0.81, -0.44, 0.02, 0.43, 0.83, 1] : [-1, -0.82, 0.14, 0.83, 1]
    const Z = cap ? [-1, -0.78, -0.31, 0.27, 0.76, 1] : [-1, -0.77, 0, 0.79, 1]
    const Y = cap ? [-1, -0.57, 0.48, 1] : [-1, 0, 1]
    const idx = new Map(),
      vertices = [],
      triangles = []
    const inner = vec(w / 2 - r, h / 2 - r, d / 2 - r)
    const min = inner.clone().negate()
    const grain = sample() * 6
    function vertex(i, j, k) {
      const key = i + 16 * j + 128 * k
      if (idx.has(key)) return idx.get(key)
      const x = X[i],
        y = Y[j],
        z = Z[k]
      const p = vec((x * w) / 2, (y * h) / 2, (z * d) / 2)
      const c = p.clone().clamp(min, inner),
        n = p.sub(c).normalize()
      const chip = sample() < 0.15 ? (cap ? 0.58 : 0.87) * sample() : 0
      c.addScaledVector(n, r + 0.37 * jitter() - chip)
      c.x += 0.22 * jitter()
      c.z += 0.26 * jitter()
      c.y += 0.53 * jitter() + 0.13 * Math.sin(x * 5 + z * 2 + grain)
      if (cap) c.y -= (0.68 * x * x + 0.21 * z * z) * (y + 1) * 0.5
      const index = vertices.length / 3
      vertices.push(c.x, c.y, c.z)
      idx.set(key, index)
      return index
    }
    function face(A, B, at) {
      for (let i = 0; i < A.length - 1; i++)
        for (let j = 0; j < B.length - 1; j++) {
          const a = at(i, j),
            b = at(i + 1, j),
            c = at(i + 1, j + 1),
            d = at(i, j + 1)
          if (sample() < 0.5) triangles.push(a, b, c, a, c, d)
          else triangles.push(a, b, d, b, c, d)
        }
    }
    face(X, Y, (i, j) => vertex(i, j, Z.length - 1))
    face(Y, X, (j, i) => vertex(i, j, 0))
    face(Z, X, (k, i) => vertex(i, Y.length - 1, k))
    face(X, Z, (i, k) => vertex(i, 0, k))
    face(Y, Z, (j, k) => vertex(X.length - 1, j, k))
    face(Z, Y, (k, j) => vertex(0, j, k))
    const indexed = new T.BufferGeometry()
    indexed.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    indexed.setIndex(triangles)
    indexed.computeVertexNormals()
    const geo = indexed.toNonIndexed()
    const n = geo.attributes.normal,
      soft = n.clone()
    geo.computeVertexNormals()
    for (let i = 0; i < n.count; i++) {
      const v = vec()
        .fromBufferAttribute(n, i)
        .lerp(vec().fromBufferAttribute(soft, i), cap ? 0.38 : 0.46)
        .normalize()
      n.setXYZ(i, v.x, v.y, v.z)
    }
    return geo
  }
  const oldWall = base.children.filter(
    m =>
      m.userData.pose === 93 ||
      (m.isMesh &&
        m.geometry === cube &&
        m.scale.x > 950 &&
        m.material.color.getHex() === 0x413b32 &&
        Math.abs(m.scale.y - 20.2) < 0.01),
  )
  for (const m of oldWall) base.remove(m)
  const coping = [0x706642, 0x746c49, 0x69613f]
  const granite = [0x80794f, 0x76704d, 0x736d49]
  const sandstone = [0x999166, 0x928963]
  const footing = [0x999166, 0x998e6b, 0x928963]
  const lids = [1.77, 2.1, 1.63, 1.98].map(r => stone(10.8, 5.75, 15.08, r, true))
  const rocks = [1.62, 1.92, 1.48].map(r => stone(18.6, 6.35, 13.7, r, false))
  const corner = site(1467.85, 722.85, 0)
  const courses = [1.02, 7.23, 13.36, 18.97]
  for (const east of [false, true]) {
    state = east ? 1931956159 : 601499789
    const yaw = east ? PI / 2 : 0
    const length = (east ? 1051 : 835) / R
    function along(t, y) {
      return vec(corner.x - (east ? 0 : t), y, corner.z - (east ? t : 0))
    }
    // The final few courses have settled into the sandy bank.
    const tail = east ? 43 : 0
    const drop = t => (tail ? 14.1 * Math.pow(Math.max(0, 1 - (length - t) / tail), 1.31) : 0)
    const core = (a, b) => {
      const p = along((a + b) * 0.5, 7.97 - drop((a + b) * 0.5))
      const block = box(base, 0x413b32, p.x, p.y, p.z, b - a, 20.15, 11.2)
      block.rotation.y = yaw
      block.rotateZ(-Math.atan2(drop(b) - drop(a), b - a))
    }
    core(0, length - tail)
    if (tail) for (let k = 0; k < 4; k++) core(length - tail + (k * tail) / 4, length - tail + ((k + 1) * tail) / 4)
    for (let i = 0; i < 4; i++) {
      const cap = i === 3,
        shapes = cap ? lids : rocks,
        palette = [footing, sandstone, granite, coping][i]
      const nominal = cap ? 10.8 : 18.6,
        overlap = cap ? 7.8 : 6.85
      let start = ((i % 2 === 0) === east ? -1 : 1) * overlap
      for (let j = 0; start < length - 0.5; j++) {
        // A run of slightly longer coping stones on the seaward sections.
        const longRun = east ? j >= 63 && j < 81 : j >= 65 && j < 84
        const stretch = longRun ? (east ? 0.608 : 0.615) : 0
        const lengthUnit = cap ? (east ? 10.865 : 10.765) + stretch : nominal
        const cut = cap && j === 0 ? (east ? -2.65 : 3.37) : 0
        const pitch = lengthUnit * (1 + 0.032 * jitter()) + cut
        const end = Math.min(length, start + pitch)
        const t = (start + end) / 2
        const center = along(t, courses[i] - drop(t) + jitter() * (cap ? 0.85 : 0.44))
        const color = palette[Math.floor(sample() * palette.length)]
        const shape = shapes[Math.floor(sample() * shapes.length)]
        if (cap && east) center.x += 0.52
        const m = part(
          base,
          shape,
          color,
          center.x + 0.34 * jitter(),
          center.y,
          center.z + 0.34 * jitter(),
          (end - start - (cap ? 0.24 : 0.48)) / nominal,
          0.985 + 0.054 * jitter(),
          1 + (cap ? 0.117 : 0.208) * jitter(),
        )
        m.rotation.set(0.077 * jitter(), yaw + (cap ? 0.092 : 0.153) * jitter(), 0.089 * jitter())
        if (end > length - tail) m.rotateZ(-Math.atan2(drop(end) - drop(start), end - start))
        if (cap) m.rotateX(east ? -0.045 : 0.023)
        m.userData.pose = 93
        start = end
      }
    }
  }

  // Stones shade the short blades that come through at the edge joints.
  // Keep the taller stems in the wider openings between the aprons.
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
  const meadow = new T.Group()
  base.add(meadow)
  const natural = (a, r, h = 0) => vec(Math.cos(a) * r, h, Math.sin(a) * r)
  const tri = (p, a, b, c) => p.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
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
  function brush(count) {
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
  state = 93701
  const fray = tuft(8)
  state = 1648208237
  const scrub = brush(21)
  function clump(u, v, r, h, color, form = fray) {
    const p = site(u, v)
    const m = part(meadow, form, color, p.x, p.y, p.z, r, h, r)
    m.rotation.y = sample() * 2 * PI
    return m
  }
  state = 300217
  const lowColors = [0x2d391f, 0x384325, 0x414923, 0x414923, 0x444e27]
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
  state = 29517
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
  const grass = [0x666935, 0x7e8047, 0x6d6f49, 0x515326, 0x8d8a52]

  // Taller grass on the warm shoulders of the southern paving.
  state = 96683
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
  const petals = bloom()
  const up = vec(0, 1, 0)
  function stem(root, tip, r) {
    const axis = tip.clone().sub(root)
    const p = root.clone().lerp(tip, 0.5)
    const m = tube(meadow, 0x47361f, p.x, p.y, p.z, r, axis.length() + 0.4, 0.51, 5)
    m.quaternion.setFromUnitVectors(up, axis.normalize())
  }
  state = 241151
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
  state = 48361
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

  // The inset service crossing stands slightly proud of the tar. Leave
  // the paving joints open and stop both sets of lines at the step.
  const crossing = base.children.find(
    g => g.isGroup && g.children.length === 9 && g.position.distanceTo(site(738.5, 56.5, 0)) < 0.01,
  )
  if (crossing) {
    crossing.scale.z = 0.95
    crossing.position.z -= 2 / R
    crossing.position.y += 0.36
    for (const slab of crossing.children) {
      if (slab.position.y < 0) continue
      slab.material = mat(slab.position.x < 0 ? 0xc1b9ad : 0xc9beaf)
    }
    // Two shallow approach ramps and steel expansion joints are let into
    // the asphalt on either side of the raised pedestrian crossing.
    for (const side of [-1, 1]) {
      const rim = side > 0 ? 83.475 : 25.525
      for (let j = 0; j < 8; j++) {
        const u = 663 + ((j + 0.5) * 151) / 8
        const foot = site(u, rim + side * 2.08, 0.4)
        const bevel = box(base, 0xa5947c, foot.x, foot.y, foot.z, 18.86 / R, 0.57, 4.52 / R)
        bevel.rotation.x = 0.064 * side
        bevel.userData.pose = 94
        const edge = site(u, rim + 0.18 * side, 0.755)
        const strip = box(base, 0x867a6b, edge.x, edge.y, edge.z, 18.61 / R, 0.27, 1.15 / R)
        strip.userData.pose = 95
        for (const k of [-1, 1]) {
          const bolt = site(u + k * 7.62, rim + 0.22 * side, 0.92)
          tube(base, 0x63594b, bolt.x, bolt.y, bolt.z, 0.62, 0.21, 1, 6).userData.pose = 95
        }
      }
    }
  }
  const coat = new Set([0xc1aa79, 0xd3b87c, 0xc5b49a])
  for (const mesh of [...road.children]) {
    const paint = mesh.material.color.getHex()
    if (mesh.geometry === cube && coat.has(paint)) {
      road.remove(mesh)
      continue
    }
    if (paint !== 0xa5947c && paint !== 0x5d5344) continue
    const p = mesh.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(p.getZ(i) * R + 69 - 598) < 0.01) p.setZ(i, (shoulder - 69) / R)
    }
    p.needsUpdate = true
    mesh.geometry.computeVertexNormals()
  }

  // Thin, chipped ribbons of road paint laid in the same axes as the deck.
  state = 25018
  function markings(white) {
    const vertices = [],
      indices = []
    function quad(a, b, c, d) {
      indices.push(a, b, c, a, c, d)
    }
    function line(u, start, end, width) {
      const count = Math.ceil((end - start) / 3.35)
      let prev
      for (let j = 0; j <= count; j++) {
        const v = start + ((end - start) * j) / count
        const base = vertices.length / 3
        const center = u + jitter() * 0.18
        const l = center - width * (0.96 + 0.18 * jitter() - 0.35 * sample() ** 6)
        const r = center + width * (0.96 + 0.2 * jitter() - 0.38 * sample() ** 6)
        for (const x of [l, r]) {
          const z = (v + 0.43 * jitter() - 69) / R
          vertices.push((x - 738.5) / R, 0.618 + 0.03 * jitter(), z, (x - 738.5) / R, 0.47, z)
        }
        if (!j) quad(base, base + 2, base + 3, base + 1)
        else {
          quad(prev, base, base + 2, prev + 2)
          quad(prev + 1, prev + 3, base + 3, base + 1)
          quad(prev + 1, base + 1, base, prev)
          quad(prev + 2, base + 2, base + 3, prev + 3)
        }
        if (j === count) quad(base, base + 1, base + 3, base + 2)
        prev = base
      }
    }
    for (const dir of [-1, 1]) {
      const u = 740.925 + dir * (white ? 43.55 : 1.955)
      if (white) {
        for (let i = -15; i <= 21; i++) {
          if (i === 1 || i === 2) continue
          const v = 16.48 + i * 28.86
          line(u, v - 8.6 + jitter(), v + 8.6 + jitter(), 0.75)
        }
      } else {
        line(u, -414, 25.3, 0.8)
        line(u, 83.8, shoulder - 0.7, 0.8)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    part(road, geo, white ? 0xbfb8ab : 0xc1ab8b, 0, 0, 0).userData.pose = 94
  }
  markings(true)
  markings(false)

  // The long apron ends in a row of wider cut slabs. Their outside ends
  // are exposed to the sea, with a narrow strip of soil before the wall.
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
  state = 16059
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
  state = 10403
  const curbTones = new Set([0xada491, 0x958773])
  for (const b of base.children) {
    if (!b.isMesh || b.userData.pose !== 95 || b.geometry !== cube || !curbTones.has(b.material.color.getHex()))
      continue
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
  state = 19803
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
  state = 55523
  const fragment = new T.IcosahedronGeometry(1)
  function rubble(u, v, n, spread) {
    for (let i = 0; i < n; i++) {
      const k = i * 2.4,
        t = Math.sqrt((i + 0.5) / n)
      const x = u + spread * t * Math.cos(k),
        z = v + 0.64 * spread * t * Math.sin(k)
      const hard =
        (x > 663 && x < 814 && z < shoulder) || aprons.some(([a, b, c, d]) => x > a && x < b && z > c && z < d)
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
  state = 54125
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
  state = 8934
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
  state = 24429
  for (let i = 0; i < 648; i++) {
    const u = 1091 + sample() * 109,
      v = 18 + 573 * sample()
    if (u > 1196 || (v < 112 && u > 1180)) continue
    const t = (u - 1091) / 109
    const r = 5.7 + sample() * 8.4
    const h = 1.75 + 0.39 * Math.sin(PI * t) + 0.56 * sample()
    clump(u, v, r, h, strawColor[i % 4], straw)
  }

  // Wind and subsidence have lifted several plates at the beach end.
  // The high lips are separate from the base course, with exposed edges.
  state = 92331
  const plates = new Map()
  function plate(poly, top, tilt, paint, weathered = true) {
    if (!plates.has(paint)) plates.set(paint, [])
    const verts = plates.get(paint),
      outline = []
    for (let i = 0; i < poly.length; i++) {
      const [u, v] = poly[i],
        [x, z] = poly[(i + 1) % poly.length]
      const n = Math.max(1, Math.floor(Math.hypot(x - u, z - v) / (weathered ? 3.2 : 5.7)))
      for (let j = 0; j < n; j++) {
        const wobble = j ? (weathered ? 2.16 : 0.83) : 0
        outline.push(
          new T.Vector2(u + ((x - u) * j) / n + wobble * jitter(), v + ((z - v) * j) / n + wobble * jitter()),
        )
      }
    }
    if (T.ShapeUtils.isClockWise(outline)) outline.reverse()
    const cap = outline.map(p => site(p.x, p.y, top + tilt * (p.x - poly[0][0])))
    const foot = outline.map(p => site(p.x, p.y, -2.14))
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(outline, [])) {
      tri(verts, cap[c], cap[b], cap[a])
      tri(verts, foot[a], foot[b], foot[c])
    }
    for (let i = 0; i < cap.length; i++) {
      const j = (i + 1) % cap.length
      tri(verts, foot[j], foot[i], cap[i])
      tri(verts, foot[j], cap[i], cap[j])
    }
  }
  plate(
    [
      [667, -420],
      [665, -441],
      [674, -455],
      [686, -465],
      [690, -467],
      [693, -456],
      [690, -448],
      [701, -446],
      [706, -435],
      [700, -426],
      [685, -426],
    ],
    2.12,
    -0.009,
    0xb6a892,
  )
  plate(
    [
      [702, -422],
      [706, -434],
      [703, -446],
      [712, -446],
      [723, -446],
      [731, -439],
      [721, -429],
      [715, -425],
    ],
    1.37,
    0.017,
    0xb6a892,
  )
  plate(
    [
      [711, -450],
      [711, -459],
      [715, -463],
      [725, -456],
      [737, -461],
      [749, -450],
      [753, -443],
      [750, -433],
      [740, -436],
      [732, -440],
      [727, -450],
    ],
    2.53,
    -0.029,
    0xa69985,
  )
  plate(
    [
      [697, -462],
      [700, -465],
      [706, -466],
      [704, -460],
      [700, -457],
    ],
    3.95,
    0.072,
    0xa69985,
  )
  for (const pebble of [...base.children]) {
    if (pebble.geometry !== ball || pebble.userData.pose !== 95) continue
    if (pebble.position.distanceTo(site(757.5, 4.5, 0.58)) < 20.4) base.remove(pebble)
  }
  // A thinner patch of recovered stone at the end of the service crossing.
  plate(
    [
      [747, -3],
      [752, -12],
      [762, -14],
      [768, -9],
      [778, 8],
      [772, 21],
      [760, 21],
      [749, 13],
      [748, 6],
    ],
    0.67,
    0.0006,
    0xb6a892,
    false,
  )
  const fragments = []
  for (const [paint, mesh] of plates) {
    const piece = part(meadow, foliageMesh(mesh), paint, 0, 0, 0)
    piece.userData.pose = 95
    fragments.push(piece)
  }

  // The terminal kerb has loosened as the apron settles.
  for (const b of [...road.children]) {
    if (b.geometry === cube && b.position.z < -500 && b.position.x < 0 && b.scale.y > 7) road.remove(b)
  }
  state = 910309
  for (let j = 0; j < 6; j++) {
    const p = site(665.6 + 2.2 * jitter(), -445 + 18.47 * j, 2.18 + 0.95 * jitter())
    const b = box(
      meadow,
      j % 2 ? 0xe0d5c6 : 0xeaddcc,
      p.x,
      p.y,
      p.z,
      11.38,
      5.68 + jitter(),
      (j === 4 ? 13.66 : 16.87) / R,
    )
    b.rotation.set(0.078 * jitter(), 0.071 * jitter(), 0.09 * jitter())
    b.userData.pose = 95
  }

  // Continuity at the corners of the wider, older fracture joints.
  for (const m of road.children) {
    if (![0x413830, 0x65594c].includes(m.material.color.getHex())) continue
    const p = m.geometry.attributes.position
    for (let i = 0; i < p.count; i += 6) {
      const a = vec().fromBufferAttribute(p, i),
        b = vec().fromBufferAttribute(p, i + 1)
      const d = vec()
        .fromBufferAttribute(p, i + 2)
        .sub(a)
      const s = b.clone().sub(a).multiplyScalar(0.08)
      const e = d.clone().normalize().multiplyScalar(0.38)
      const L = a.clone().sub(s),
        H = b.clone().add(s)
      const points = [
        L.clone().sub(e),
        H.clone().sub(e),
        L.clone().add(d).add(e),
        H.clone().sub(e),
        L.clone().add(d).add(e),
        H.clone().add(d).add(e),
      ]
      for (let j = 0; j < 6; j++) p.setXYZ(i + j, points[j].x, 0.72, points[j].z)
    }
    p.needsUpdate = true
    m.geometry.computeVertexNormals()
  }

  // Chips of fractured asphalt have broken off around the low wet spots.
  state = 28285
  for (const [u, v, w, d, n] of [
    [729, 217, 23.4, 21.2, 38],
    [739, 291, 16.7, 14.4, 31],
    [738.5, 337.5, 12.8, 9.4, 28],
  ]) {
    for (let i = 0; i < n; i++) {
      const k = i * 2.39996,
        t = (i % 7 ? 1.03 : 1.37) + 0.46 * jitter()
      const p = site(u, v, 0.63).add(natural(k, w * t))
      p.z += (d - w) * Math.sin(k) * t
      const size = (0.75 + 0.81 * sample()) * (i % 7 ? 1.1 : 0.71)
      const color = i % 11 ? 0x43392c : 0xe0d5c6
      const chip = part(meadow, fragment, color, p.x, p.y, p.z, size * 1.52, size * 0.46, size)
      chip.rotation.set(0.24 * jitter(), PI / 2 - k + 0.89 * jitter(), 0.17 * jitter())
      chip.userData.pose = 95
    }
    for (let i = 0; i < 5; i++) {
      const k = i * 2.4,
        t = w + 3 + sample() * 8
      rubble(u + t * R * Math.cos(k), v + t * R * Math.sin(k), 4, 5.3)
    }
  }

  // Sea winds have bent the woody stems back over the old wall. Growth
  // is dense at the base, thinning to individual shoots at the top.
  state = 2341
  const brier = brush(13)
  state = 831765
  for (const [u, v, w, h] of [
    [1102, 744, 31, 86],
    [1124, 744, 30, 98],
    [1080, 744, 27, 52],
    [1202, 678, 15, 51],
    [1227, 680, 16, 42],
  ]) {
    const root = site(u, v)
    for (let i = 0; i < 9; i++) {
      const k = i * 2.39996,
        t = Math.sqrt(i / 9)
      const start = root.clone().add(natural(k, t * w * 0.39))
      const joint = start.clone().add(natural(k, t * w * 0.21, h * (0.18 + 0.16 * sample())))
      const end = root.clone().add(natural(k, t * w, h * (0.86 + 0.25 * jitter() - 0.35 * t * t)))
      const tip = joint.clone().lerp(end, 0.89)
      stem(start, joint, 0.49)
      stem(joint, tip, 0.38)
      const shade = i % 2 ? 0x414923 : 0x444e27
      const color = t > 0.6 ? 0x515326 : i % 2 ? 0x565c34 : 0x6d6f49
      const r = w * (0.28 + sample() * 0.27),
        height = h * (0.25 + 0.17 * sample())
      if (i % 2 === 0)
        part(
          meadow,
          brier,
          0x444e27,
          joint.x,
          joint.y - height * 0.82,
          joint.z,
          r * 1.11,
          height * 1.23,
          r * 1.11,
        ).rotation.y = -k
      if (v > 700)
        part(
          meadow,
          petals,
          i % 4 ? 0x565c34 : 0x6d6f49,
          end.x,
          end.y,
          end.z,
          r * 0.89,
          height * 0.65,
          r * 0.89,
        ).rotation.y = k
      part(meadow, brier, shade, tip.x, tip.y - height * 0.72, tip.z, r * 1.14, height * 0.92, r * 1.14).rotation.y = k
      part(meadow, brier, color, end.x, end.y - height * 0.55, end.z, 0.73 * r, height, 0.73 * r).rotation.y = -k
    }
  }

  // Splinters on the broken ends of the older slabs.
  state = 94035
  const support = new T.Raycaster(vec(0, 12, 0), vec(0, -1, 0))
  for (const [u, v, r] of [
    [688, -450, 7],
    [695, -453, 9],
    [713, -451, 11],
    [737, -450, 14],
    [741, -439, 9],
  ]) {
    for (let i = 0; i < 17; i++) {
      const k = i * 2.4,
        t = Math.sqrt(sample())
      const p = site(u + r * t * Math.cos(k), v + r * t * Math.sin(k), 12)
      support.ray.origin.copy(p)
      const below = support.intersectObjects(fragments, false)[0]
      if (!below) continue
      p.y = below.point.y
      const size = 0.66 + sample() ** 3 * 1.25
      const c = i % 4 ? 0xb6a892 : 0xeaddcc
      const chip = part(meadow, fragment, c, p.x, p.y, p.z, size, 0.38 * size, size * 0.72)
      chip.rotation.set(0.39 * jitter(), k, 0.45 * jitter())
      chip.userData.pose = 95
    }
  }

  // Windblown soil has caught between the settled stones at the open end.
  state = 344113
  for (let i = 0; i < 462; i++) {
    const u = 1336 + 125 * sample(),
      v = -333 + 190 * sample()
    if ((u < 1402 && v < -310) || (v < -321 && u < 1418) || (u < 1360 && v < -287)) continue
    const r = 7.5 + 9 * sample()
    const color = lowColors[i % lowColors.length]
    clump(u, v, r, r * (0.61 + 0.56 * sample()), color)
  }
  state = 62871
  for (let i = 0; i < 21; i++) {
    const u = 1455 + sample() * 26,
      v = -337 + sample() * 51
    const r = 6 + sample() * 8
    clump(u, v, r, r * (0.76 + 0.66 * sample()), i % 2 ? 0x414923 : 0x444e27, brier)
  }

  // Small gaps in the shade around the roots at the bend.
  state = 553197
  for (let i = 0; i < 118; i++) {
    const u = 1451 + 85 * sample(),
      v = 763 + 53 * sample()
    const r = 6 + sample() * 6
    clump(u, v, r, r * (0.5 + 0.32 * sample()), grass[i % grass.length])
  }
})()
