// Palette and helper builders shared by the architectural fittings. No side effects.
import * as T from 'three'

import { PI, beam, box, part, sides, tube, vec } from '../../../engine/kit.js'
export const steelwork = 0x6a7280,
  gunmetal = 0x313640,
  blackened = 0x1e2228,
  chrome = 0xcfd4d9
export const enamel = 0x385588,
  cobalt = 0x283b61,
  brass = 0xb4813f
export function ring(g, paint, x, y, z, r, thickness) {
  const geo = section('ring' + r + '/' + thickness, () => new T.TorusGeometry(r, thickness, 6, 40))
  return part(g, geo, paint, x, y, z).rotateX(PI / 2)
}
export function rail(g, x, z, endX, endZ, y, h) {
  const n = Math.ceil(Math.hypot(endX - x, endZ - z) / 13)
  for (let i = 0; i <= n; i++)
    tube(g, gunmetal, x + ((endX - x) * i) / n, y + h / 2, z + ((endZ - z) * i) / n, 0.66, h, 1, 6)
  for (const height of [0.49 * h, h]) beam(g, steelwork, vec(x, y + height, z), vec(endX, y + height, endZ), 1.2)
}

// Elliptical roof extrusions share unit cylinders, including the concentric
// joints. The dark core closes the back and the recessed entrance.
const curvedParts = new Map()
export function section(key, make) {
  if (!curvedParts.has(key)) curvedParts.set(key, make())
  return curvedParts.get(key)
}
// Rounded hems and rolled lips provide a continuous range of normals at
// the sheet edges. Both the silhouette and the glint follow the orbit.
export function roll(g, color, h, r, q, z, t) {
  const geo = section('roll' + r + '/' + t, () => new T.TorusGeometry(r, t, 8, 64, PI))
  return part(g, geo, color, 0, h, z, 1, q, 1)
}
export function hem(g, color, x, y, z, length, width) {
  const geo = section('edgeHem', () => new T.CylinderGeometry(1, 1, 1, 10))
  const mesh = part(g, geo, color, x, y, z, width, length, width)
  mesh.rotation.x = PI / 2
  return mesh
}
export function collar(g, paint, x, y, z, r) {
  const geo = section(
    'spunLip',
    () =>
      new T.LatheGeometry(
        [
          new T.Vector2(0.945, -0.12),
          new T.Vector2(0.987, -0.093),
          new T.Vector2(1, -0.052),
          new T.Vector2(0.992, -0.014),
          new T.Vector2(0.944, 0.019),
          new T.Vector2(0.765, 0.027),
          new T.Vector2(0.723, 0.014),
          new T.Vector2(0.7, -0.044),
        ],
        48,
      ),
  )
  return part(g, geo, paint, x, y, z, r, r, r)
}
export function arch(g, color, x, h, z, r, depth, squash, solid = false) {
  const geo = section('arch' + solid, () => new T.CylinderGeometry(1, 1, 1, 64, 1, !solid, -PI / 2, PI))
  part(g, geo, color, x, h, z, r, depth, r * squash).rotation.x = -PI / 2
}
export function bezel(g, color, x, h, z, r, thickness, squash) {
  const geo = section('bezel' + r + '/' + thickness, () => new T.RingGeometry(r - thickness, r, 64, 1, 0, PI))
  part(g, geo, color, x, h, z, 1, squash, 1)
}
export function roof(g, h, r, squash, depth, bays, panels, colors, farColors = colors) {
  if (h === 37 && r === 45) {
    // The long dormitory liner follows the same intermediate frames as
    // the outer sheets. Keep the end plugs seated in the two fascias
    // and allow clearance inside the barrel, below the centre strap.
    const core = section('dormitoryLiner', () => {
      const shell = new T.CylinderGeometry(1, 1, 1, 64, 16, false, -PI / 2, PI)
      const p = shell.attributes.position
      for (let i = 0; i < p.count; i++) {
        const depth = Math.abs(2 * p.getY(i))
        const inset = 1 - 0.039 * (1 - T.MathUtils.smoothstep(depth, 0.66, 1))
        p.setXYZ(i, p.getX(i) * inset, p.getY(i), p.getZ(i) * inset)
      }
      shell.computeVertexNormals()
      return shell
    })
    part(g, core, blackened, 0, h, -depth / 2, r - 0.8, depth, (r - 0.8) * squash).rotation.x = -PI / 2
  } else arch(g, blackened, 0, h, -depth / 2, r - 0.8, depth, squash, true)
  box(g, gunmetal, 0, (h + 3) * 0.5, -depth / 2, r * 2 - 2, h - 3, depth)
  const d = depth / bays,
    step = PI / panels
  for (let j = 0; j < panels; j++) {
    const arc = section(
      'tile' + panels + '/' + j,
      () => new T.CylinderGeometry(1, 1, 1, 10, 1, true, -PI / 2 + step * j + 0.007, step - 0.014),
    )
    const sheets = j < panels / 2 ? colors : farColors
    for (let i = 0; i < bays; i++) {
      const z = -(i + 0.5) * d
      part(g, arc, sheets[(i + 2 * j) % sheets.length], 0, h, z, r, d - 0.7, r * squash).rotation.x = -PI / 2
      const angle = step * (j + 0.13)
      for (const s of sides) {
        const px = (r + 0.26) * Math.cos(angle),
          py = h + (r + 0.26) * Math.sin(angle) * squash
        tube(g, steelwork, px, py, z + s * (d / 2 - 2), 0.74, 0.65, 1, 6).rotation.z = angle - PI / 2
      }
    }
  }
}
export function rib(g, h, r, squash, z, d, skin, rim) {
  arch(g, skin, 0, h, z, r, d, squash)
  for (const s of sides) {
    arch(g, rim, 0, h, z + s * (d / 2 - 0.65), r + 0.54, 1.3, squash)
    bezel(g, rim, 0, h, z + (s * d) / 2, r + 0.54, 3.8, squash)
    if (d >= 5) roll(g, 0xb7c5d1, h, r + 0.39, squash, z + (s * d) / 2, 0.67)
  }
}
export function pipe(g, color, points, r, n = 10) {
  for (let i = 1; i < points.length; i++) {
    const a = vec(...points[i - 1]),
      b = vec(...points[i]),
      t = a.clone().lerp(b, 0.5)
    const m = tube(g, color, t.x, t.y, t.z, r, a.distanceTo(b) + 0.35, 1, n)
    m.quaternion.setFromUnitVectors(vec(0, 1, 0), b.sub(a).normalize())
  }
}
export function crate(g, x, y, z, w) {
  box(g, gunmetal, x, y + w / 2, z, w, w, w)
  for (const s of sides) {
    box(g, steelwork, x + (s * w) / 2, y + w / 2, z, 0.65, w * 0.74, w * 0.7)
    box(g, steelwork, x, y + w / 2, z + (s * w) / 2, w * 0.7, w * 0.74, 0.65)
  }
  box(g, 0x93989b, x, y + w, z, w * 0.77, 0.9, w * 0.77)
}

// Ribbed service panels and intake grilles on the sheltered ends. Slats
// are angled outwards from the wall, with a continuous lower sill.
export function louver(g, x, y, z, w, h, rows) {
  box(g, blackened, x, y, z, w, h, 2.1)
  for (const s of sides) {
    box(g, steelwork, x + (s * w) / 2, y, z - 0.8, 1.7, h + 2, 3)
    box(g, gunmetal, x, y + (s * h) / 2, z - 0.8, w + 2, 2, 4)
  }
  for (let i = 0; i < rows; i++)
    box(g, 0x646e79, x, y + h * ((i + 0.5) / rows - 0.5), z - 1.6, w - 2, (h * 0.67) / rows, 2.2).rotation.x = 0.46
}
export function serviceEnd(g, depth, width, level) {
  const z = -depth - 1
  for (let i = -3; i <= 3; i++) box(g, steelwork, (width * i) / 7, level / 2 + 3, z, 1.8, level - 4, 2.7)
  for (const y of [8, level]) box(g, cobalt, 0, y, z, width, 4, 4)
  for (const s of sides)
    louver(g, s * width * 0.275, level * 0.51 + 4, z - 1, width * 0.28, level * 0.49, Math.round(level / 7))
  const radius = width * 0.116,
    center = level + radius * 1.35
  for (const [color, factor, dz] of [
    [steelwork, 1.18, 0],
    [cobalt, 1.11, 1],
    [blackened, 1, 2],
  ])
    tube(g, color, 0, center, z - dz, radius * factor, 2, 1, 32).rotation.x = PI / 2
  for (let k = 0; k < 8; k++) {
    const a = (k * PI) / 4
    box(
      g,
      steelwork,
      Math.sin(a) * radius * 0.48,
      center + Math.cos(a) * radius * 0.48,
      z - 3.1,
      radius * 0.26,
      radius * 0.84,
      0.8,
    ).rotation.z = 0.15 - a
  }
  tube(g, chrome, 0, center, z - 4, radius * 0.18, 2, 1, 12).rotation.x = PI / 2
  for (const s of sides)
    for (const k of [0.31, 0.64])
      box(g, gunmetal, s * radius * k, center, z - 4.1, 0.94, radius * 2 * Math.sqrt(1 - k * k), 0.9)
}
export function standingSeam(g, h, r, squash, angle, z, length) {
  const px = (r + 0.2) * Math.cos(angle),
    py = h + (r + 0.2) * Math.sin(angle) * squash
  const tilt = Math.atan2(squash * Math.cos(angle), -Math.sin(angle))
  box(g, 0xa0aab6, px, py, z, 0.89, 0.83, length).rotation.z = tilt
  for (const s of sides) tube(g, steelwork, px, py, z + s * (length * 0.5 - 2), 0.9, 1.35, 1, 6).rotation.z = tilt
}
