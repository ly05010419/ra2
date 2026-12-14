// Lifted plates at the beach end, the loosened terminal kerb and the fracture joints.
import * as T from 'three'
// Wind and subsidence have lifted several plates at the beach end.
// The high lips are separate from the base course, with exposed edges.
import { R, ball, base, box, cube, part, vec } from '../../../engine/kit.js'
import { foliageMesh, road } from '../../layout.js'
import { jitter, site, stream, tri } from './shared.js'
import { meadow } from './meadow.js'
stream.seed(92331)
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
      outline.push(new T.Vector2(u + ((x - u) * j) / n + wobble * jitter(), v + ((z - v) * j) / n + wobble * jitter()))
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
export const fragments = []
for (const [paint, mesh] of plates) {
  const piece = part(meadow, foliageMesh(mesh), paint, 0, 0, 0)
  piece.userData.pose = 95
  fragments.push(piece)
}

// The terminal kerb has loosened as the apron settles.
for (const b of [...road.children]) {
  if (b.geometry === cube && b.position.z < -500 && b.position.x < 0 && b.scale.y > 7) road.remove(b)
}
stream.seed(910309)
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
