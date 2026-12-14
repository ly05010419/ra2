// Graded asphalt, expansion joints and the coastal retaining wall. The
// stonework is closed geometry so the wall casts a broken, stepped shadow.
import * as T from 'three'
import { PI, ball, base, box, createRandom, ground, part, vec } from '../../engine/kit.js'
import { aprons, road } from '../layout.js'
{
  const rand = createRandom(407112)
  const walk = (x, y) => ground(x, y)
  function roundedBlock(w, h, d, r) {
    const geo = new T.BoxGeometry(w, h, d, 4, 4, 4)
    const p = geo.attributes.position,
      n = geo.attributes.normal
    const limit = vec(w / 2 - r, h / 2 - r, d / 2 - r)
    for (let i = 0; i < p.count; i++) {
      const point = vec().fromBufferAttribute(p, i)
      // Collapse the quarter points onto the ends of each long flat face.
      for (const [k, s] of [
        ['x', w],
        ['y', h],
        ['z', d],
      ]) {
        const t = point[k] / s
        if (Math.abs(t) > 0.01 && Math.abs(t) < 0.45) point[k] = Math.sign(t) * (s / 2 - r * 0.45)
      }
      const inset = point.clone().clamp(limit.clone().negate(), limit)
      const normal = point.sub(inset).normalize()
      const result = inset.addScaledVector(normal, r)
      p.setXYZ(i, result.x, result.y, result.z)
      n.setXYZ(i, normal.x, normal.y, normal.z)
    }
    return geo
  }
  const cap = roundedBlock(14.55, 7.3, 20, 2.4),
    block = roundedBlock(19.72, 7.14, 17, 1.9)
  const quartz = [0x8e8165, 0xa18f6f, 0x948469, 0x97876a, 0x857a63, 0x776a51]
  for (const [ax, ay, bx, by] of [
    [-90, 671, 745, 1088.5],
    [745, 1088.5, 1796, 563],
  ]) {
    const p = walk(ax, ay),
      q = walk(bx, by),
      length = p.distanceTo(q),
      yaw = Math.atan2(p.z - q.z, q.x - p.x)
    const center = p.clone().lerp(q, 0.5)
    box(base, 0x413b32, center.x, 9, center.z, length, 20.2, 13.4).rotation.y = yaw
    for (let layer = 0; layer < 4; layer++) {
      const top = layer === 3,
        len = top ? 14.55 : 19.72,
        count = Math.round(length / len)
      for (let j = 0; j < count; j++) {
        const t = (j + 0.5 - 0.4 * (layer % 2)) / count
        const a = p.clone().lerp(q, t)
        const col = quartz[Math.floor(rand() * quartz.length)]
        const m = part(
          base,
          top ? cap : block,
          col,
          a.x + rand() - 0.5,
          1.15 + layer * 6.43 + 0.64 * (rand() - 0.5),
          a.z + rand() - 0.5,
          length / (count * len),
          0.96 + 0.12 * rand(),
          0.97 + 0.06 * rand(),
        )
        m.rotation.set(0.053 * (rand() - 0.5), yaw + 0.08 * (rand() - 0.5), 0.05 * (rand() - 0.5))
        m.userData.pose = 93
      }
    }
  }
  // The road uses its own finish so the paint can wear away along with the
  // stone underneath. The crown and the stripes share the same local axes.
  for (const mesh of road.children) mesh.userData.pose = 94
  const gravel = [0x403b31, 0x63594b, 0x9b8973, 0x756451, 0x867a6b]
  function brokenAggregate(u, v, radius) {
    const p = ground(u, v)
    const m = part(
      base,
      ball,
      gravel[Math.floor(rand() * gravel.length)],
      p.x,
      0.58,
      p.z,
      radius,
      0.16 + 0.31 * radius,
      radius * (0.5 + 0.55 * rand()),
    )
    m.rotation.y = rand() * PI
    m.userData.pose = 95
  }
  for (const [u, v, rx, ry] of [
    [865, 325, 41, 16],
    [846, 336, 27, 9],
    [864, 349, 12, 8],
    [512, 473, 24, 11],
    [448, 515, 16, 8],
    [401, 538, 13, 5],
    [1137, 121, 19, 7],
    [1178, 147, 32, 12],
    [753, 381, 12, 5],
  ]) {
    const n = Math.floor(3.4 * (rx + ry))
    for (let i = 0; i < n; i++) {
      const theta = rand() * 2 * PI,
        s = 0.79 + Math.pow(rand(), 3) * 0.84
      const x = u + Math.cos(theta) * s * rx,
        y = v + Math.sin(theta) * s * ry
      brokenAggregate(x, y, (0.4 + rand() ** 3 * 2.7) / s)
    }
  }
  for (const [u, U, v, V] of aprons) {
    const count = Math.floor((U - u + V - v) * 0.34)
    for (let j = 0; j < count; j++) {
      const f = rand(),
        e = rand() < 0.5
      const a = (e ? (rand() < 0.5 ? u : U) : u + f * (U - u)) + rand() * 6 - 3
      const b = (!e ? (rand() < 0.5 ? v : V) : v + f * (V - v)) + rand() * 6 - 3
      brokenAggregate(a - b, (a + b) * 0.5, 0.4 + rand() ** 4 * 1.6)
    }
  }
}
