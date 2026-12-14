// The two retaining walls meet on a bonded corner. Courses are laid
// in the local axes of the yard. All stones are closed, chamfered solids.
import * as T from 'three'
import { PI, R, base, box, cube, part, vec } from '../../../engine/kit.js'
import { jitter, sample, site, stream } from './shared.js'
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
  stream.seed(east ? 1931956159 : 601499789)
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
