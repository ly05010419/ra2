// Plant shapes on the lee side of the island, in the same east and
// south survey grid as the wall. Their origins stay in the nursery.
import * as T from 'three'
import { H, PI, R, S, W, ball, base, mat, part, vec } from '../../engine/kit.js'
import { broadLeafMesh, foliageIndices, foliageMesh, terrain } from '../layout.js'
{
  const axes = m => [
    Math.round(W / 2 + (m.position.x - m.position.z) * R),
    Math.round(H / 2 + (m.position.x + m.position.z) * R * S),
  ]
  const { cos, sin, sqrt } = Math
  const random = seed => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function triangle(list, a, b, c) {
    list.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
  }
  function quad(list, a, b, c, d) {
    triangle(list, a, b, c)
    triangle(list, a, c, d)
  }
  // A palm frond unfurls from the tip. Older pinnae fold down along the
  // rachis and curve into points, with ragged gaps between adjacent tips.
  function frond(rise, drop, width, drape, seed) {
    const blade = [],
      rib = [],
      rnd = random(seed)
    const n = drop < 0 ? 15 : 24,
      bend = (rnd() - 0.5) * 0.136
    const path = t => vec(t, 4 * rise * t * (1 - t) - drop * t * t, bend * t * t)
    const fin = t => path(t).add(vec(0, 0.009 * (1 - t) + 0.003, 0.018 * (1 - t) + 0.003))
    for (let i = 0; i < n; i++) {
      const t = i / n,
        s = (i + 1) / n
      quad(rib, path(t), fin(t), fin(s), path(s))
      for (const side of [-1, 1]) {
        const f = sin(PI * (0.02 + 0.96 * t)) ** 0.61
        const w = width * f * (0.88 + 0.2 * rnd())
        const x = t + 0.01 * side
        const dist = (0.105 + 0.163 * t) * f * (0.93 + 0.14 * rnd())
        const sweep = w * drape * (0.83 + 0.31 * rnd())
        const point = (u, lift) => path(u).add(vec(0, lift, 0))
        const left = path(x),
          right = path(x + 0.97 / n)
        const mid = x + dist * 0.27
        const a = point(mid, 0.014 * w - sweep * 0.12)
        const b = point(mid + 0.75 / n, -0.062 * w - sweep * 0.17)
        a.z += w * 0.25 * side
        b.z += w * 0.26 * side
        const tip = point(x + dist, -sweep)
        tip.z += w * side
        quad(blade, left, a, b, right)
        triangle(blade, a, tip, b)
      }
    }
    return [foliageMesh(blade), foliageMesh(rib)]
  }
  const fans = [
    frond(0.126, 0.66, 0.242, 1.04, 1451),
    frond(0.169, 0.315, 0.211, 0.92, 861),
    frond(0.19, 0.084, 0.173, 0.66, 718),
    frond(0.246, -0.684, 0.181, 0.41, 138),
  ]
  // The sheltered lower skirt carries dull, leathery growth while the
  // fresh spears have pliable green blades and narrow yellow ribs.
  // The trunk and nine leaf bases precede paired blades and midribs.
  // The last five hanging fronds have no separate midrib.
  function fan(tree, east) {
    const inner = east < 750,
      large = east === 1602
    for (let i = 10; i < tree.children.length; i += i < 72 ? 2 : 1) {
      const blade = tree.children[i],
        rib = i < 72 ? tree.children[i + 1] : null
      const j = i < 24 ? 0 : i < 44 ? 1 : i < 60 ? 2 : i < 72 ? 3 : 4
      const shape = fans[j % 4]
      blade.geometry = shape[0]
      const width = [1.11, 1.14, 1.06, 1.13, 1.18][j]
      const rise = [0.87, 0.88, 1, 1.27, 0.91][j]
      blade.scale.multiply(vec([0.96, 1, 1.03, 1.09, 0.92][j], rise, width))
      if (j === 3 && (inner || large || east === 1547)) {
        blade.scale.z *= inner ? 1.12 : 1.28
        blade.material = mat(i % 3 ? 0x7a9037 : 0x72873b)
      }
      if (inner && j !== 3) {
        blade.material = mat(j === 2 ? (i % 4 ? 0x20321e : 0x283e2c) : i % 3 ? 0x444126 : 0x313640)
        if (j === 1) blade.scale.y *= 1.33
      }
      // On the exposed sand spit this palm has room to fully open.
      if (large && j !== 4) {
        const rank = (i - [10, 24, 44, 60][j]) * 0.5
        const a = (rank * 2 * PI) / [7, 10, 8, 6][j] + [0.31, -0.23, -0.11, 0.98][j] + 0.09 * sin(2.4 * rank)
        const wind = cos(a)
        const length = [61, 86, 80 + 17 * wind * wind, 42][j] * (1 + 0.076 * cos(i * 0.92))
        blade.scale.set(length, length * [0.72, 0.76, 0.83, 1.15][j], length * [1.04, 1.01, 1.03, 1.51][j])
        blade.rotation.set(0.18 * cos(i * 0.78), a, [0.019, 0.043, 0.076, 0.027][j] + 0.063 * sin(i * 0.27), 'YXZ')
        // The lee side retains its softer, pale new growth.
        if (j === 2 && wind < -0.27) blade.material = mat(i % 4 ? 0x72873b : 0x8a916a)
      }
      if (rib) {
        rib.geometry = shape[1]
        rib.quaternion.copy(blade.quaternion)
        rib.scale.copy(blade.scale)
        if (j < 2 || inner) rib.material = mat(j === 0 ? 0x394224 : 0x5d6035)
      }
    }
  }
  for (const tree of base.children) {
    if (tree.userData.crown?.species !== 1) continue
    const [e, s] = axes(tree)
    if (s < 700 || tree.children.length !== 77 || e === 2027) continue
    fan(tree, e)
  }
  // Upright spears unfold out of the heart. Their broad pinnae are
  // still folded upwards as they emerge beneath the older fronds.
  function opening() {
    const blade = [],
      rib = [],
      rnd = random(623448)
    const path = t => vec(0.89 * t, 0.63 * t + 0.134 * sin(PI * t), 0.091 * t * t)
    const crest = t => path(t).add(vec(0, 0.035 - 0.028 * t, 0.013))
    const n = 11
    for (let i = 0; i < n; i++) {
      const t = i / n,
        s = (i + 1) / n
      quad(rib, path(t), crest(t), crest(s), path(s))
      for (const side of [-1, 1]) {
        const x = t + 0.009 * side,
          w = 0.289 * sin(PI * (0.03 + 0.94 * t)) ** 0.61 * (0.88 + 0.24 * rnd())
        const foot = path(x),
          heel = path(x + 0.091),
          tip = path(x + w * 0.87)
        tip.z += side * w
        tip.y += w * (0.44 + 0.27 * rnd())
        const edge = foot.clone().lerp(tip, 0.48)
        edge.y += 0.034
        const fold = heel.clone().lerp(tip, 0.42)
        fold.y += 0.019
        quad(blade, foot, edge, fold, heel)
        triangle(blade, edge, tip, fold)
      }
    }
    return [foliageMesh(blade), foliageMesh(rib)]
  }
  const heart = opening()

  for (const tree of base.children) {
    if (tree.userData.crown?.species !== 1 || tree.children.length !== 77) continue
    const [east, south] = axes(tree)
    if (south < 700 || ![387, 1586, 1602, 1770, 1864].includes(east)) continue
    const bud = tree.children[60],
      pivot = bud.position,
      span = bud.scale.x
    for (let i = 0; i < 4; i++) {
      const yaw = i * 2.399963 + east * 0.053
      const size = span * (0.51 + 0.24 * cos(i * 0.88))
      const blade = part(
        tree,
        heart[0],
        i % 3 ? 0x7a9037 : 0x72873b,
        pivot.x,
        pivot.y + 2,
        pivot.z,
        size,
        span * (0.88 - 0.14 * i),
        size * 1.25,
      )
      const rib = part(tree, heart[1], 0x8a916a, pivot.x, pivot.y + 2, pivot.z)
      blade.rotation.set(0.13 * sin(i), yaw, 0.14 * i - 0.27, 'YXZ')
      rib.scale.copy(blade.scale)
      rib.quaternion.copy(blade.quaternion)
    }
  }
  // Sea winds split broad leaves along the veins. Each blade remains
  // continuous near the petiole, with a folded crest and a ragged edge.
  function bananaLeaf(height, drop, half, folding, seed) {
    const blade = [],
      rib = [],
      rnd = random(seed)
    const n = 19
    const path = t => vec(t, 4 * height * t * (1 - t) - drop * t * t, 0.047 * t * t)
    const ridge = t => path(t).add(vec(0, 0.01, 0.024 - 0.018 * t))
    const rims = []
    for (let i = 0; i < n; i++) {
      const t = i / n,
        s = (i + 1) / n
      quad(rib, path(t), ridge(t), ridge(s), path(s))
      for (let j = 0; j < 2; j++) {
        const side = j ? 1 : -1
        const f = sin(PI * s) ** 0.68
        const w = half * f * (0.975 + 0.036 * rnd())
        const end = path(s + 0.087 * f)
        end.y -= w * (folding + 0.035 * rnd())
        end.z += w * side
        const fold = path(s).lerp(end, 0.41)
        fold.y += w * 0.094
        const [a, b] = rims[j] || [path(0).add(vec(0, -0.002, 0.01 * side)), path(0).add(vec(0, -0.014, 0.021 * side))]
        if (i === n - 1) {
          triangle(blade, path(t), a, path(s))
          triangle(blade, a, b, path(s))
          continue
        }
        quad(blade, path(t), a, fold, path(s))
        const split = i > 3 && i < n - 1 && rnd() < (drop > 0.65 ? 0.38 : 0.17)
        quad(blade, a, b, split ? end.clone().lerp(fold, 0.85) : end, fold)
        rims[j] = [fold, end]
      }
    }
    return [broadLeafMesh(blade), foliageMesh(rib)]
  }
  const broad = [
    bananaLeaf(0.161, 0.77, 0.114, 0.74, 183),
    bananaLeaf(0.156, 0.62, 0.158, 0.68, 31),
    bananaLeaf(0.207, 0.23, 0.175, 0.654, 992),
    bananaLeaf(0.24, -0.31, 0.183, 0.431, 881),
  ]
  // Follow the bend through the stem's nine-sided rings. The bark mesh
  // uses six vertices per side, with the older petioles attached lower.
  function petiole(tree, level) {
    const pos = tree.children[0].geometry.attributes.position
    const sections = pos.count / 54
    const t = ((level + 3) / (tree.userData.crown.height + 3)) * sections
    const index = Math.max(0, Math.min(sections - 1, Math.floor(t)))
    let x = 0,
      z = 0
    for (let i = 0; i < 9; i++) {
      const k = 54 * index + 6 * i,
        f = t - index
      x += pos.getX(k) * (1 - f) + pos.getX(k + 1) * f
      z += pos.getZ(k) * (1 - f) + pos.getZ(k + 1) * f
    }
    return vec(x / 9, level, z / 9)
  }
  function musa(g, east) {
    const height = g.userData.crown.height,
      scale = (height / 143) * (east > 1800 ? 0.72 : 1)
    for (let i = 10; i < g.children.length; i += i < 42 ? 2 : 1) {
      const blade = g.children[i],
        rib = i < 42 ? g.children[i + 1] : null
      const j = i < 20 ? 1 : i < 32 ? 2 : i < 42 ? 3 : 0
      const k = [i - 42, (i - 10) / 2, (i - 20) / 2, (i - 32) / 2][j]
      const a = [-0.36, -1.77, 0.039, 0.41][j] + (k * 2 * PI) / (j === 2 ? 6 : 5) + 0.07 * sin(i)
      const f = scale * (1 + 0.11 * cos(i * 4.4))
      const length = [55, 66, 71, 41][j] * f
      const down = [53, 28, 12, 1][j] + (k - 2) * [6, 4, 2, 2][j]
      blade.position.copy(petiole(g, height - Math.max(down, 0) * scale))
      blade.geometry = broad[j][0]
      const newLeaf = j === 3 && k === 1
      const vertical = j === 3 ? (newLeaf ? 2.16 : 1.08) : 1
      blade.scale.set(length * (newLeaf ? 0.45 : 1), length * (vertical + 0.12 * sin(i)), length * (newLeaf ? 1.03 : 1))
      if (j === 0 && (k === 4 || k === 0)) blade.scale.multiplyScalar(k ? 0.54 : 0.77)
      blade.rotation.set(0.24 * cos(i), a, 0.06 * sin(i), 'YXZ')
      const tone = [
        k === 3 ? 0xb4813f : k % 2 ? 0x79552b : 0x614d36,
        k === 0 ? 0x334834 : 0x56672d,
        k % 2 ? 0x607435 : 0x7a9037,
        k % 3 ? 0x7a9037 : 0x72873b,
      ][j]
      blade.material = mat(newLeaf ? 0xa9b67c : tone)
      if (rib) {
        rib.geometry = broad[j][1]
        rib.position.copy(blade.position)
        rib.quaternion.copy(blade.quaternion)
        rib.scale.copy(blade.scale)
        rib.material = mat([0x59462b, 0x8a916a, 0x8a916a, 0xa9b67c][j])
      }
    }
  }
  for (const g of base.children) {
    if (g.userData.crown?.species !== 1 || g.children.length !== 47) continue
    const [e, s] = axes(g)
    if (s > 700) musa(g, e)
  }
  // Knuckled collars left by old fronds follow the real trunk bending
  // from the roots to the crown. Each ridge tapers back into the bark.
  {
    const ring = new T.CylinderGeometry(0.89, 1, 1, 9, 1, true)
    const rnd = random(7356),
      wood = [0x47361f, 0x614d36, 0x53432f, 0x574833]
    const pos = ring.attributes.position
    for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) + 0.094 * cos((i * 4 * PI) / 9))
    ring.computeVertexNormals()
    for (const g of base.children) {
      if (g.userData.crown?.species !== 1) continue
      const [, s] = axes(g)
      if (s < 700) continue
      const stem = g.children[0],
        h = g.userData.crown.height
      const bark = stem.geometry.attributes.position
      const n = bark.count / 54
      for (let i = 1; i < n - 1; i += 2) {
        const t = i / n,
          y = (h + 3) * t - 3
        const p = petiole(g, y)
        const w = bark.getX(54 * i) - p.x + 0.06 + 0.21 * rnd()
        const collar = part(g, ring, wood[Math.floor(rnd() * 4)], p.x, y, p.z, w, 0.65 + 0.86 * rnd(), w)
        collar.rotation.y = PI / 18 + 0.22 * rnd()
      }
    }
  }
  // Omit buried faces and keep a single vertex for each shared corner.
  function sediment(points, indices) {
    const vertices = [],
      source = new Map()
    const remap = indices.map(i => {
      if (!source.has(i)) {
        source.set(i, vertices.length / 3)
        vertices.push(points[3 * i], points[3 * i + 1], points[3 * i + 2])
      }
      return source.get(i)
    })
    const mesh = new T.BufferGeometry()
    mesh.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    mesh.setIndex(remap)
    mesh.computeVertexNormals()
    return mesh
  }
  // Windblown sand advances inland in lobes, isolating low clumps of
  // marram. The raised surface descends below grade along the edge.
  {
    const rnd = random(17587)
    const patches = [
      [184, 1140, 86, 170, 0.208],
      [139, 1200, 110, 93, 0.25],
      [259, 1163, 49, 39, -0.08],
      [-53, 944, 25, 30, 0.4],
      [458, 538, 31, 16, -0.4],
      [339, 675, 32, 12, 0.73],
      [355, 694, 14, 9, -0.35],
    ]
    const metric = (p, x, z) => {
      const [u, v, w, d, k] = p,
        a = x - u,
        b = z - v
      const gap = (a * cos(k) + b * sin(k)) / w,
        deep = (b * cos(k) - a * sin(k)) / d
      return 1 - Math.hypot(gap, deep)
    }
    function flank(x, z) {
      let q = -2
      for (const p of patches) q = Math.max(q, metric(p, x, z))
      return (
        q +
        0.068 * sin(x * 0.103 + sin(z * 0.068)) +
        0.055 * cos(z * 0.14 + x * 0.021) +
        0.085 * sin((z - 0.73 * x) * 0.063)
      )
    }
    const plants = new Set([0x666935, 0x7e8047, 0x545e2e, 0x666932, 0x444e27, 0x565c34])
    for (const m of base.children) {
      if (!m.isMesh || (!m.userData.bush && !plants.has(m.material.color.getHex()))) continue
      const x = (m.position.x - m.position.z) * R,
        z = (m.position.x + m.position.z) * R
      if (Math.max(z - x - 1304, z + x - 746) < 40) continue
      const cove = flank(x, z)
      const dry = (x + z - 1250) / 100
      const east = (x - 820) / 153
      const edge = Math.min(1, dry, east) * 0.57
      const flat = 1 - Math.hypot((x - 470) / 105, (z - 946) / 164)
      const f = Math.max(cove, edge, 0.31 * flat)
      if (f <= 0) continue
      const keep = 1 - 0.88 * Math.min(1, f * (x < 0 ? 1.64 : 3.4))
      m.scale.multiply(vec(keep, keep ** 0.84, keep))
    }
    const points = [],
      indices = []
    for (const [u, v, n, m] of [
      [17, 937, 96, 132],
      [-103, 871, 26, 47],
      [403, 486, 33, 32],
      [277, 614, 36, 45],
    ]) {
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= m; j++) {
          const x = 3.62 * i + u + 0.41 + 1.58 * rnd(),
            z = 3.09 * j + v + 0.34 + 1.25 * rnd()
          const f = flank(x, z)
          const edge = Math.min(1, Math.max(0, (f + 0.07) * 5.6))
          const wind = z - 0.47 * x
          const wave = sin(0.281 * wind + 2.8 * cos(0.097 * x + 0.117 * z) + 2.4 * sin(0.127 * z + 0.068 * x))
          const grain = rnd() + 0.54 * sin(0.34 * x - 0.16 * z)
          const y =
            i === 0 || j === 0 || i === n || j === m ? -1.48 : -1.24 + edge * (3.36 + wave * 0.61 + grain * 0.94)
          const h = points.length / 3,
            c = h - 1,
            b = h - m - 2,
            a = h - m - 1
          points.push(x, y, z)
          if (i && j && Math.max(y, points[a * 3 + 1], points[b * 3 + 1], points[c * 3 + 1]) > -0.41)
            indices.push(a, h, c, a, c, b)
        }
    }
    const sand = sediment(points, indices)
    part(terrain, sand, 0xd4ba7e, 0, -2, 0)
  }
  // Pale seed heads form small bunches at the ends of the finer twigs.
  function blossom(seed) {
    const vertices = [],
      rnd = random(seed)
    for (let i = 0; i < 31; i++) {
      const h = ((i + 0.41) * 1.82) / 31 - 0.86
      const a = 2.399963 * i + rnd() * 0.27
      const size = sqrt(1 - h * h) * (0.69 + 0.26 * rnd())
      const axis = vec(size * cos(a), h, size * sin(a))
      const root = axis.clone().multiplyScalar(0.12)
      triangle(vertices, root, axis, root.clone().add(vec(0.03 * sin(a), 0, -0.03 * cos(a))))
      for (let j = 0; j < 5; j++) {
        const b = a + 2.39996 * j,
          f = 0.062 + 0.041 * rnd()
        const p = axis.clone().add(vec(0.107 * cos(b), rnd() * 0.196 - 0.063, 0.107 * sin(b)))
        const end = p.clone().add(vec(-0.042 * cos(b), f * 0.74, 0.058 * sin(b)))
        const pts = []
        for (let k = 0; k < 3; k++) {
          const angle = b + (k * 2 * PI) / 3
          pts.push(p.clone().add(vec(f * cos(angle), f * (rnd() - 0.55), f * sin(angle))))
        }
        triangle(vertices, axis, pts[0], pts[1])
        for (let k = 0; k < 3; k++) triangle(vertices, pts[k], end, pts[(k + 1) % 3])
      }
    }
    return foliageMesh(vertices)
  }
  // A small tree spreads over several forks. The outer twigs carry
  // separate knots of leaves and irregular clusters of pale seed heads.
  function rosette(arms, count, seed) {
    const vertices = [],
      rnd = random(seed)
    for (let i = 0; i < arms; i++) {
      const a = 2.399963 * i + 0.54 * rnd(),
        r = sqrt((i + 0.33) / arms)
      const tip = vec(r * cos(a), 0.83 * sqrt(1 - r * r) + 0.11 * rnd(), r * sin(a))
      const root = vec(0.05 * cos(a), -0.04, 0.05 * sin(a))
      triangle(vertices, root, tip, root.clone().add(vec(0.038 * sin(a), 0, -0.038 * cos(a))))
      for (let j = 0; j < count; j++) {
        const b = a + j * 2.39 + 0.32 * rnd()
        const p = root.clone().lerp(tip, 0.52 + 0.48 * sqrt(rnd()))
        const f = sqrt(rnd()),
          l = 0.13 + 0.22 * f
        const end = p.clone().add(vec(l * cos(b), 0.14 + 0.24 * sqrt(1 - f * f), l * sin(b)))
        const mid = p.clone().lerp(end, 0.49),
          w = 0.052 + 0.053 * rnd()
        mid.y += 0.051
        const side = vec(w * sin(b), w * (rnd() - 0.5), -w * cos(b))
        triangle(vertices, p, mid.clone().add(side), end)
        triangle(vertices, p, end, mid.clone().sub(side))
      }
    }
    const stride = 3 + 6 * count,
      corners = [0, 1, 2]
    for (let i = 3; i < stride; i += 6) corners.push(i + 1, i + 2, i + 5)
    return foliageMesh(vertices, foliageIndices(vertices.length / 3, stride, corners))
  }
  {
    const tips = rosette(19, 7, 38534),
      blooms = blossom(925)
    const stem = new T.CylinderGeometry(0.42, 0.91, 1, 6)
    const pale = new Set([0xb7bd8e, 0xccc998, 0xe5e5ad])
    for (const g of base.children) {
      if (g.userData.crown?.species !== 2) continue
      const [u] = axes(g)
      if (![235, 286, 712, 1023, 1068, 1261, 1394, 1469].includes(u)) continue
      const white = g.children.length === 41
      const large = u === 1394,
        flower = u === 235 || u === 286
      const span = flower ? 1.69 : large ? 1.23 : u === 712 ? 1.31 : u === 1469 ? 1.26 : 1.08
      const size = flower ? 1.22 : large ? 1.03 : u === 712 ? 1.23 : u === 1469 ? 1.34 : 1.03
      const drift = u === 235 ? 38 : u === 286 ? 10 : 0
      const lean = vec(drift * R, 0, -drift * R).applyAxisAngle(vec(0, 1, 0), -g.rotation.y)
      for (let i = 1; i < g.children.length; i++) {
        const center = g.children[i]
        if (center.geometry !== ball) continue
        const branch = g.children[i - 1],
          leaves = g.children[i + 1]
        const end = center.position.clone()
        const foot = branch.position.clone().sub(vec(0, branch.scale.y * 0.5, 0).applyQuaternion(branch.quaternion))
        const tip = vec(
          end.x * span,
          end.y + sin(i + u * 0.44) * 6.2 + (large ? 0 : u === 235 ? -6 : u === 286 ? -9 : u === 1469 ? -4 : 0),
          end.z * span,
        ).add(lean)
        const axis = tip.clone().sub(foot)
        branch.geometry = stem
        branch.scale.y = axis.length()
        branch.position.copy(foot).lerp(tip, 0.5)
        branch.quaternion.setFromUnitVectors(vec(0, 1, 0), axis.normalize())
        center.position.copy(tip)
        center.scale.multiplyScalar(size * (white ? 0.56 : 0.78))
        leaves.geometry = tips
        leaves.position.add(tip.clone().sub(end))
        leaves.scale.multiply(vec(size, 1.14 * size, size))
        if (white) {
          const calyx = g.children[i + 2]
          if (!pale.has(calyx.material.color.getHex())) continue
          calyx.position.add(tip.clone().sub(end))
          calyx.geometry = blooms
          calyx.scale.multiply(vec(size * 1.13, 2.33 * size, size * 1.13))
          calyx.position.y -= large ? 2 : 0
          if (large) {
            leaves.scale.multiply(vec(1.43, 1.36, 1.43))
            leaves.position.y -= 2
            leaves.geometry = blooms
            leaves.material = mat(i % 3 ? 0xc6b27a : 0xccc998)
            calyx.material = mat(i % 3 ? 0xccc998 : 0xe5e5ad)
          } else {
            calyx.scale.multiply(vec(1.34, u === 235 ? 1 : 0.76, 1.34))
            calyx.material = mat(i % 3 ? 0xccc998 : 0xc6b27a)
            if (i % 5 === 0) leaves.material = mat(0xb7bd8e)
          }
        } else if (u === 712 || u === 1068 || u === 1469) {
          if (u === 1469) {
            leaves.scale.y *= 1.42
            leaves.position.y -= 4
          }
          leaves.material = mat(i % 2 ? 0x4a5429 : u === 712 || (u === 1469 && i > 17) ? 0x7e8047 : 0x666935)
        }
      }
    }
  }
  // Sheltered pockets under older palms support a second tier of
  // broadleaf growth. On exposed sand the same species stay compact.
  {
    const shape = (x, z, u, v, a, b) => {
      const e = (x - u) / a,
        s = (z - v) / b
      return Math.max(0, 1 - e * e - s * s)
    }
    for (const m of base.children) {
      if (!m.userData.bush) continue
      const x = (m.position.x - m.position.z) * R,
        z = (m.position.x + m.position.z) * R
      const along = x + z - 746
      const reef = shape(x, along, 646, 376, 168, 173)
      const belt = shape(x, along, 867, 421, 117, 127)
      const inland = shape(x, z, -737, 1106, 111, 135)
      const f = Math.max(reef, belt, inland)
      if (f < 0.11) continue
      const woody = m.geometry === ball
      const width = 1 + f * (woody ? 0.16 : 0.23)
      m.scale.multiply(vec(width, 1 + 0.63 * f, width))
      const shade = sin(x * 0.057 + z * 0.088) + cos(x * 0.107 - z * 0.072)
      if (f > 0.28 && shade < 1.53) m.material = mat(woody ? 0x413b32 : shade > 0 ? 0x444126 : 0x2d391f)
    }
  }
  // A few thickets run through the lower storey of the wood. Each
  // stool has a short woody fork and many spreading leafy tips.
  {
    const rnd = random(753077),
      growth = rosette(13, 6, 968690)
    const branch = new T.CylinderGeometry(0.42, 0.91, 1, 5, 1)
    const tones = [
      [0x444126, 0x413b32, 0x2d391f, 0x414923],
      [0x384325, 0x4a5429, 0x727d47, 0x666935],
      [0x656532, 0x7e8047, 0x7d7a43, 0x565c34],
    ]
    function twig(a, b, r) {
      const axis = b.clone().sub(a),
        p = a.clone().lerp(b, 0.5)
      const m = part(terrain, branch, 0x53432f, p.x, p.y, p.z, r, axis.length() + 0.46, r)
      m.quaternion.setFromUnitVectors(vec(0, 1, 0), axis.normalize())
    }
    function thicket(x, z, width, height, count, kind) {
      const foot = vec(x, -3.3, z),
        fork = vec(x + width * (rnd() - 0.5) * 0.24, height * 0.29, z + width * (rnd() - 0.5) * 0.24)
      twig(foot, fork, 1 + 0.024 * height)
      for (let j = 0; j < count; j++) {
        const t = (j + 0.21) / count,
          a = 2.399963 * j + 0.38 * rnd()
        const r = width * sqrt(t) * (0.64 + 0.3 * rnd())
        const h = height * (0.84 - 0.29 * t + 0.16 * rnd())
        const tip = vec(x + r * cos(a), h, z + r * sin(a))
        twig(fork, tip, 0.78)
        const w = width * (0.32 + 0.25 * rnd()),
          loft = Math.min(w * 1.14, height * 0.49)
        const tone = tones[kind][Math.floor(rnd() * 4)]
        if (j % 2) {
          const inner = part(
            terrain,
            growth,
            kind === 0 ? 0x2d391f : 0x414923,
            tip.x,
            h - 0.68 * loft,
            tip.z,
            w * 0.86,
            loft * 0.92,
            w * 0.93,
          )
          inner.rotation.y = a + 1.23
        }
        const sprig = part(terrain, growth, tone, tip.x, h - 0.32 * loft, tip.z, w, loft, w)
        sprig.rotation.y = a
      }
    }
    for (const spec of [
      [446, 1153, 39, 39, 21, 0],
      [485, 1153, 22, 18, 8, 1],
      [318, 1046, 33, 56, 18, 2],
      [357, 960, 23, 26, 10, 0],
      [428, 799, 39, 26, 16, 0],
      [395, 836, 24, 18, 9, 1],
      [831, 374, 52, 49, 21, 0],
      [892, 344, 51, 53, 24, 0],
      [942, 353, 34, 41, 12, 1],
      [-855, 877, 28, 47, 10, 1],
      [382, 912, 21, 24, 10, 0],
      [286, 1105, 22, 18, 9, 1],
    ])
      thicket(...spec)
  }
  // Wind-packed ridges are a thin layer of the same soil as the island.
  // Its outer edge tapers below grade well before the active surf.
  {
    const rnd = random(2897893)
    const smooth = (a, b, x) => {
      const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
      return t * t * (3 - 2 * t)
    }
    const salt = (x, y) => {
      const cell = (x, y) => {
        let a = Math.imul(x, 17013) + Math.imul(y, 31717)
        a = Math.imul(a ^ (a >>> 13), 0x51d7348d)
        return ((a ^ (a >>> 16)) >>> 0) / 4294967296
      }
      const i = Math.floor(x),
        j = Math.floor(y),
        u = smooth(i, i + 1, x),
        v = smooth(j, j + 1, y)
      return (
        (1 - v) * (cell(i, j) * (1 - u) + cell(i + 1, j) * u) + v * (cell(i, j + 1) * (1 - u) + cell(i + 1, j + 1) * u)
      )
    }
    function deposit(x, z) {
      const beach = Math.max(
        Math.min((1842 - 1.05 * x - z) * 0.69, (2733 - 1.98 * x - z) * 0.45, (1075 - 0.13 * x - z) * 0.992),
        (1947 - 1.34 * x - z) * 0.598,
      )
      const lagoon = beach - 12 - 26 * smooth(585, 730, x) * (1 - smooth(765, 870, x))
      const bank = x + z + 77 * (salt(x * 0.021, z * 0.024) - 0.5)
      const cover =
        smooth(58, 147, lagoon) *
        smooth(1170, 1260, bank) *
        (1 - smooth(1498, 1580, bank)) *
        smooth(340, 461, x) *
        (1 - smooth(857, 948, x))
      const roll = salt(0.037 * x, 0.043 * z)
      const drift = z - 0.36 * x
      const wave = salt(0.057 * x, 0.123 * drift + 2.6 * roll)
      const crest = 0.96 - 3.13 * Math.abs(wave - 0.57)
      const fine = salt(0.094 * x, 0.123 * z)
      const layers = 1.86 + 1.25 * crest + 0.93 * roll + 0.74 * fine
      return -1.92 + cover * (layers + 0.36)
    }
    const points = [],
      indices = []
    const step = 3.58,
      n = 179,
      m = 148
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const along = i + 0.4 * (rnd() - 0.5)
        const x = 328 + step * along
        const z = 1113 + step * (j + 0.4 * (rnd() - 0.5)) - x
        const y = i === 0 || i === n || j === 0 || j === m ? -1.98 : deposit(x, z)
        const d = points.length / 3,
          c = d - 1,
          b = d - m - 2,
          a = d - m - 1
        points.push(x, y, z)
        if (!i || !j || Math.max(y, points[a * 3 + 1], points[b * 3 + 1], points[c * 3 + 1]) < -0.6) continue
        if ((i + j) % 2) indices.push(a, d, c, a, c, b)
        else indices.push(b, a, d, b, d, c)
      }
    const sand = sediment(points, indices)
    part(terrain, sand, 0x858749, 0, -2, 0).userData.pose = 97
  }
  // A little coral gravel collects in the shelter of the ridges.
  {
    const rnd = random(38776),
      pebble = new T.OctahedronGeometry(1)
    const minerals = [0x987448, 0x444126, 0x614d36, 0xa39e7e, 0xb68e6a, 0xd4ba7e]
    for (const [x, z, r, count] of [
      [844, 672, 36, 13],
      [598, 969, 39, 14],
      [696, 797, 62, 20],
      [910, 567, 37, 8],
      [533, 882, 62, 20],
      [929, 652, 40, 11],
      [233, 1082, 51, 13],
    ]) {
      for (let i = 0; i < count; i++) {
        const a = 2.399963 * i,
          d = r * sqrt(rnd())
        const p = x + cos(a) * d,
          q = z + sin(a) * d
        const radius = 0.49 + 1.49 * rnd() ** 2
        const color = minerals[Math.floor(rnd() * minerals.length)]
        const m = part(terrain, pebble, color, p, -1.38, q, radius * 1.17, 1.49 + radius * 0.47, radius * 0.87)
        m.rotation.set(0.41 * rnd(), a, 0.29 * rnd())
      }
    }
  }
}
