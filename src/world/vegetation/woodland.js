import { crown as leafCrown } from './canopy.js'
// Woodland and the grass below the northern track. A separate seed keeps
// the existing planting order and all other scene details unchanged.
import * as T from 'three'
import { PI, R, S, ball, base, box, cube, ground, group, mat, part, vec } from '../../engine/kit.js'
import { foliageIndices, foliageMesh, shrub } from '../layout.js'
;(() => {
  let seed = 0x75b4093
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pi2 = 2 * PI,
    up = vec(0, 1, 0),
    bark = 0x614d36,
    twig = 0x47361f
  const polar = (a, r, h = 0) => vec(Math.cos(a) * r, h, Math.sin(a) * r)
  const tri = (points, a, b, c) => points.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
  const quad = (p, a, b, c, d) => {
    tri(p, a, b, c)
    tri(p, a, c, d)
  }
  const taperedWood = new T.CylinderGeometry(0.72, 1, 1, 6, 1, true)
  function branch(g, a, b, width) {
    const axis = b.clone().sub(a),
      center = a.clone().lerp(b, 0.5)
    const m = part(g, taperedWood, bark, center.x, center.y, center.z, width, axis.length() + width * 0.42, width)
    m.quaternion.setFromUnitVectors(up, axis.normalize())
  }
  // Twigs are bowed and carry paired, folded leaves. The layer nearest a
  // growing tip is lighter than the old leaves around the branch junctions.
  function spray(count, pairs) {
    const layers = [[], [], [], []]
    for (let i = 0; i < count; i++) {
      const angle = i * 2.39996 + 0.35 * rand(),
        rise = -0.53 + (1.6 * (i + rand())) / count
      const radius = (0.76 + 0.34 * rand()) * Math.sqrt(1 - 0.84 * rise * rise)
      const tip = polar(angle, radius, rise * 0.89),
        side = polar(angle + PI / 2, 1)
      const bend = 0.16 * rand() - 0.08
      const shoot = t =>
        tip
          .clone()
          .multiplyScalar(t)
          .addScaledVector(side, bend * 4 * t * (1 - t))
          .addScaledVector(up, 0.17 * 4 * t * (1 - t))
      let a = shoot(0)
      for (let j = 1; j <= pairs; j++) {
        const t = j / pairs,
          b = shoot(t)
        const wa = a.clone().addScaledVector(side, 0.021 - (0.012 * (j - 1)) / pairs)
        const wb = b.clone().addScaledVector(side, 0.021 - 0.012 * t)
        quad(layers[0], a, wa, wb, b)
        for (const s of [-1, 1]) {
          const root = a.clone().lerp(b, 0.25 + rand() * 0.65)
          const heading = angle + s * (0.41 + rand() * 0.94)
          const length = 0.13 + rand() * 0.2
          const edge = polar(heading + PI / 2, 0.048 + rand() * 0.056)
          const incline = (rand() > 0.43 ? 1 : -1) * (0.093 + 0.22 * rand())
          const end = root.clone().add(polar(heading, length, incline + 0.055 * rise))
          const middle = root.clone().lerp(end, 0.43 + rand() * 0.17)
          const left = middle.clone().add(edge),
            right = middle.clone().sub(edge)
          left.y -= 0.036 + rand() * 0.035
          right.y += rand() * 0.049 - 0.029
          const exposure = 0.34 * rise + 0.56 * t + 0.5 * rand()
          const leaves = layers[exposure > 0.99 ? 3 : exposure > 0.58 ? 2 : 1]
          tri(leaves, root, left, end)
          tri(leaves, root, end, right)
        }
        a = b
      }
    }
    return layers.map(points => foliageMesh(points))
  }
  const full = spray(14, 7),
    light = spray(11, 5)
  const palettes = [
    [twig, 0x242c18, 0x2d391f, 0x454e26],
    [twig, 0x262b17, 0x394224, 0x5b6926],
    [twig, 0x242c18, 0x3b471f, 0x647530],
    [twig, 0x384325, 0x565c34, 0x727d47],
  ]
  function leaves(g, tip, w, h, palette, form) {
    const rotation = new T.Euler(0.24 * rand() - 0.12, pi2 * rand(), 0.32 * rand() - 0.16, 'YXZ')
    for (let i = 0; i < form.length; i++) {
      const m = part(g, form[i], palettes[palette][i], tip.x, tip.y, tip.z, w, h, w)
      m.rotation.copy(rotation)
    }
  }
  // A few new shoots emerge above older, darker leaf clusters. Their
  // shorter, less folded blades catch the low light along their ridges.
  function shootTips() {
    const blades = []
    for (let i = 0; i < 32; i++) {
      const a = i * 2.39996,
        r = 0.26 + 0.67 * rand(),
        h = 0.31 + 0.55 * rand()
      const stem = polar(a, 0.78 * r, h * 0.81)
      const root = polar(a, r * 0.1, h * 0.16)
      const ax = polar(a + PI / 2, 0.014)
      tri(blades, root, stem, root.clone().add(ax))
      for (let j = 0; j < 4; j++) {
        const angle = a + (j % 2 ? 1 : -1) * (0.5 + rand() * 0.81)
        const b = root.clone().lerp(stem, 0.65 + rand() * 0.35)
        const end = b.clone().add(polar(angle, 0.19 + 0.3 * rand(), 0.07 + 0.19 * rand()))
        const mid = b.clone().lerp(end, 0.5)
        const rim = polar(angle + PI / 2, 0.055 + 0.05 * rand())
        tri(blades, b, mid.clone().add(rim), end)
        tri(blades, b, end, mid.clone().sub(rim).addScaledVector(up, -0.046))
      }
    }
    return foliageMesh(blades)
  }
  const canopySeed = seed,
    newborn = shootTips()
  seed = canopySeed
  // The bark and the sparse outside sprays are built around the existing
  // limb tips. Keep the original groups and their planting points so
  // the same height profiles carry through all three lighting passes.
  // Parameters are leaf palette, height, spread and windward lean.
  const stand = new Map([
    [-12, [2, 0.99, 1, 1]],
    [48, [1, 0.97, 1, 6]],
    [98, [0, 0.945, 1.05, 15]],
    [136, [2, 0.92, 1.01, 23]],
    [173, [0, 0.92, 1, 21]],
    [211, [0, 0.82, 1, 44]],
    [239, [0, 0.94, 1, 15]],
    [269, [2, 0.95, 1.07, 13]],
    [309, [3, 0.84, 0.83, 41]],
    [368, [0, 1.01, 1.04, 0]],
    [429, [2, 1.025, 1.06, 1]],
  ])
  function broadleaf(g, u) {
    const [palette, height, spread, lean] = stand.get(u)
    const drift = vec(0.52 * lean, 0, 0.84 * lean).applyQuaternion(g.quaternion.clone().invert())
    // Crosswind sculpts the exposed outer crowns. Resolve it in the local
    // frame so branch joints, leaf clusters and the crown cores stay together.
    const wind = vec(-0.71, 0, 0.71).applyQuaternion(g.quaternion.clone().invert())
    const dense = u >= 173 && u < 429
    const original = g.children.filter(m => m.geometry === ball)
    const covers = original.map(m => g.children[g.children.indexOf(m) + 1])
    const top = g.children[0].position
      .clone()
      .multiplyScalar(2)
      .add(vec(0, 3, 0))
    top.y *= height
    top.add(drift)
    const sway = polar(rand() * pi2, 2.1 + rand() * 2.9)
    const bole = t =>
      top
        .clone()
        .multiplyScalar(t)
        .addScaledVector(sway, t * (1 - t) * 4)
        .addScaledVector(up, -3.6 * (1 - t))
    g.clear()
    for (let i = 0; i < 6; i++) branch(g, bole(i / 6), bole((i + 1) / 6), 2.61 - 0.23 * i)
    for (let i = 0; i < 5; i++) branch(g, polar(i * 2.4, 4 + 4 * rand(), -3.5), bole(0.12 + rand() * 0.09), 1.27)
    for (let i = 0; i < original.length; i++) {
      const old = original[i],
        tip = old.position,
        w = (old.scale.x / 0.84) * spread
      const cover = covers[i]
      tip.multiply(vec(spread, height, spread)).addScaledVector(drift, tip.y / top.y)
      // Competing stems spread across the gaps between neighbouring crowns.
      if (u === 269) {
        const lateral = tip.dot(wind)
        tip.y += 0.287 * lateral
        tip.addScaledVector(wind, Math.max(0, lateral) * 0.12)
        if (i === 9) tip.addScaledVector(wind, -2.8)
        if (i === 11) tip.y -= 4.2
        if (i === 12) tip.y += 0.9
      }
      if (u === 211 && i === 11) tip.y += 7.2
      if (u === 173) {
        tip.y -= 0.19 * Math.max(0, -tip.dot(wind))
        if (i === 11) tip.y += 3.1
      }
      old.scale.multiplyScalar(spread * (dense ? 0.96 : 0.81))
      cover.scale.multiplyScalar(spread)
      cover.position.copy(tip)
      cover.position.y -= w * 0.16
      const root = bole(0.35 + (0.48 * i) / original.length)
      const joint = root
        .clone()
        .lerp(tip, 0.57)
        .add(polar(pi2 * rand(), w * 0.16, w * (rand() - 0.5) * 0.37))
      branch(g, root, joint, 1.13)
      branch(g, joint, tip, 0.87)
      if (!dense) old.material = mat(u === -12 ? 0x262b17 : u === 48 ? 0x20321e : 0x242c18)
      if (u === 309) {
        old.material = mat(0x727d47)
        cover.material = mat(i % 3 ? 0x808953 : 0x565c34)
      }
      g.add(old)
      if (dense) g.add(cover)
      const outside = tip.clone().addScaledVector(up, w * 0.09)
      leaves(g, outside, w * 1.03, w * 0.94, i < 5 && u !== 309 ? 0 : palette, full)
      if (i >= 8 && palette !== 0 && palette !== 3 && i % 3 !== 0 && u !== 269) {
        const p = tip.clone().add(polar(i * 2.4, 0.42 * w, 0.56 * w))
        part(g, newborn, i % 3 ? 0x647530 : 0x454e26, p.x, p.y, p.z, w * 0.42, w * 0.59, w * 0.47).rotation.y = i * 2.4
      }
    }
    if (u < 300)
      for (let i = 0; i < 5; i++) {
        const a = (pi2 * (i + 0.33 * rand())) / 5,
          w = 12 + 9 * rand()
        const root = bole(0.18 + rand() * 0.31)
        const tip = root.clone().add(polar(a, w, 6 + rand() * 14))
        branch(g, root, tip, 0.9)
        leaves(g, tip, w, 0.94 * w, 0, light)
      }
  }
  // The meadow has a fine comb of flexible blades in the hollows. Curled
  // blade tips break up the highlights on the sunny side of each tuft.
  function meadow() {
    const blades = []
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        r = Math.sqrt(rand()),
        side = polar(a + PI / 2, 0.066 + 0.082 * rand())
      const h = (0.69 + 0.66 * rand()) * (1.12 - 0.54 * r)
      const foot = polar(a, 0.39 * r),
        joint = polar(a, 0.52 * r, h * 0.81)
      const end = polar(a, r, h).add(vec(0.27, 0, 0.1))
      quad(blades, foot, foot.clone().add(side), joint.clone().add(side), joint)
      tri(blades, joint, joint.clone().add(side), end)
    }
    return foliageMesh(blades, foliageIndices(blades.length / 3, 9, [0, 1, 8]))
  }
  const turf = meadow()
  seed = 156530365
  const hedge = new Set([0x262b17, 0x353a1e, 0x464a26, 0x4f5529])
  const grass = new Set([0x666935, 0x7e8047, 0x545e2e, 0x666932, 0x444e27])
  const bush = new Set([0x414923, 0x4a5429, 0x2d391f, 0x384325])
  const hay = [0x545e2e, 0x444e27, 0x666932, 0x565c34]
  // The trunk and nine leaf bases are followed by blade/rib pairs,
  // then the lower skirt. Scale both halves of each pair together.
  function palm(m, u) {
    if (u === 18) {
      // Plant the courtyard palm inside the open bed. Shorten only its
      // bole so the fronds and the dry skirt retain their natural shape.
      const crown = m.userData.crown,
        drop = crown.height - 133
      m.position.copy(ground(u, 462))
      m.children[0].scale.y *= 133 / crown.height
      for (const crownPart of m.children.slice(1)) crownPart.position.y -= drop
      crown.height = 133
      m.scale.y = 1.069
      m.children[0].material = mat(0x47361f)
      m.children[0].scale.x = 0.91
      for (let j = 24; j < 60; j += 2) {
        const leaf = m.children[j],
          rib = m.children[j + 1]
        leaf.scale.y *= 1.33
        leaf.scale.z *= 1.24
        leaf.rotation.z += 0.09 * Math.sin(j * 0.71)
        rib.quaternion.copy(leaf.quaternion)
        rib.scale.copy(leaf.scale)
        if (j >= 44) rib.material = mat(0x8a916a)
        leaf.material = mat(j < 48 ? 0x20321e : 0x384325)
      }
      // Old outer leaves form a dry, drooping skirt below the green fronds.
      for (const [i, leaf] of m.children.slice(72).entries()) {
        const lower = leaf.clone()
        lower.material = mat(i % 2 ? 0x59462b : 0x20321e)
        lower.scale.multiply(vec(0.87, 1.67, 1.24))
        lower.rotation.y += 0.75
        lower.rotation.z -= 0.32
        lower.position.y -= 8
        m.add(lower)
      }
    } else if (u === 75) {
      for (const leaf of m.children.slice(10)) leaf.scale.multiplyScalar(0.71)
      m.scale.z = 0.92
    } else if (u === 234) {
      m.children[0].scale.x = 1.05
    } else if (u === 846) {
      for (const blade of m.children.slice(10)) {
        if (vec(1, 0, 0).applyQuaternion(blade.quaternion).x > 0.14) blade.scale.multiplyScalar(0.77)
      }
    } else if (u === 464) {
      for (let j = 10; j < 42; j += 2) {
        const blade = m.children[j],
          rib = m.children[j + 1]
        blade.scale.multiply(vec(j < 20 ? 1.26 : 1.13, j >= 32 ? 1.42 : 1.1, 0.76))
        rib.scale.copy(blade.scale)
        blade.material = mat(j < 32 ? 0x2d391f : 0x465a2b)
      }
      m.scale.y = 1.075
    }
  }
  for (const m of base.children) {
    const p = m.position,
      u = 1024 + (p.x - p.z) * R,
      v = 576 + (p.x + p.z) * R * S
    if (m.userData.crown?.species === 3 && stand.has(Math.round(u))) {
      broadleaf(m, Math.round(u))
      continue
    }
    if (m.userData.crown?.species === 1) {
      palm(m, Math.round(u))
      continue
    }
    if (!m.isMesh || u > 956 || u < -40 || v > Math.max(153, 409 - 0.51 * u)) continue
    const code = m.material.color.getHex()
    if (hedge.has(code) && m.geometry === shrub) {
      m.scale.y *= 0.62 + 0.78 * Math.sin(u * 0.055) ** 2
      if (u < 160) m.material = mat(0x242c18)
    } else if (bush.has(code) && (m.geometry === shrub || m.geometry === ball)) {
      const r =
        u < 82 && v > 103 && v < 187 - 0.55 * u ? 0.28 : u < 343 && v > 86 ? 0.53 : u < 210 && v < 78 ? 0.78 : 0.97
      m.scale.multiply(vec(r * 1.1, r * 0.73, r))
      if (m.geometry === shrub && v > 87) {
        const c = hay[Math.floor(4 * rand())]
        m.material = mat(u > 78 && u < 145 && v > 114 && v < 222 ? 0x384325 : c)
      }
    } else if (grass.has(code) && m.position.y === -2) {
      if (v > 65) m.geometry = turf
      m.scale.multiply(vec(1, 0.79, 0.96))
      m.material = mat(hay[Math.floor(4 * rand())])
    }
  }
  seed = 92214
  for (let i = 0; i < 510; i++) {
    const u = rand() * 454,
      v = 12 + rand() * (309 - 0.38 * u)
    if (Math.abs(v - 76 - 0.00011 * (u - 390) ** 2) < 17) continue
    const p = ground(u, v),
      r = 2 + 5 * rand()
    const color = rand() < 0.16 ? 0x7e8047 : hay[Math.floor(rand() * 4)]
    part(base, turf, color, p.x, -2, p.z, r, r * (0.66 + 0.77 * rand()), r).rotation.y = rand() * pi2
  }
  // The wind bends the longer grass in the sunny break along the lane.
  seed = 132001
  for (const [x, z, rx, rz, n] of [
    [148, 38, 77, 24, 136],
    [211, 28, 58, 22, 86],
    [180, 132, 48, 20, 70],
  ]) {
    for (let i = 0; i < n; i++) {
      const a = rand() * pi2,
        r = Math.sqrt(rand())
      const u = x + Math.cos(a) * rx * r,
        v = z + Math.sin(a) * rz * r
      if (Math.abs(v - 76 - 0.00011 * (u - 390) ** 2) < 16) continue
      const p = ground(u, v),
        scale = 5 + rand() * 6
      part(
        base,
        turf,
        [0x666935, 0x6d6f49, 0x7e8047, 0x565c34][i % 4],
        p.x,
        -2,
        p.z,
        scale,
        0.91 * scale,
        scale,
      ).rotation.y = 0.8 + 1.6 * rand()
    }
  }
  // The taller stand behind the lane shades the red earth in the low sun.
  function shelter(u, v, h, w, lean) {
    const g = group(u, v, PI / 4)
    const drift = 4 * rand() - 2
    const axis = t => vec(lean * t + drift * 4 * t * (1 - t), h * t - 4 * (1 - t), 2 * t)
    for (let i = 0; i < 5; i++) branch(g, axis(i / 5), axis((i + 1) / 5), Math.min(3.55, h * 0.033) * (1 - i * 0.11))
    for (let i = 0; i < 10; i++) {
      const k = i / 10,
        a = 2.4 * i + rand() * 0.64
      const root = axis(0.23 + 0.52 * k)
      const tip = axis(0.48 + 0.48 * k).add(polar(a, w * (0.48 + 0.38 * rand()) * (1 - 0.52 * k)))
      const radius = w * (0.46 + 0.22 * rand())
      branch(g, root, tip, 1.26)
      leafCrown(g, 0x242c18, tip.x, tip.y, tip.z, radius * 0.7, radius * 0.56, radius * 0.68)
      leaves(g, tip, radius, radius * 0.88, 1, light)
    }
  }
  seed = 64533
  for (const spec of [
    [13, 52, 86, 33, 7],
    [37, 47, 93, 30, 9],
    [53, 44, 72, 29, -6],
    [300, 28, 127, 33, -7],
    [782, 21, 92, 34, 4],
    [807, 16, 96, 32, 5],
    [746, -6, 173, 23, 1],
    [188, -18, 184, 22, -4],
  ])
    shelter(...spec)
  seed = 8357
  for (const spec of [
    [119, 231, 53, 25, 4],
    [206, 249, 51, 23, -3],
    [72, 264, 52, 22, 4],
    [87, 324, 53, 23, 2],
  ]) {
    shelter(...spec)
  }
  // Lower growth shades the roots of the banana and the shade tree.
  seed = 2218
  for (const [u, v, w, h] of [
    [406, 244, 11, 19],
    [410, 255, 16, 22],
    [422, 254, 12, 17],
    [421, 267, 19, 21],
    [426, 272, 18, 10],
    [413, 276, 12, 17],
    [431, 277, 9, 13],
    [451, 263, 7, 9],
  ]) {
    const origin = ground(u, v)
    origin.y = 0.21 * h
    leaves(base, origin, w, h, 0, light)
    const tip = origin.clone().add(polar(rand() * pi2, 0.38 * w, 0.4 * h))
    branch(base, ground(u, v).setY(-2.8), tip, 0.76)
    leaves(base, tip, w * 0.73, h * 0.78, 1, light)
  }
  // A planting pocket occupies the outer corner of the paved yard. End
  // the paving and its gravel bed at the same joints, exposing real soil.
  function palmBed() {
    const yard = base.children.find(g => g.children.some(m => m.userData.pose === 90))
    if (!yard) return
    const pavers = yard.children.filter(m => m.userData.pose === 90)
    const bed = yard.children.find(m => m.geometry === cube && !m.userData.pose)
    if (!bed || pavers.length !== 84) return
    // End the bed two columns in from the left and three rows from the back.
    const col = pavers[24],
      row = pavers[9]
    const xCut = col.position.x - col.scale.x * 0.5 - 0.375
    const zCut = row.position.z - row.scale.z * 0.5 - 0.375
    for (const p of pavers) if (p.position.x < xCut && p.position.z > zCut) yard.remove(p)
    const left = bed.position.x - bed.scale.x * 0.5,
      right = left + bed.scale.x
    const front = bed.position.z - bed.scale.z * 0.5,
      back = front + bed.scale.z
    bed.position.x = (xCut + right) * 0.5
    bed.scale.x = right - xCut
    box(
      yard,
      bed.material,
      (left + xCut) * 0.5,
      bed.position.y,
      (front + zCut) * 0.5,
      xCut - left,
      bed.scale.y,
      zCut - front,
    )
    seed = 2295
    for (let i = 0; i < 242; i++) {
      const x = left + rand() * (xCut - left - 4),
        z = zCut + 4 + rand() * (back - zCut - 4)
      const r = 3 + rand() * 9
      part(yard, turf, i % 4 ? 0x444e27 : 0x666935, x, -2, z, r, r * (0.39 + 0.32 * rand()), r).rotation.y =
        rand() * pi2
    }
    for (const [u, v] of [
      [-12, 448],
      [3, 437],
      [26, 449],
      [0, 467],
      [7, 420],
      [-14, 403],
    ]) {
      const p = ground(u, v)
      const tip = p.clone().setY(7)
      branch(base, p.clone().setY(-3), tip, 0.91)
      leaves(base, tip, 23, 29, 0, light)
    }
  }
  palmBed()
  // The oil pad replaces the hedge. This pass has its own seed.
  const oil = base.getObjectByName('科技钻油井')
  if (oil) {
    for (const plant of [...base.children]) {
      if (!plant.isMesh || !grass.has(plant.material.color.getHex())) continue
      const { x, z } = plant.position
      if (Math.abs(x - oil.position.x) < 79 && Math.abs(z - oil.position.z) < 79) base.remove(plant)
    }
  }
  // A low hedge between aprons. Keep the roots clear of the steps,
  // with young shoots on the sunny side of the planting bed.
  if (!oil) {
    const saved = seed
    seed = 41773
    for (const [u, v, w, h, young] of [
      [535, 57, 9, 21, true],
      [543, 66, 12, 17, true],
      [551, 74, 11, 11, true],
      [566, 64, 15, 16, false],
      [577, 69, 14, 17, false],
      [592, 70, 13, 16, false],
    ]) {
      const root = ground(u - v, (u + v) * 0.5).setY(-2.2)
      for (let j = 0; j < 4; j++) {
        const angle = j * 2.39 + 0.65 * rand()
        const tip = root.clone().add(polar(angle, w * (0.28 + rand() * 0.45), h * (0.34 + 0.42 * rand())))
        branch(base, root, tip, 0.45)
        leaves(base, tip, w * 0.73, h * 0.6, young ? 3 : 0, light)
        if (young) part(base, newborn, 0x727d47, tip.x, tip.y, tip.z, w * 0.75, h * 0.44, w * 0.74).rotation.y = angle
      }
    }
    seed = saved
  }
  // A shallow crown, raised shoulders and compacted wheel beds on the
  // laterite track. Every adjacent cross-section shares its boundary.
  const shale = new T.OctahedronGeometry(1)
  const track = u => 76 + 0.000087 * (u - 390) ** 2 + 0.001065 * Math.max(0, u - 704) ** 2
  function laterite() {
    seed = 27353
    const bands = [[], [], [], [], []],
      colors = [0xb68e6a, 0xbc9577, 0xc29d7e, 0xcea88f, 0x805b43]
    const intervals = [-19, -14, -11.5, -10.3, -6.8, -5, 0, 5, 6.8, 10.3, 11.5, 14, 19]
    const heights = [-2.8, -1.34, -0.81, -1.29, -1.31, -0.85, -0.54, -0.84, -1.32, -1.29, -0.83, -1.33, -2.8]
    let last
    for (let i = 0; i < 384; i++) {
      const u = i * 2.35 + 78
      const c = track(u) + 1.2 * Math.sin(0.033 * u) + 0.62 * Math.sin(0.078 * u)
      const bend = Math.max(0, Math.min(1, (u - 697) / 142))
      const r = 0.87 + 0.082 * Math.sin(u * 0.053) + 0.069 * rand() + 0.72 * bend
      const fade = Math.max(0, Math.min(1, (u - 93) / 55, (974 - u) / 43))
      const mid = Math.max(0, Math.min(1, (u - 177) / 61, (781 - u) / 120))
      const patch = 0.5 + 0.24 * Math.cos(u * 0.17) + 0.18 * Math.sin(u * 0.083)
      const row = intervals.map((t, j) => {
        const y = c + t * (r + (t < 0 ? 0.42 * bend : 0)) + (rand() - 0.5) * (Math.abs(t) > 13 ? 4.7 : 1.04)
        const p = ground(u, y)
        const trench = j === 3 || j === 4 || j === 8 || j === 9
        const wear = mid * (trench ? 0.92 + 0.84 * patch : 1.42 + patch * 0.82)
        p.y = -2.68 + (2.68 + heights[j] + 0.49 * (rand() - 0.5) - wear) * fade
        return p
      })
      if (last)
        for (let j = 0; j < row.length - 1; j++) {
          const rut = j === 3 || j === 8
          const groove = u + 6 * Math.cos(u * 0.78 + j) > 800 && u + 5 * Math.sin(u * 0.39 + j) < 941 ? 4 : 0
          const code = rut ? groove : Math.abs(j - 5.5) > 4 ? 1 : u > 841 ? 3 : 2
          quad(bands[code], last[j], last[j + 1], row[j + 1], row[j])
        }
      last = row
    }
    for (let i = 0; i < bands.length; i++) part(base, foliageMesh(bands[i]), colors[i], 0, 0, 0)
    seed = 51318
    for (let i = 0; i < 348; i++) {
      const u = i < 93 ? rand() * 740 + 42 : 736 + 226 * rand()
      const side = rand() < 0.5 ? 1 : -1
      const spread = 0.87 + 0.78 * Math.max(0, Math.min(1, (u - 697) / 142))
      const offset = rand() < 0.6 ? 9 + (rand() - 0.5) * 8 : rand() * 16
      const z = track(u) + side * spread * offset
      const p = ground(u, z)
      const r = 0.7 + 1.46 * rand() ** 2
      const tint = colors[Math.floor(rand() * 5)]
      part(base, shale, tint, p.x, -1.65, p.z, r * (1.46 + rand()), 0.79 + r * 0.58, r * 0.94).rotation.y = rand() * pi2
    }
  }
  laterite()
  // The concrete service apron reaches the dirt track behind the refinery.
  // The northern edge of this extension is broken by clumps of dry grass.
  function turnIn() {
    const start = 426,
      end = 481,
      front = -265,
      back = 26
    for (const plant of [...base.children]) {
      if (!plant.isMesh) continue
      const planted = grass.has(plant.material.color.getHex()) || plant.geometry === turf || plant.geometry === shrub
      if (!planted && !(plant.geometry === ball && bush.has(plant.material.color.getHex()))) continue
      const x = plant.position.x * R + 1088,
        z = plant.position.z * R + 64
      if (x > start + 3 && x < end && z > front + 4 && z < back && plant.position.y <= 0) base.remove(plant)
    }
    const p = ground((start + end - front - back) * 0.5, (start + end + front + back) * 0.25)
    box(base, 0x695f50, p.x, -1, p.z, (end - start) / R, 2, (back - front) / R)
    const w = (end - start) / R / 2,
      h = (back - front) / R / 8
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 2; j++) {
        const x = p.x + (j - 0.5) * w,
          z = p.z + (i - 3.5) * h
        const slab = box(base, (i * 3 + j) % 5 < 2 ? 0xd9ccb7 : 0xe9d9c4, x, 0.11, z, w - 0.65, 0.71, h - 0.62)
        slab.userData.pose = 91
      }
    seed = 3319
    for (let i = 0; i < 142; i++) {
      const u = 660 + rand() * 96,
        v = u * 0.5 - 265 + rand() * 10 - 8
      const p = ground(u, v)
      const size = 2 + rand() * 6
      if (rand() > 0.36) {
        part(base, turf, hay[i % 4], p.x, -2, p.z, size, 0.74 * size, size).rotation.y = rand() * pi2
      } else {
        part(base, shale, 0xb68e6a, p.x, -0.82, p.z, size * 0.51, 0.8 + rand() * 1.7, size * 0.64).rotation.y =
          pi2 * rand()
      }
    }
  }
  turnIn()
  // Sedge tussocks trace the drier bank around the bend and break into
  // isolated pale tips where the sand becomes too loose for shrubs.
  function bank() {
    seed = 52215
    const colors = [0x6d6f49, 0x7e8047, 0x666935, 0x7e8047]
    for (const [x, z, r, n] of [
      [789, 31, 34, 52],
      [816, 43, 22, 37],
      [862, 71, 14, 18],
      [892, 91, 32, 42],
      [924, 99, 20, 37],
      [939, 7, 26, 37],
      [972, 21, 26, 41],
    ]) {
      for (let i = 0; i < n; i++) {
        const a = pi2 * rand(),
          l = r * Math.sqrt(rand())
        const u = x + l * Math.cos(a),
          v = z + l * 0.53 * Math.sin(a)
        if (v > track(u) - 20) continue
        const p = ground(u, v),
          h = 2.7 + rand() * 6.6
        part(base, turf, colors[i % 4], p.x, -2, p.z, h, h * (0.72 + rand() * 0.45), h).rotation.y = rand() * pi2
      }
    }
  }
  bank()
  // Windblown sand builds low ridges between breaks in the meadow. The
  // perimeter undulates and sinks through the existing turf.
  function dune(u, v, w, d, skew, elevation) {
    const points = []
    const middle = ground(u, v)
    middle.y = elevation
    let previous
    const rim = Array.from({ length: 34 }, () => 0.83 + 0.34 * rand())
    for (let i = 1; i <= 5; i++) {
      const k = i / 5,
        ring = []
      for (let j = 0; j < rim.length; j++) {
        const a = (pi2 * j) / rim.length,
          t = k * (1 + (rim[j] - 1) * k)
        const x = w * t * Math.cos(a)
        const p = ground(u + x, v + d * t * Math.sin(a) - skew * x)
        p.y = elevation - (elevation + 2.7) * k ** 3 + 0.31 * rand() - 0.15
        ring.push(p)
      }
      for (let j = 0; j < ring.length; j++) {
        const l = (j + 1) % ring.length
        if (previous) quad(points, previous[j], ring[j], ring[l], previous[l])
        else tri(points, middle, ring[j], ring[l])
      }
      previous = ring
    }
    part(base, foliageMesh(points), 0xc29e71, 0, 0, 0)
  }
  seed = 221882
  dune(-11, 155, 83, 41, 0.26, -0.04)
  dune(47, 136, 51, 13, 0.29, -0.61)
  // Marram and loose stones break up the grass / dune boundary on the
  // west end of the lane, beyond the barracks.
  seed = 132996
  for (let i = 0; i < 273; i++) {
    const a = pi2 * rand(),
      s = 0.5 + 0.68 * rand()
    const u = -14 + 81 * s * Math.cos(a),
      v = 154 + 37 * s * Math.sin(a) - 0.26 * (u + 11)
    if ((u > 2 && v < 152) || v < track(u) + 9) continue
    const p = ground(u, v),
      r = 2 + 5 * rand()
    const tint = [0x414923, 0x4a5429, 0x545e2e, 0x666935, 0x6d6f49][i % 5]
    part(base, turf, tint, p.x, -2, p.z, r, 0.86 * r, r).rotation.y = a
    if (i % 7 === 0) part(base, shale, 0x867a6b, p.x, -1.2, p.z, r * 0.82, 1.84, 0.53 * r).rotation.y = a
  }
  // Where the turn is tightest, the tyres squeeze wet clay up along the
  // tread blocks. The exposed edges of those low crests dry first.
  function roughTrack() {
    const clay = []
    for (const [x, n, side] of [
      [841, 16, 1],
      [884, 16, 1],
      [918, 9, 1],
      [849, 14, -1],
      [893, 16, -1],
      [914, 11, -1],
    ]) {
      for (let i = 0; i < n; i++) {
        const u = x + i * 2.35
        const nudge = 0.61 * Math.sin(u * 0.081) + 1.2 * Math.sin(u * 0.033)
        const v = track(u) + nudge + side * (side > 0 ? 14.1 : 17.2)
        if (rand() < 0.21) continue
        for (const s of [-1, 1]) {
          const a = ground(u, v),
            b = ground(u + 0.47 - s * 1.6, v + s * 1.64)
          a.y = -0.61 + 0.28 * rand()
          b.y = -0.68 + 0.26 * rand()
          const c = ground(u - 0.91, v),
            e = ground(u - 0.57 - s * 1.6, v + s * 1.64)
          c.y = -1.52
          e.y = -1.57
          // Both edges sink into the compressed road surface.
          const right = ground(u + 0.86, v),
            far = ground(u + 1.3 - s * 1.6, v + s * 1.64)
          right.y = far.y = -1.95
          quad(clay, a, b, e, c)
          quad(clay, a, right, far, b)
          tri(clay, a, c, right)
          tri(clay, b, far, e)
        }
      }
    }
    part(base, foliageMesh(clay), 0xc29d7e, 0, 0, 0)
  }
  roughTrack()
})()
