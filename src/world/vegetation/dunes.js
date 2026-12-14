// The dunes have three layers of growth: low salt grasses, a broken belt
// of woody shrubs and taller shade trees. Leaves and branch ends are real
// geometry, with coarser inner crowns to keep shadows reasonably cheap.
import { R, ball, base, ground, part, vec } from '../../engine/kit.js'
import { foliageIndices, foliageMesh, shrub } from '../layout.js'
{
  let state = 17372
  const sample = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  function foliage(arms, density) {
    const vertices = []
    for (let i = 0; i < arms; i++) {
      const a = 2.399963 * i + sample() * 0.36
      const c = Math.cos(a),
        s = Math.sin(a),
        distance = Math.sqrt((i + 0.4) / arms)
      const tipY = Math.sqrt(1 - distance * distance) * (0.53 + 0.37 * sample()) + 0.15 * sample()
      const end = vec(distance * c, tipY, distance * s)
      const root = end.clone().multiplyScalar(0.42)
      root.y -= 0.11
      vertices.push(root.x, root.y, root.z, end.x, end.y, end.z, root.x + 0.038 * s, root.y, root.z - 0.038 * c)
      for (let j = 0; j < density; j++) {
        const t = 0.43 + 0.53 * sample(),
          x = root.clone().lerp(end, t)
        const b = a + (sample() - 0.5) * 3.2
        const l = 0.14 + sample() * 0.23,
          w = 0.024 + sample() * 0.049
        const out = vec(l * Math.cos(b), 0.04 + 0.26 * sample(), l * Math.sin(b))
        const y = x.clone().addScaledVector(out, 0.55)
        y.y += sample() * 0.093
        const side = vec(w * Math.sin(b), w * (sample() - 0.5), -w * Math.cos(b))
        const left = y.clone().add(side),
          right = y.clone().sub(side),
          top = x.clone().add(out)
        vertices.push(
          ...x.toArray(),
          ...left.toArray(),
          ...top.toArray(),
          ...x.toArray(),
          ...top.toArray(),
          ...right.toArray(),
        )
      }
    }
    const stride = 3 + 6 * density,
      corners = [0, 1, 2]
    for (let i = 3; i < stride; i += 6) corners.push(i + 1, i + 2, i + 5)
    return foliageMesh(vertices, foliageIndices(vertices.length / 3, stride, corners))
  }
  const shade = foliage(38, 4),
    bloom = foliage(46, 5),
    low = foliage(31, 4)
  const leaves = new Set([0x414923, 0x4a5429, 0x2d391f, 0x384325])
  const axes = m => [1024 + R * (m.position.x - m.position.z), 576 + 0.5 * R * (m.position.x + m.position.z)]
  for (const m of [...base.children]) {
    const [u, v] = axes(m)
    if (v < 474) continue
    if (m.isMesh && leaves.has(m.material.color.getHex())) {
      const high = u > 1240
      if (m.geometry === shrub) {
        m.geometry = low
        m.scale.y *= high ? 0.96 : 0.92
        m.scale.x *= 1.24
        m.scale.z *= 1.24
      } else if (m.geometry === ball) m.scale.multiplyScalar(high ? 0.88 : 0.93)
    }
    if (m.userData.crown?.species === 2) {
      for (const a of m.children) {
        if (a.geometry === ball) a.scale.multiplyScalar(0.83)
        else if (a.geometry === shrub) {
          a.geometry = leaves.has(a.material.color.getHex()) ? shade : bloom
          a.scale.x *= 1.14
          a.scale.z *= 1.14
        }
      }
    }
    if (m.userData.crown?.species === 1) {
      // The mature palms have flatter, wider skirts than young plants.
      const banana = Math.abs(u - 1320) < 2 || Math.abs(u - 1980) < 2
      if (!banana) {
        for (const a of m.children) {
          if (a.geometry === ball || a.scale.x < 9) continue
          // Keep the paired midrib aligned while varying the pitch and
          // curvature of the individual leaves of mature crowns.
          const r = Math.sin(u * 0.39 + 11 * a.rotation.y),
            t = Math.cos(v * 0.16 + 6 * a.rotation.y)
          a.rotation.z += 0.054 * r
          a.rotation.x += 0.052 * t
          a.scale.x *= 1 + 0.071 * r
          a.scale.y *= 1 + 0.088 * t
          a.scale.z *= 0.92 + 0.045 * t
          if (a.position.y < m.userData.crown.height + 1) a.scale.y *= 0.82
          if (a.position.y < m.userData.crown.height - 2) a.scale.x *= 0.88
          if (Math.abs(u - 1602) < 2 || Math.abs(u - 1874) < 2 || Math.abs(u - 387) < 2) a.scale.x *= 1.09
        }
      }
    }
  }
  // Small clumps along the edge where the ground falls away, leaving a
  // clear strip of wet sand between the trees and the surf.
  const oil = [0x444126, 0x393821, 0x49472c, 0x505432]
  for (const [x, y, a, b, count] of [
    [1529, 900, 104, 72, 48],
    [1644, 873, 92, 55, 48],
    [1420, 981, 128, 59, 61],
    [1404, 1082, 41, 38, 10],
    [1875, 737, 92, 39, 34],
    [789, 1063, 82, 27, 17],
    [233, 971, 99, 51, 22],
    [438, 969, 71, 26, 16],
    [1180, 1052, 107, 55, 30],
    [1280, 958, 74, 34, 32],
  ]) {
    for (let i = 0; i < count; i++) {
      const t = i * 2.4,
        r = Math.sqrt(sample()),
        u = x + a * Math.cos(t) * r,
        v = y + b * Math.sin(t) * r
      const dist = u < 745 ? v - 716 - 0.5 * u : v - 1461 + 0.5 * u
      if (dist < 8) continue
      const p = ground(u, v),
        h = 5 + sample() * 19,
        w = h * (0.69 + 0.51 * sample())
      const cluster = part(base, low, oil[i % 4], p.x, -2, p.z, w, h, w)
      cluster.rotation.y = t
      cluster.userData.bush = true
    }
  }

  // Lower gaps in the brush around the two open stretches of south beach.
  // Preserve the full population so each plant retains its fitted location.
  for (const m of base.children) {
    if (!m.userData.bush) continue
    const [u, v] = axes(m)
    if (u < 1330) continue
    const dry = v + 0.48 * u - 1705
    const g = Math.max(0, Math.min(1, (dry + 84) / 86))
    const thinning = 0.88 + 0.16 * Math.cos(0.039 * u + 0.093 * v)
    m.scale.y *= 1 - 0.31 * g * thinning
    m.scale.x *= 1 - 0.168 * g * thinning
    m.scale.z *= 1 - 0.168 * g * thinning
  }
}
