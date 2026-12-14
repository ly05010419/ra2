// The fan / ventilation tower: blowers, air scoops, return stacks and the stair landing.
import * as T from 'three'

// A return stair leads from the crane apron to a steel landing. The
// front rail returns at the top tread, leaving the full stair width open.
import { PI, base, beam, box, part, sides, tube, vec } from '../../../engine/kit.js'
import { iron, lathe, local, metal, shared } from './shared.js'
function landing(deck) {
  const zinc = 0xb1bcce,
    steel = 0x535a5e,
    rail = 0x383a40
  const run = (a, b, w, c = steel) => beam(deck, c, vec(...a), vec(...b), w)
  box(deck, steel, -166, 23, 75, 52, 5.84, 76)
  box(deck, steel, -179.17, 24.74, 127, 25.66, 2.36, 28)
  box(deck, zinc, -166, 25.98, 61.25, 52, 0.56, 48.5)
  box(deck, 0x697483, -166, 25.98, 99.25, 52, 0.56, 27.5)
  for (let i = 0; i < 8; i++) box(deck, steel, -166, 26.29, 86.12 + i * 3.59, 51.74, 0.26, 0.54)
  box(deck, 0x899199, -179.17, 25.98, 127, 25.66, 0.56, 28)
  for (const [x, z] of [
    [-189, 40],
    [-144, 40],
    [-144, 109],
    [-166, 109],
    [-189, 109],
  ]) {
    box(deck, rail, x, 11, z, 4.52, 20, 4.52)
    box(deck, steel, x, 2.4, z, 6.53, 4.4, 6.53)
    run([x, 11, z], [x, 21, z + (z === 40 ? 10 : -10)], 2.21)
  }
  for (const x of [-189, -167]) run([x, 13, 109], [x, 24.62, 134], 1.91)
  for (const z of [38, 57, 76, 95, 114, 127, 140]) box(deck, rail, -191.5, 32.4, z, 1.08, 13.3, 1.08)
  for (const h of [32.67, 38.94]) {
    box(deck, rail, -191.5, h, 89, 0.88, 0.86, 103)
    box(deck, rail, -179.17, h, 140, 24.66, 0.88, 0.86)
    box(deck, rail, -153.57, h, 114, 25.84, 0.88, 0.86)
  }
  for (const x of [-141, -151]) {
    box(deck, rail, x, 32.4, 114, 0.96, 13.2, 0.96)
  }
  for (const z of [114, 140]) {
    run([-166.34, 23, z], [-138.34, 2, z], 2.42, steel)
    for (const u of [0, 0.5, 1]) box(deck, rail, -166.34 + 28 * u, 32 - 21 * u, z, 1.13, 13, 1.13)
    for (const y of [32.4, 38.56]) run([-166.34, y, z], [-138.34, y - 21, z], 1.04)
  }
  for (let i = 0; i < 8; i++) {
    const x = -164.59 + i * 3.5,
      h = 24.05 - i * 2.625
    box(deck, steel, x, h, 127, 4.35, 1.42, 25.7)
    box(deck, zinc, x + 1.97, h + 0.5, 127, 1.01, 1.08, 25.82)
  }
  for (const [x, y, z] of [
    [-181.46, 26.24, 85.93],
    [-161.96, 26.24, 85.93],
    [-166.5, 26.24, 67.48],
    [-171.91, 43.32, 85.93],
  ]) {
    const crate = local(deck, x, y, z)
    box(crate, 0x535a5e, 0, 8.52, 0, 18.19, 16.98, 17.41)
    box(crate, 0xd1d7de, 0, 16.55, 0, 18.8, 1.13, 18.08)
    for (const s of sides) {
      box(crate, 0x899199, 8.3 * s, 8.16, 8.61, 1.08, 16.21, 1.23)
      box(crate, 0x899199, 8.96, 8.16, 8.12 * s, 1.26, 16.21, 0.92)
      box(crate, 0x899199, 9.34, 8.52, 2.54 * s, 0.63, 14.4, 0.74)
    }
    for (const side of sides) {
      box(crate, steel, 8.36 * side, 8.03, -8.56, 0.86, 15.78, 1.21)
      box(crate, steel, -9.09, 8.03, 5.67 * side, 0.72, 15.78, 0.74)
    }
    box(crate, steel, 0, 13.43, -8.85, 8.11, 1.68, 0.74)
    box(crate, 0x899199, 0, 12.78, 8.98, 6.32, 0.93, 1.22)
    for (let j = 0; j < 3; j++) box(crate, 0x22252a, 0, 4.4 + 2.06 * j, 8.78, 11, 0.67, 0.67)
  }
}
// An axial impeller has a curved chord, a blunt root and a twisted
// airfoil section. The tip is closed so the edge is solid in side views.
function blade() {
  const pos = [],
    index = [],
    n = 10,
    k = 12
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      r = 5.13 + 21.4 * t
    for (let j = 0; j < k; j++) {
      const u = (j * 2 * PI) / k,
        q = -Math.cos(u)
      const a = -0.38 * t * t + q * (0.57 - 0.115 * t)
      const h = (2.44 - 0.8 * t) * q + 0.44 * Math.sin(u) + 0.54 * (1 - q * q)
      pos.push(r * Math.sin(a), h, r * Math.cos(a))
      const b = i * k + j,
        c = i * k + ((j + 1) % k)
      if (i < n) index.push(b, b + k, c, c, b + k, c + k)
    }
  }
  for (const i of [0, n]) {
    const b = i * k,
      cap = pos.length / 3
    const c = vec()
    for (let j = 0; j < k; j++) c.add(vec().fromArray(pos, 3 * (b + j)))
    c.multiplyScalar(1 / k)
    pos.push(c.x, c.y, c.z)
    for (let j = 0; j < k; j++) {
      const p = b + j,
        q = b + ((j + 1) % k)
      if (i) index.push(cap, q, p)
      else index.push(cap, p, q)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}
function blower(g, front) {
  // Keep the ribbed base. Turn the sheet-metal shoulder into the
  // inlet lip and a deep bell mouth with a separate cast retaining ring.
  for (const m of [...g.children]) {
    if (m.geometry.type !== 'CylinderGeometry' || m.position.y > 50) g.remove(m)
  }
  const rim = 0x697483,
    brushed = 0xc9d3e2,
    dark = 0x383a40
  g.position.set(...(front ? [-117.18, 4.52, -38.7] : [-122.29, -1.13, -124.22]))
  if (!front) g.scale.x = g.scale.z = 0.922
  tube(g, dark, 0, 3.8 - g.position.y, 0, 38.3, 7.36, 1, 44)
  lathe(g, 0x6e635c, [
    [36.8, 47],
    [37.9, 48],
    [38.1, 50],
    [37.8, 52],
    [36, 54],
  ])
  lathe(g, 0x9b9087, [
    [37.7, 51],
    [38.11, 53.35],
    [38.25, 56.43],
    [38.01, 57.94],
  ])
  lathe(g, brushed, [
    [38.01, 57.94],
    [37.43, 61.37],
    [35.8, 65.51],
    [33.74, 68.58],
    [32.5, 69.59],
    [28, 70.6],
  ])
  lathe(g, front ? 0x8794a2 : 0x46484c, [
    [33.1, 67.43],
    [33.65, 68.73],
    [33.51, 70.83],
    [32.67, 71.64],
    [31.67, 72.27],
    [27.97, 72.4],
  ])
  lathe(g, front ? 0xa4b4c8 : 0x5e6771, [
    [31.23, 71.66],
    [30.91, 72.4],
    [29.82, 73.24],
    [28.52, 73.31],
    [27.73, 72.52],
    [27.36, 71.4],
  ])
  lathe(g, 0x53504c, [
    [27.49, 71.92],
    [27.31, 70.7],
    [27.18, 65],
    [27, 51],
    [26, 49],
  ])
  tube(g, dark, 0, 49, 0, 27.2, 1.52, 1, 44)
  const seam = shared(
    'inletSeam',
    () =>
      new T.LatheGeometry(
        [
          [37.81, 51],
          [38.27, 53.35],
          [38.42, 56.43],
          [37.62, 61.37],
          [36.09, 65.51],
          [33.92, 68.58],
        ].map(p => new T.Vector2(...p)),
        1,
        0,
        0.027,
      ),
  )
  for (let j = 0; j < 16; j++) {
    const a = (j * PI) / 8
    part(g, seam, 0x5e6771, 0, 0, 0).rotation.y = a
    tube(g, 0x474a4e, 31.72 * Math.sin(a), 72.39, 31.72 * Math.cos(a), 0.62, 0.66, 1, 6)
  }
  const impeller = shared('blade', blade)
  for (let i = 0; i < 5; i++) {
    const plate = part(g, impeller, front ? 0x46484c : 0x665c55, 0, front ? 68.84 : 69.28, 0)
    plate.rotation.y = PI * 0.4 * i + (front ? 0.31 : -1.365)
  }
  tube(g, iron, 0, 59, 0, 7.53, 22, 1, 24)
  lathe(g, front ? rim : 0x8794a2, [
    [7.51, 68],
    [7.81, 69.44],
    [7.16, 71.31],
    [6.68, 71.95],
    [5.49, 72.48],
    [3.75, 72.92],
  ])
  tube(g, metal, 0, 72.73, 0, 4.24, 1.36, 0.9, 24)
  tube(g, 0x25272a, 0, 73.46, 0, 1.58, 0.81, 1, 6)
  if (!front) {
    tube(g, 0xc9d3e2, 0, 74.18, 0, 4.96, 2.38, 1, 16)
    tube(g, 0x25272a, 0, 75.44, 0, 2.01, 0.85, 1, 6)
  }
  // Rings and spokes sit on the stationary guard above the rotor.
  const hoop = shared('wire', () => new T.TorusGeometry(1, 0.01, 5, 40))
  for (const r of [12, 18, 24]) part(g, hoop, 0x535960, 0, 72.74, 0, r, r, r).rotation.x = PI / 2
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    box(g, 0x535a5e, 16.91 * Math.sin(a), 72.39, 16.91 * Math.cos(a), 0.41, 0.59, 22.69).rotation.y = a
  }
}
// A single folded sheet forms the inlet and its curved return. The
// upturned edges and the bolted cap retain it against the back wall.
function scoop(g, z, w) {
  const hood = local(g, -172.71, 0, z)
  const bent = shared('scoop', () => {
    const p = new T.Shape()
    p.moveTo(-1.33, 112.3)
    p.lineTo(0.65, 112.3)
    p.lineTo(0.65, 89.41)
    p.bezierCurveTo(0.65, 72.23, 7.63, 61.98, 18.48, 61.32)
    p.lineTo(18.34, 59.94)
    p.bezierCurveTo(6.7, 60.09, -1.33, 70.67, -1.33, 89.41)
    p.closePath()
    return new T.ExtrudeGeometry(p, { depth: 1, bevelEnabled: false, curveSegments: 26 })
  })
  part(hood, bent, 0x5892ef, 0, 0, -w + 1.93, 1, 1, 2 * w - 3.86).userData.asset = '装配厂 · 通风塔'
  box(hood, 0x535a5e, -8.86, 113.71, 0, 18.46, 4.99, w * 2)
  box(hood, 0xffffff, -8.86, 116.25, 0, 18.52, 1.3, w * 2 + 0.21).userData.asset = '装配厂 · 通风塔'
  box(hood, 0xd1d7de, 18.55, 61.74, 0, 1.17, 1.52, w * 2).rotation.z = -0.12
  for (const s of sides) {
    part(hood, bent, 0x535960, 0.26, 0.56, s < 0 ? -w : w - 2.03, 1, 1, 2.03)
    box(hood, 0x535a5e, -1.52, 94.08, (w - 1.11) * s, 4.3, 36.57, 2.19)
    box(hood, 0x22252a, -10.67, 55.8, w * s, 2.01, 109, 0.72)
    box(hood, 0x535a5e, -3.62, 102.4, w * s, 5.63, 9.42, 0.97)
    box(hood, 0xd1d7de, -3.62, 104.1, (w + 0.58) * s, 4.14, 3.54, 0.8)
    box(hood, 0xd1d7de, -8.86 + 8.37 * s, 116.96, 0, 1.82, 0.81, w * 2)
    box(hood, 0xd1d7de, -8.86, 116.96, (w - 0.91) * s, 17.09, 0.81, 1.82)
  }
}
// An open sheet-metal return next to each air scoop.
function stack(g, front) {
  const returnPipe = local(g, front ? -186.61 : -185.72, 0, front ? -83.59 : -159)
  const inner = 0x171b22
  lathe(
    returnPipe,
    0x34363b,
    [
      [9.84, 0.23],
      [9.84, 4.87],
      [8.49, 5.32],
      [7.87, 6.42],
      [7.87, 82.17],
      [7.21, 83.5],
      [6.88, 83.5],
    ],
    28,
  )
  for (const y of [37.9, 68.2, 80.8]) {
    lathe(
      returnPipe,
      0x687078,
      [
        [7.74, -1.42],
        [8.35, -0.91],
        [8.35, 0.57],
        [7.76, 0.92],
      ],
      28,
    ).position.y = y
  }
  lathe(
    returnPipe,
    0x535960,
    [
      [7.81, 81.79],
      [8.62, 82.1],
      [8.68, 84],
      [8.14, 84.34],
    ],
    28,
  )
  lathe(
    returnPipe,
    front ? 0x687078 : 0xb1bcce,
    [
      [8.74, 83.7],
      [8.41, 84.41],
      [6.67, 84.54],
      [6.36, 84.12],
    ],
    28,
  )
  lathe(
    returnPipe,
    inner,
    [
      [6.69, 84.42],
      [6.27, 84.2],
      [6.21, 65.3],
      [6.7, 62.2],
    ],
    28,
  )
  tube(returnPipe, inner, 0, 64, 0, 6.59, 1.56, 1, 24)
}
const name = '装配厂 · 通风塔'
const g = base.children.find(o => !o.isMesh && o.userData.asset === name)
g.updateMatrix()
for (const unit of [...g.children]) {
  if (unit.isGroup && unit.position.x > -140) blower(unit, unit.position.z > -80)
  if (unit.isMesh && (unit.position.x === -156 || unit.position.x === -186)) g.remove(unit)
}
scoop(g, -36.87, 21.76)
scoop(g, -111.87, 22.43)
stack(g, true)
stack(g, false)
for (const [x, h, r] of [
  [-181, 102.81, 1.78],
  [-183.12, 97.76, 1.13],
]) {
  tube(g, 0xc9d3e2, x, h, -74.26, r, 33.18, 1, 16).rotation.x = PI / 2
  for (const z of [-60.12, -87.77]) tube(g, 0x474a4e, x, h, z, r + 0.8, 2.32, 1, 6).rotation.x = PI / 2
}
// The inset on the paired scoops does not extend to the platform.
landing(local(g, -1.85, 0, 0))
