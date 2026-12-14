// Principal shells and castings for the code-generated variant.
import * as T from 'three'
import { PI, ball, base, box, ground, group, part, tube } from '../../engine/kit.js'
{
  const zinc = 0xb1bcce,
    steelGrey = 0x636d7c,
    iron = 0x36393b,
    blueSteel = 0x3c4f77
  const sides = [-1, 1]
  const generated = []
  function assembly(u, v, yaw, name, scale = 1) {
    const g = group(u, v, yaw)
    g.scale.setScalar(scale)
    if (name) {
      g.userData.asset = name
      generated.push(g)
    }
    return g
  }
  function lathe(g, c, x, z, rows, y = 0) {
    const ring = new T.LatheGeometry(
      rows.map(([h, r]) => new T.Vector2(r, h)),
      48,
    )
    return part(g, ring, c, x, y, z)
  }
  function archSheet(g, color, first, last, a, b, point) {
    const n = Math.max(3, Math.ceil((b - a) * 23)),
      rows = Math.max(2, Math.ceil((last - first) / 13))
    const positions = [],
      indices = []
    for (let row = 0; row <= rows; row++) {
      const z = first + ((last - first) * row) / rows
      for (let i = 0; i <= n; i++) positions.push(...point(a + ((b - a) * i) / n, z))
    }
    for (let row = 0; row < rows; row++)
      for (let i = 0; i < n; i++) {
        const u = row * (n + 1) + i,
          v = u + n + 1
        indices.push(u, u + 1, v, u + 1, v + 1, v)
      }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    part(g, geo, color, 0, 0, 0)
  }
  function closure(g, color, h, r, squash, z) {
    const shape = new T.Shape()
    shape.moveTo(-r, 7)
    shape.lineTo(-r, h)
    for (let i = 1; i <= 38; i++) {
      const a = PI * (1 - i / 38)
      shape.lineTo(r * Math.cos(a), h + r * squash * Math.sin(a))
    }
    shape.lineTo(r, 7)
    shape.closePath()
    return part(g, new T.ExtrudeGeometry(shape, { depth: 2, bevelEnabled: false }), color, 0, 0, z)
  }
  // Factory slab, barrel sheets and the dark sidewalls below the spring line.
  {
    const foundation = assembly(710, 578, 0, '装配厂 · 地台')
    box(foundation, 0x9e9884, -30, 2.55, 3, 308, 5.1, 324)
    const palette = [0xa8a195, 0xb1aca0, 0x9e9884, 0xaaa597]
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        box(foundation, palette[(i * 7 + j * 3) % 4], -165 + i * 38.3, 5.29, -139 + j * 40.3, 37.88, 0.52, 39.86)
      }
    for (const x of [-180, 119])
      for (const z of [-139, 141]) {
        box(foundation, 0x807e71, x, 2.2, z, 19, 4.4, 19)
      }
    const g = assembly(709.13, 598.47, -0.0046, '装配厂', 1.011)
    const point = (a, z) => [69.05 * Math.cos(a), 75 + 69.05 * Math.sin(a), z]
    const colors = [0xaab5c0, 0xc2cdd8, 0xbdc7d7, 0xcbcfd9, 0xc0c9d5, 0xb4bfcd, 0xafbac4, 0xa1abb6]
    for (const [a, b] of [
      [-166, -94],
      [-78, 3],
    ])
      for (let i = 0; i < 8; i++) {
        archSheet(g, colors[i], a, b, (i * PI) / 8, ((i + 1) * PI) / 8, point)
      }
    closure(g, 0x36393b, 75, 63, 1, 1.1)
    closure(g, 0x545455, 75, 66.8, 1, -166.4)
    for (const s of sides) {
      box(g, steelGrey, s * 67.3, 40, -81.5, 3.8, 68, 168)
      box(g, 0x8799ad, s * 69.42, 58.4, -81.5, 2.6, 38, 166)
      for (const [a, b] of [
        [-165, -93],
        [-79, 1],
      ]) {
        const length = (b - a) / 3
        for (let i = 0; i < 3; i++) {
          const z = a + (i + 0.5) * length
          const panel = box(g, 0xe5ecf2, s * 74.2, 29.3, z, 3.8, 31.2, length - 0.9)
          panel.rotation.z = s * 0.235
          box(g, i % 2 ? 0x5278af : 0x41659b, s * 71.1, 55.3, z, 3.4, 19.5, length - 0.7)
          box(g, 0xb7c1ce, s * 70.5, 74, z, 2.4, 21.1, length - 1.1)
          box(g, 0x8795a7, s * 72.8, 45.37, z, 1.2, 1.25, length - 0.7)
          box(g, 0x76828b, s * 75.2, 14.8, z, 1.85, 1.0, length - 0.9)
        }
      }
    }
    box(g, iron, 0, 5, -80.6, 136, 9, 167)
  }
  // Hangar roof, roof glazing and inner walls. The vehicle opening stays open.
  {
    const g = assembly(1166.75, 495.77, PI / 2, '车库', 0.984)
    const point = (a, z) => {
      const x = 89.2 * Math.cos(a),
        t = T.MathUtils.clamp((z + 26) / 29, 0, 1),
        blend = t * t * (3 - 2 * t)
      return [x - (3.35 + 0.014 * x) * blend, 48 + 65.1 * (1 - (0.108 + 0.00076 * x) * blend) * Math.sin(a), z]
    }
    const panels = [0x8795a7, 0xaab7ca, 0xc0cddb, 0xc9d5e0, 0xd4e1ea, 0xd0dbe7, 0xc9d5e0, 0xbcc9da, 0xa7b5ca, 0x94a2b3]
    const rolled = (a, z) => {
      const p = point(a, z)
      p[0] += 0.78 * Math.cos(a)
      p[1] += 0.78 * Math.sin(a)
      return p
    }
    for (let k = 0; k < 6; k++) {
      const end = -30 - 29 * k
      for (let j = 0; j < 10; j++) archSheet(g, panels[j], end - 29, end, (j * PI) / 10, ((j + 1) * PI) / 10, point)
      archSheet(g, 0x4c5666, end - 0.94, end + 0.33, 0.075, PI - 0.075, rolled)
      archSheet(g, 0xc2ced8, end + 0.33, end + 1.66, 0.08, PI - 0.08, rolled)
      for (const a of [0.83, 2.31]) {
        const pos = point(a, end - 14)
        const panel = box(g, 0x5273a5, pos[0] * 1.009, pos[1] + 1.6, pos[2], 20.5, 1.6, 22.4)
        panel.rotation.z = a - PI / 2
      }
    }
    archSheet(g, 0x546a8f, -30, 4, 0, PI, point)
    closure(g, 0x3c4656, 48, 85, 0.72, -210)
    for (const s of sides) {
      box(g, 0x51617a, s * 84.7, 35, -115, 8.4, 27, 184)
      box(g, 0x4c4b50, s * 85.1, 14, -112, 11.3, 23, 186)
      box(g, 0x5c6280, s * 89.2, 36, -113, 1.7, 8.6, 179)
      box(g, 0xa19887, s * 89.5, 2, -123, 29, 4, 251)
      box(g, steelGrey, s * 77.1, 25, -105, 3.4, 46, 211)
    }
    box(g, 0x807c70, 0, 1.2, -114, 164, 2.4, 203)
  }
  // Rear air return and paired upright intake plinths.
  {
    const g = assembly(965, 430, PI / 4, '车库 · 回风塔')
    lathe(g, steelGrey, 0, 0, [
      [0, 0],
      [0, 31],
      [5, 31],
      [8, 26],
      [80, 25],
      [99, 25],
      [105, 23],
      [106, 0],
    ])
    lathe(g, zinc, 0, 0, [
      [100, 23],
      [109, 25],
      [116, 24.5],
      [121, 20],
      [126, 11],
      [127, 0],
    ])
    lathe(g, 0xe0e5e9, 0, 0, [
      [105.9, 24],
      [112.7, 25.9],
      [118.5, 24.3],
      [123.9, 18.3],
      [127.9, 8],
      [128.4, 0],
    ])
    box(g, blueSteel, 8, 40, -30, 31, 75, 33)
    for (const [u, v, name] of [
      [908.87, 436.57, '车库 · 风道 -61'],
      [995.13, 393.43, '车库 · 风道 61'],
    ]) {
      const vent = assembly(u, v, -PI / 2, name)
      box(vent, 0xd2d8e0, -17, 109, 0, 11.5, 6.2, 47.5)
      box(vent, 0x3c4f77, -16, 61, 0, 8.4, 96.2, 41.5)
      box(vent, steelGrey, 6, 4, 0, 51, 8, 48)
    }
  }
  // The exhaust columns are solid spun profiles under the rings and pipes.
  for (const [u, v, suffix] of [
    [570, 233, ''],
    [644, 195, '.001'],
  ]) {
    const g = assembly(u, v, 0, '精炼厂 · 排气塔' + suffix)
    g.scale.y = 1.135 * 0.976
    lathe(g, 0x878a8b, 0, 0, [
      [2.6, 0],
      [2.6, 41],
      [7, 44],
      [13, 44],
      [16, 42],
      [28, 42.6],
      [30, 44],
      [52, 45],
      [57, 42],
      [67, 33],
      [75, 30],
      [95, 21],
      [100, 19.4],
      [131, 18.3],
      [146, 19],
      [152, 18.7],
      [152, 0],
    ])
    lathe(g, 0xb9c9d6, 0, 0, [
      [52.7, 44.9],
      [56, 44.2],
      [64, 34.2],
      [68, 32.2],
      [70.7, 32.4],
    ])
    lathe(g, 0x4d617a, 0, 0, [
      [70.6, 32.4],
      [73.8, 31],
      [78.2, 28.2],
    ])
    lathe(g, zinc, 0, 0, [
      [100, 19.4],
      [104.2, 20.8],
      [111.4, 19.8],
      [118.5, 19.1],
    ])
    lathe(g, 0xf0f0ee, 0, 0, [
      [137.6, 19.2],
      [143, 20],
      [149, 19.5],
      [150, 13],
      [148.4, 12.3],
      [137.5, 12.3],
    ])
    tube(g, 0x25282b, 0, 137.3, 0, 12.2, 2, 1, 28)
    for (let i = 0; i < 12; i++) {
      const angle = (i * PI) / 6,
        x = Math.sin(angle),
        z = Math.cos(angle)
      const vent = box(g, 0x414855, 19.8 * x, 140.8, 19.8 * z, 5.5, 8, 1.53)
      vent.rotation.y = angle
      box(g, 0x9ca8b7, 20 * x, 145.6, 20 * z, 6.4, 1.2, 1.3).rotation.y = angle
    }
    lathe(g, 0xc3cedc, 0, 0, [
      [146.8, 19.2],
      [148.8, 20.2],
      [151, 18.78],
      [151, 13.4],
    ])
  }
  // Stabilizing rings and blue pressure jackets on the generator columns.
  for (const [name, u, v] of [
    ['能源站 A', 504.42, 742.39],
    ['能源站 B', 793.07, 918.82],
  ]) {
    const g = base.children.find(o => o.isGroup && o.position.distanceToSquared(ground(u, v)) < 0.001)
    const originalCount = g.children.length
    lathe(g, 0x3a393b, 0, 1, [
      [5.2, 0],
      [5.2, 41],
      [19, 41],
      [28, 37],
      [79, 37],
      [83, 31],
      [84, 18],
      [79, 16],
      [70, 16],
    ])
    tube(g, 0x2a211b, 0, 69, 1, 18, 3, 1, 40)
    for (const [x, z, height] of [
      [-38, 27, 143],
      [38, 27, 139],
      [2, -49, 139],
    ]) {
      lathe(g, 0x494847, x, z, [
        [5, 0],
        [5, 25],
        [14, 25],
        [24, 22],
        [36, 21],
        [42, 23.5],
        [74, 23.5],
        [81, 22],
        [95, 15.3],
        [97, 14],
        [height - 3, 13.7],
        [height, 12.9],
        [height, 10],
        [height - 8, 9.8],
      ])
      lathe(g, 0x3c5581, x, z, [
        [41.1, 23.6],
        [45, 24],
        [69, 24],
        [72.7, 23.6],
      ])
      lathe(g, 0x303c51, x, z, [
        [91.4, 15.6],
        [97, 14.4],
        [height - 5, 14.2],
      ])
      tube(g, 0x242529, x, height - 8, z, 10.1, 0.9, 1, 28)
      for (const y of [25, 38.8, 75.2, 81])
        lathe(g, 0x9299a5, x, z, [
          [y - 0.75, 21.5],
          [y, 22.9],
          [y + 0.75, 22.2],
        ])
    }
    g.userData.asset = name
    for (const piece of g.children.slice(originalCount)) piece.userData.asset = name
  }
  // Crane spindle and hoist body under the detailed rails, pins and truss.
  {
    const g = assembly(579.11, 597.99, PI / 4 - 0.629, '起重机', 0.976)
    lathe(g, 0x3a3b40, 0, 0, [
      [8, 0],
      [8, 30],
      [20, 30],
      [27, 29],
      [32, 27],
      [41, 25],
      [45, 22],
      [47, 0],
    ])
    lathe(g, 0xad7034, 0, 0, [
      [38, 0],
      [38, 20],
      [47, 20],
      [88, 20],
      [101, 20],
      [109, 22],
      [109, 0],
    ])
    lathe(g, 0x385588, 0, 0, [
      [108, 22],
      [113, 23.8],
      [124, 23.7],
      [130, 20],
      [132, 13],
      [132, 0],
    ])
    for (const s of sides) {
      box(g, 0xb4804b, 48, 102, s * 8, 68, 3.1, 4.5)
      box(g, 0x9e6d3e, 48, 86.2, s * 8, 68, 3.1, 4.5)
      for (let i = 0; i < 7; i++)
        box(g, 0xc58a44, 19 + i * 9.1, 94, s * 8, 2.9, 17, 3.2).rotation.z = i % 2 ? 0.61 : -0.61
    }
    box(g, iron, 83, 69.1, 0, 3.1, 35.9, 4)
    tube(g, 0xb87e3d, 83, 47.8, 0, 5.55, 9.3, 0.85, 16)
    for (const s of sides) {
      const clav = box(g, 0xca934b, 83 + s * 3.86, 36.3, 0, 3.2, 18.2, 4.7)
      clav.rotation.z = s * 0.29
      const grab = box(g, 0xaa7335, 83 + s * 6.37, 26.8, 0, 3.62, 8.5, 4.2)
      grab.rotation.z = -s * 0.18
    }
    for (let i = 0; i < 14; i++) {
      const angle = (i * PI) / 7
      box(g, 0xbb803a, 19.7 * Math.sin(angle), 67, 19.7 * Math.cos(angle), 1.6, 37, 2).rotation.y = angle
    }
  }
  // Ore volumes and the body of the twin loading ramps.
  {
    const g = assembly(717, 273, PI / 2, '精炼厂 · 装卸台')
    for (const s of sides) {
      const deck = box(g, 0xb1bcce, 25.9 * s, 13.9, 49, 18, 2.9, 91)
      deck.rotation.x = 0.248
    }
    const tones = [0xaf5523, 0xf77e32, 0xc67e44, 0xd78e55]
    for (let i = 0; i < 132; i++) {
      const x = (((i * 41) % 89) - 44) * 0.94,
        z = (((i * 37) % 43) - 21) * 0.93 - 16,
        h = 3 * Math.cos(0.14 * x) + 2 * Math.cos(0.19 * z)
      const size = 1.3 + ((i * 19) % 23) * 0.085
      part(g, ball, tones[i % 4], x, 32.1 + h * 0.51, z, size, 1.15 * size, 0.84 * size).rotation.set(
        i * 0.42,
        i * 0.86,
        i * 0.73,
      )
    }
  }
  for (const g of generated)
    g.traverse(mesh => {
      if (mesh.isMesh) mesh.userData.asset = g.userData.asset
    })
}
