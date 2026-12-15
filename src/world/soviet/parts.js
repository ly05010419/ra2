import * as T from 'three'
import { PI, beam, box, group, part, sides, tube, vec } from '../../engine/kit.js'
import { local } from '../buildings/utilities/shared.js'

export const red = 0xc42e20,
  scarlet = 0xe94a2e,
  wine = 0x82231e,
  brass = 0xe2a348,
  copper = 0xb76c37,
  iron = 0x49484a,
  coal = 0x24252a,
  zinc = 0x92969a,
  pale = 0xc5c1ae,
  glass = 0x254655,
  lamp = 0xffad43
// Keep the highly detailed metal parts in structure batches, separate from
// terrain primitives that use the cheaper real-time material.
const castings = new WeakMap()
export function assembly(id, name, u, v, yaw, build) {
  const g = group(u, v, yaw)
  g.name = name
  build(g)
  g.traverse(o => {
    if (!o.isMesh) return
    if (!castings.has(o.geometry)) castings.set(o.geometry, o.geometry.clone())
    o.geometry = castings.get(o.geometry)
    o.userData.pose = id
    o.userData.asset = name
  })
  return g
}

// Faceted relief with a ridge from the centre to each point.
const relief = new T.BufferGeometry()
const vertices = []
function point(i) {
  const a = (i * PI) / 5,
    r = i % 2 ? 0.43 : 1
  return [r * Math.sin(a), r * Math.cos(a), 0]
}
for (let i = 0; i < 10; i++) vertices.push(0, 0, 0.24, ...point(i + 1), ...point(i))
relief.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
relief.computeVertexNormals()
export function star(g, x, y, z, r, yaw = 0, paint = scarlet) {
  const badge = local(g, x, y, z)
  badge.rotation.y = yaw
  part(badge, relief, brass, 0, 0, 0, r, r, r)
  part(badge, relief, paint, 0, 0, r * 0.055, r * 0.79, r * 0.79, r)
  return badge
}

// Folded hip roof and sloped armour share the same clipped corners.
const forms = new Map()
export function bevel(g, color, x, y, z, w, h, d, topW, topD, cut = 5) {
  const key = [w, h, d, topW, topD, cut].join('/')
  if (!forms.has(key)) {
    const loop = (width, depth, level) => {
      const a = width / 2,
        b = depth / 2,
        c = Math.min(cut, a * 0.85, b * 0.85)
      return [
        [-a + c, level, -b],
        [a - c, level, -b],
        [a, level, -b + c],
        [a, level, b - c],
        [a - c, level, b],
        [-a + c, level, b],
        [-a, level, b - c],
        [-a, level, -b + c],
      ]
    }
    const low = loop(w, d, 0),
      high = loop(topW, topD, h),
      points = []
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      points.push(
        ...low[i],
        ...high[i],
        ...high[j],
        ...low[i],
        ...high[j],
        ...low[j],
        0,
        h,
        0,
        ...high[j],
        ...high[i],
        0,
        0,
        0,
        ...low[i],
        ...low[j],
      )
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.computeVertexNormals()
    forms.set(key, geo)
  }
  return part(g, forms.get(key), color, x, y, z)
}

export function port(g, x, y, z, w, h, yaw = 0) {
  const f = local(g, x, y, z)
  f.rotation.y = yaw
  box(f, coal, 0, 0, 0, w, h, 2)
  const n = Math.ceil(w / 12),
    step = (w - 2) / n
  for (let i = 0; i < n; i++) {
    const cx = (i + 0.5 - n / 2) * step
    box(f, i % 4 === 0 ? 0x527581 : glass, cx, 0, 1.2, step - 1.6, h - 3, 1)
    box(f, zinc, cx, h * 0.25, 1.8, step - 2, 0.7, 0.5)
  }
  for (const s of sides) box(f, s > 0 ? iron : pale, 0, (s * h) / 2, 1.5, w + 3, 1.8, 4)
}

export function grille(g, x, y, z, w, h, yaw = 0) {
  const f = local(g, x, y, z)
  f.rotation.y = yaw
  box(f, coal, 0, 0, 0, w, h, 2)
  for (let i = -h / 2 + 2; i < h / 2; i += 3) box(f, zinc, 0, i, 1.1, w - 2, 1.1, 1.6).rotation.x = 0.32
}

export function gate(g, z, w, h, open) {
  box(g, coal, 0, h / 2, z, w, h, 4)
  for (let i = open; i < h - 1; i += 3.5) box(g, iron, 0, i + 1, z + 2, w - 3, 2.9, 1.6)
  for (const s of sides) {
    box(g, zinc, s * (w / 2 + 2), h / 2, z + 2, 5, h, 7)
    box(g, red, s * (w / 2 + 5), h / 2, z + 3, 3, h, 8)
    for (let i = 4; i < h; i += 7) box(g, pale, s * (w / 2 + 3), i, z + 7, 2, 1, 1.3)
    box(g, lamp, s * (w / 2 + 2), h - 4, z + 7, 3, 4, 2)
  }
  box(g, iron, 0, h + 2, z + 4, w + 20, 5, 12)
  box(g, scarlet, 0, h + 4, z + 10, w + 20, 2, 1)
}

export function drum(g, x, z, rows, n = 32) {
  for (const [color, y, r, h, top = 1] of rows) tube(g, color, x, y, z, r, h, top, n)
}

export function steps(g, z, width, count) {
  for (let i = 0; i < count; i++) {
    const h = 2.4 * (count - i)
    box(g, i % 2 ? zinc : 0xa6a399, 0, h / 2, z + 4 * i, width, h, 4.1)
  }
  for (const s of sides) {
    const x = (s * width) / 2
    beam(g, iron, vec(x, count * 2.4 + 9, z), vec(x, 10, z + count * 4), 1.6)
    for (let i = 0; i < count; i += 2) tube(g, iron, x, (count - i) * 2.4 + 4, z + 4 * i, 0.8, 10, 1, 8)
  }
}
