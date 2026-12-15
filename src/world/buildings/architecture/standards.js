import { soviet } from '../../../faction.js'
// Flag standards, the parade plinth and the dormitory tower finial.
import * as T from 'three'

// Fold each band of cloth around the same 3D surface. The two sides of the
// stitched badges follow the local folds, including when viewed from behind.
import { PI, ball, base, box, ground, group, part, sides, tube } from '../../../engine/kit.js'
import { brass, chrome, cobalt, gunmetal, rail, ring, steelwork } from './shared.js'
export function cloth(g, top, width, height, striped) {
  const panels = new Map()
  function point(u, v, offset = 0) {
    const sag = u * (striped ? 9.5 : 10) + Math.sin(u * PI) * (striped ? 7.2 : 3.2)
    const ripple = Math.sin(9 * u - 1.6 * v) * u + 0.23 * Math.sin(16 * u - 0.8 * v) * u
    return [
      1.3 + width * u,
      top - height * v - sag + (striped ? 5 : 1.6) * ripple,
      u * 3 + Math.sin(u * 8.6 + v * 0.85) * Math.min(u * 4, 1) * 5.5 + offset,
    ]
  }
  function quad(c, a, b, d, e) {
    if (!panels.has(c)) panels.set(c, [])
    panels.get(c).push(...a, ...d, ...b, ...a, ...e, ...d)
  }
  const blueCloth = 0x152338,
    ivory = 0xd6c6ae,
    red = 0x912f27
  const rows = striped ? 13 : 8,
    cols = 40
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const c = soviet ? 0xe82014 : !striped || (i < 16 && j < 7) ? blueCloth : j % 2 ? ivory : red
      const u = i / cols,
        r = (i + 1) / cols,
        v = j / rows,
        b = (j + 1) / rows
      quad(c, point(u, v), point(r, v), point(r, b), point(u, b))
    }
  for (const side of sides) {
    const pt = (x, y) => point(x, y, side * 0.33)
    if (soviet) {
      // Stitch the gold star to both faces of the same animated cloth.
      const tip = i => {
        const a = (i * PI) / 5,
          r = i % 2 ? 0.145 : 0.36
        return [0.26 + (Math.sin(a) * r * height) / width, 0.48 - Math.cos(a) * r]
      }
      // Subdivide each spoke so it follows the folds between its tips.
      for (let i = 0; i < 10; i++) {
        const [u, v] = tip(i),
          [w, h] = tip(i + 1)
        const at = (t, s) => pt(0.26 + t * (u + (w - u) * s - 0.26), 0.48 + t * (v + (h - v) * s - 0.48))
        for (let j = 0; j < 6; j++) {
          const a = j / 6,
            b = (j + 1) / 6
          quad(0xffdf77, at(a, 0), at(b, 0), at(b, 1), at(a, 1))
        }
      }
    } else if (striped) {
      for (let j = 0; j < 9; j++)
        for (let i = 0; i < 6 - (j % 2); i++) {
          const x = 0.0333 + (i + (j % 2) * 0.5) / 15,
            y = (j + 1) * 0.0538
          quad(ivory, pt(x - 0.011, y), pt(x, y - 0.024), pt(x + 0.011, y), pt(x, y + 0.024))
        }
    } else {
      for (const dir of sides)
        for (let k = 0; k < 11; k++) {
          const x = t => 0.5 + dir * (0.035 + t * 0.37),
            a = k / 11,
            b = (k + 1) / 11
          const wing = (u, v) => pt(x(u), 0.36 - 0.18 * u + v * (0.21 - 0.11 * u))
          quad(chrome, wing(a, 0), wing(b, 0), wing(b, 1), wing(a, 1))
        }
      quad(steelwork, pt(0.44, 0.47), pt(0.5, 0.26), pt(0.56, 0.47), pt(0.5, 0.78))
    }
  }
  for (const [color, vertices] of panels) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geo.computeVertexNormals()
    geo.userData.flagSpan = width
    part(g, geo, color, 0, 0, 0).userData.pose = 96
  }
}
function standard(u, v, anchor, h, w, d, striped = false, foot = v) {
  const old = base.children.find(o => o.isGroup && o.position.distanceToSquared(ground(u, v)) < 0.001)
  if (old) base.remove(old)
  const g = group(u, foot, PI / 4)
  tube(g, gunmetal, 0, (anchor + h) / 2, 0, 1.52, h - anchor, 0.7, 12)
  tube(g, steelwork, 0, anchor + 3, 0, 4.4, 6, 0.68, 12)
  for (const y of [anchor + 7, h - d - 4, h - 1]) tube(g, brass, 0, y, 0, 1.95, 1.5, 1, 10)
  part(g, ball, steelwork, 0, h + 1, 0, 1.8, 1.8, 1.8)
  cloth(g, h - 2, w, d, striped)
}
export function buildStandards() {
  standard(346, 675, 16, 236, 73, 34, true)
  if (!soviet) {
    standard(333, 332, 126, 194, 52, 25)
    standard(975, 397, 126, 213, 41, 20, false, 422)
  }

  // Raised plinth, short balustrades, shrub boxes and a tiled red approach.
  {
    const g = group(346, 679)
    box(g, 0x625e55, 0, 3, 0, 76, 6, 87)
    for (let j = 0; j < 5; j++) box(g, 0xdd4032, 0, 6.6, 4 + j * 8.6, 34, 1.2, 8.35)
    for (const s of sides) {
      box(g, 0x7d7468, s * 30, 10, 0, 13, 9, 82)
      for (let j = -3; j <= 3; j++) part(g, ball, j % 2 ? 0x393e20 : 0x4c512b, s * 30, 16, j * 11, 7.5, 6.5, 7.7)
      for (const x of [19, 36]) rail(g, x * s, -42, x * s, 42, 6, 12)
    }
    box(g, 0x394024, 0, 12, -33, 50, 13, 14)
    rail(g, -36, -42, 36, -42, 6, 14)
    tube(g, gunmetal, 0, 8, 0, 13, 4)
    tube(g, steelwork, 0, 13, 0, 8, 7, 0.82)
    ring(g, chrome, 0, 10, 0, 10, 0.78)
  }

  // Finial for the short tower shared by the two dormitory roofs.
  if (!soviet) {
    const g = group(333, 332)
    tube(g, gunmetal, 0, 10, 0, 25, 18, 0.87)
    tube(g, cobalt, 0, 45, 0, 21, 58, 0.81)
    tube(g, steelwork, 0, 76, 0, 19, 7, 0.9)
    tube(g, cobalt, 0, 99, 0, 16, 46)
    for (let k = 0; k < 12; k++) {
      const a = (k * PI) / 6
      tube(g, steelwork, 16 * Math.cos(a), 99, 16 * Math.sin(a), 1.2, 32, 1, 7)
    }
    for (const y of [81, 87, 111, 118]) tube(g, steelwork, 0, y, 0, 17.4, 2)
    tube(g, chrome, 0, 120, 0, 17.6, 5, 0.9)
    part(g, new T.SphereGeometry(1, 28, 8, 0, 2 * PI, 0, PI / 2), chrome, 0, 122, 0, 15, 7, 15)
    ring(g, chrome, 0, 118, 0, 17, 0.75)
  }
}
