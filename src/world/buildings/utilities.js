// Power, ventilation and lifting equipment. The fittings stay in the
// local frames of the Blender assemblies and share their lighting,
// shadows and transforms when the view rotates.
import * as T from 'three'
import { PI, base, beam, box, ground, part, tube, vec } from '../../engine/kit.js'
{
  const metal = 0x6a7280,
    iron = 0x313640,
    silver = 0xbec9d9,
    blue = 0x28394a
  const coal = 0x141619,
    bright = 0xf0f4fc
  const sides = [-1, 1]
  const parts = new Map()
  function shared(key, make) {
    if (!parts.has(key)) parts.set(key, make())
    return parts.get(key)
  }
  function local(g, x, y, z) {
    const node = new T.Group()
    node.position.set(x, y, z)
    g.add(node)
    return node
  }
  function lathe(g, c, profile, n = 40) {
    const key = 'lathe' + n + '/' + profile.join('/')
    const geo = shared(
      key,
      () =>
        new T.LatheGeometry(
          profile.map(q => new T.Vector2(...q)),
          n,
        ),
    )
    return part(g, geo, c, 0, 0, 0)
  }
  function oldParts(name) {
    return base.children.filter(m => m.isMesh && m.userData.asset === name)
  }
  function assembly(u, v) {
    const foot = ground(u, v)
    return base.children.filter(g => g.isGroup && g.position.distanceToSquared(foot) < 0.001)
  }
  // The Blender export combines disconnected solids sharing one finish.
  // Retain the faces and original normals of the solids that stay in use.
  function removeParts(mesh, exclude) {
    const geo = mesh.geometry,
      p = geo.attributes.position,
      ix = geo.index.array
    const keep = [],
      skip = new Uint8Array(p.count),
      v = vec()
    for (let i = 0; i < p.count; i++) skip[i] = exclude(v.fromBufferAttribute(p, i))
    for (let i = 0; i < ix.length; i += 3) {
      const a = ix[i],
        b = ix[i + 1],
        c = ix[i + 2]
      if (!skip[a] || !skip[b] || !skip[c]) keep.push(a, b, c)
    }
    if (!keep.length) base.remove(mesh)
    else if (keep.length < ix.length) geo.setIndex(keep)
  }
  // A spun cowl and a rolled stainless edge surround a deep open throat.
  // A coarse safety grille is recessed below the lip.
  function cowl(g, x, h, z) {
    const cap = local(g, x, h, z)
    lathe(cap, 0x4562a1, [
      [12.16, -9.79],
      [14.45, -8.2],
      [15.34, -7.7],
      [15.51, -6.35],
      [15.22, -3.58],
      [14.68, -2.62],
      [13.2, -2.38],
    ])
    lathe(cap, silver, [
      [15.15, -3.84],
      [15.35, -3.42],
      [15.23, -2.84],
      [14.51, -2.21],
      [11.03, -0.43],
      [10.58, -0.38],
    ])
    lathe(cap, 0xd1d7de, [
      [11.55, -0.84],
      [10.93, -0.33],
      [10.16, 0.19],
      [8.58, 0.34],
      [8.27, 0.17],
      [8.08, -0.27],
      [8.04, -0.83],
    ])
    lathe(cap, coal, [
      [8.08, -0.67],
      [8.02, -1.43],
      [7.95, -7.85],
      [7.73, -8.11],
    ])
    tube(cap, 0x1e2228, 0, -7.42, 0, 8.65, 1.3, 1, 32)
    const fin = shared(
      'bead',
      () =>
        new T.LatheGeometry(
          [
            [15.39, -4.88],
            [15.51, -3.18],
            [15.12, -2.36],
            [13.74, -1.62],
            [13.49, -1.74],
          ].map(p => new T.Vector2(...p)),
          3,
          -0.066,
          0.132,
        ),
    )
    for (let j = 0; j < 12; j++) {
      const a = (PI * j) / 6,
        s = Math.sin(a),
        c = Math.cos(a)
      part(cap, fin, 0x8597ae, 0, 0, 0).rotation.y = a
      box(cap, blue, 15.25 * s, -5.42, 15.25 * c, 1.25, 3.27, 0.64).rotation.y = a
      tube(cap, 0x606d7b, 12.58 * s, -1.19, 12.58 * c, 0.63, 0.94, 1, 6)
    }
    for (const x of [-4, 0, 4]) {
      const span = 2 * Math.sqrt(78 - x * x)
      box(cap, iron, x, -3.71, 0, 0.41, 0.42, span)
      box(cap, iron, 0, -4.1, x, span, 0.42, 0.41)
    }
  }
  // A lined, flared chamber sits in a ribbed casing. The ceramic floor
  // and individual segments of the liner receive light from the core.
  function basin(g, first) {
    const bowl = local(g, first ? 0.28 : 0.15, 0, 0)
    lathe(bowl, coal, [
      [29.34, 70],
      [31.5, 73.6],
      [32.38, 75],
      [32.72, 85],
      [33.1, 87.7],
      [33.1, 90.5],
      [32.13, 92.4],
      [31.4, 94.1],
      [28.36, 94.14],
    ])
    for (const y of [74, 79, 84, 89]) {
      const scale = 1 + (y - 74) * 0.002
      const rib = lathe(bowl, coal, [
        [30.89, -1.31],
        [32.89, -0.76],
        [33.31, 0],
        [32.89, 0.66],
        [30.89, 1.26],
      ])
      rib.position.y = y
      rib.scale.set(scale, 1, scale)
    }
    lathe(bowl, 0x665f50, [
      [31.33, 92.3],
      [32.75, 92.93],
      [32.52, 93.98],
      [31.5, 94.92],
      [29.21, 95.03],
      [28.43, 94.24],
    ])
    lathe(bowl, first ? 0x39352a : 0x171519, [
      [29.78, 94.76],
      [28.77, 94.45],
      [27.7, 91.51],
      [26.3, 86.67],
      [23.15, 83.8],
      [17.71, 82.3],
      [14.57, 81.13],
      [13.2, 80.82],
    ])
    lathe(bowl, coal, [
      [10.83, 80.67],
      [14.93, 80.76],
      [15.4, 84.48],
      [13.08, 85.26],
      [11.93, 84.86],
      [11.55, 81.63],
    ])
    tube(bowl, bright, 0, 81.69, 0, 11.86, 1.59, 1, 32)
    for (let i = 0; i < 16; i++) {
      const a = (PI * i) / 8,
        c = Math.cos(a),
        s = Math.sin(a)
      beam(bowl, 0x574833, vec(23 * s, 83.81, 23 * c), vec(28.81 * s, 94.46, 28.81 * c), 1.01, 1.43)
      box(bowl, iron, 31.43 * s, 94.66, 31.43 * c, 0.84, 1.17, 3.54).rotation.y = a
    }
  }
  // Split the rear glass into paired channels. The two outer coils
  // carry service boxes with folded copper covers and insulated pipes.
  function services(g, name, first) {
    const transom = local(g, 2, 0, -49)
    transom.rotation.y = first ? -0.071 : 0.104
    const reflector = shared('reflector', () => new T.CylinderGeometry(14.38, 14.4, 39.54, 8, 1, true, -0.41, 0.82))
    const copper = 0xb4813f
    box(transom, 0xffae53, 0, 114.6, 14.39, 7.19, 39.46, 1.44).userData.asset = name
    box(transom, 0xffddb5, 0, 114.6, 15.23, 0.69, 39.53, 0.84)
    for (const s of sides) {
      if (!first) part(g, reflector, 0xb7aa9c, 2, 114.2, -49).rotation.y = s < 0 ? -1.09 : 0.86
      box(transom, copper, 4.25 * s, 114.6, 13.89, 1.44, 40.5, 2.4)
      const clamp = local(g, s < 0 ? -36.46 : 36.2, 0, 27)
      clamp.rotation.y = s * (s < 0 ? 1.08 : 1.04)
      const h = s < 0 ? 128.8 : 122.87
      box(clamp, iron, 0, h - 9.14, 17.85, 16.05, 16.9, 9.43)
      box(clamp, 0x263e69, 0, h - 9.74, 22.94, 12.33, 12.52, 1.63)
      box(clamp, copper, 0, h - 0.84, 18.33, 16.88, 1.96, 9.23)
      box(clamp, 0xd1d7de, 0, h + 0.54, 18.33, 13.2, 0.97, 3.55)
      for (const k of sides) {
        box(clamp, 0xc0843d, 0, h + 0.57, 18.33 + 3.29 * k, 16.48, 1.16, 1.26)
        box(clamp, copper, 7.43 * k, h - 9.28, 22.73, 1.32, 16.57, 1.19)
      }
      for (let i = 0; i < 4; i++) box(clamp, iron, 0, h - 14 + i * 2.83, 23.77, 9.81, 1.12, 0.87)
      for (const k of sides) {
        const x = 5.81 * k
        const curve = shared(
          'loop' + h,
          () =>
            new T.TubeGeometry(
              new T.CatmullRomCurve3([
                vec(0, h - 16.5, 18.7),
                vec(0, h - 23, 18.7),
                vec(0, 94, 23.67),
                vec(0, 80, 23.67),
              ]),
              14,
              0.91,
              8,
              false,
            ),
        )
        part(clamp, curve, iron, x, 0, 0)
        tube(clamp, metal, x, h - 18.42, 18.46, 1.92, 3.8, 1, 12)
        tube(clamp, metal, x, 81.7, 23.84, 1.57, 2.83, 1, 12)
      }
    }
  }
  // Tapered silver sections fill the spaces between the cast ribs.
  // Darker sections face the hot chamber on the inner side of each tower.
  function cover(g, s, name) {
    const drum = local(g, 38 * s, 0, 27)
    const sheet = shared(
      'neck',
      () =>
        new T.LatheGeometry(
          [
            [22.81, 82.64],
            [24.48, 83.53],
            [24.42, 84.77],
            [16.22, 93.68],
            [15.27, 93.37],
          ].map(q => new T.Vector2(...q)),
          5,
          -0.211,
          0.422,
        ),
    )
    const skirt = shared(
      'skirt',
      () =>
        new T.LatheGeometry(
          [
            [25.8, 13.69],
            [26.47, 14.18],
            [26.08, 14.95],
            [20.2, 26.24],
            [19.17, 26.46],
          ].map(q => new T.Vector2(...q)),
          5,
          -0.211,
          0.422,
        ),
    )
    const lower = shared('lower', () => new T.CylinderGeometry(20.24, 20.24, 10.22, 28, 1, true, -0.4 * PI, 0.8 * PI))
    part(drum, lower, 0xe2ddd1, 0, 33.15, 0).rotation.y = s * 0.4 * PI
    // Keep the seams clear of the service conduits on each machine.
    const keying = name === '能源站 A' ? -0.021 * s : 0.039 - 0.077 * s
    const finish = s < 0 ? bright : 0xd1d7de
    for (let i = 0; i < 12; i++) {
      const a = (PI * (i + 0.5)) / 6
      const light = s * Math.sin(a) > -0.48
      const plate = part(drum, sheet, light ? finish : iron, 0, 0, 0)
      plate.rotation.y = a + keying
      if (light) plate.userData.asset = name
      if (s * Math.sin(a) > 0.21) part(drum, skirt, 0xd1d7de, 0, 0, 0).rotation.y = a
    }
    lathe(drum, metal, [
      [22.2, 75],
      [24.35, 75.6],
      [24.82, 76.21],
      [24.43, 77.24],
      [22.72, 77.61],
    ])
    lathe(drum, silver, [
      [22.68, 74.55],
      [24.82, 74.77],
      [24.84, 75.36],
      [24.22, 75.83],
    ])
    lathe(drum, silver, [
      [22.67, 40.41],
      [24.31, 40.71],
      [24.46, 41.51],
      [24.19, 42.31],
      [22.75, 42.63],
    ])
    for (const z of [-1, 1]) {
      const a = s * 0.48 + z * 0.74
      tube(drum, metal, 24.34 * Math.sin(a), 57.9, 24.34 * Math.cos(a), 0.8, 31.1, 1, 8)
    }
  }
  // A single cast footing supports the three round housings. The two
  // outboard pads on the casting have recessed hold-down bolts.
  function footing(g, name) {
    const block = shared('casting', () => {
      const p = new T.Shape()
      p.moveTo(2, 81)
      p.bezierCurveTo(16, 81, 27, 73, 32, 62)
      p.lineTo(61, 1)
      p.bezierCurveTo(64, -8, 76, -6, 80, -14)
      p.bezierCurveTo(79, -30, 65, -60, 39, -60)
      p.bezierCurveTo(20, -60, 18, -44, 0, -44)
      p.bezierCurveTo(-18, -44, -20, -60, -39, -60)
      p.bezierCurveTo(-65, -60, -79, -30, -80, -14)
      p.bezierCurveTo(-76, -6, -64, -8, -61, 1)
      p.lineTo(-28, 62)
      p.bezierCurveTo(-23, 73, -12, 81, 2, 81)
      return new T.ExtrudeGeometry(p, {
        depth: 4.85,
        bevelSize: 0.73,
        bevelThickness: 0.54,
        bevelSegments: 2,
        curveSegments: 9,
      })
    })
    const pad = part(g, block, 0x5d5750, 0, 0.68, 0)
    pad.rotation.x = -PI / 2
    pad.userData.asset = name
    for (const s of sides) {
      tube(g, iron, s * 73.25, 6.17, 15.46, 3.54, 0.66, 1, 16)
      tube(g, 0x78512e, s * 73.25, 6.95, 15.46, 2.38, 1.56, 1, 6)
    }
  }
  // The furnace-facing sides of the shafts are protected by bowed copper
  // heat shields. Their folded edges stand clear of the main jackets.
  function shields(g, s) {
    const guard = local(g, 38 * s, 0, 27)
    guard.rotation.y = s < 0 ? 1.315 : -1.22
    const h = s < 0 ? 43.4 : 39.5
    const strip = shared('guard', () => new T.CylinderGeometry(14.21, 14.22, 1, 7, 1, true, -0.33, 0.66))
    part(guard, strip, 0xffdfb8, 0, 94.3 + h * 0.5, 0, 1, h, 1)
    tube(guard, 0x78512e, 4.78 * s, 94.3 + h * 0.5, 13.3, 0.61, h, 1, 8)
    tube(guard, 0x78512e, -4.75 * s, 94.3 + h * 0.5, 13.4, 0.74, h, 1, 8)
  }
  // Fasteners on the front access door and a pair of angle stays
  // supporting the lowest hoop around the hot chamber.
  function hatch(g) {
    box(g, iron, 0, 45, 41.1, 21, 36, 2)
    for (const s of sides) {
      const x = 10.6 * s
      beam(g, iron, vec(5.2 * s, 65, 33.2), vec(13.4 * s, 51.4, 41.8), 3.37, 3.54)
      beam(g, iron, vec(12.4 * s, 21.7, 40.5), vec(x, 47.1, 42.4), 2.52, 2.52)
      for (const h of [25, 35, 45]) tube(g, metal, x, h, 44, 1.42, 1.56, 1, 6).rotation.x = PI / 2
    }
    for (const y of [26, 35, 45, 55, 59]) box(g, metal, 0, y, 42.34, y > 48 ? 15 : 19, 2.19, 2.38)
    box(g, 0x775439, 0, 24, 42.7, 12, 2.36, 2)
  }
  // The two power stations have separate castings. Keep the existing
  // column frames and replace the old closure discs, lining and base.
  const castings = new Set([0x5d5750, 0xb27227, 0xffae53, 0xa2683f, 0x395e9a, 0x17191b])
  for (const [name, u, v] of [
    ['能源站 A', 504.42, 742.39],
    ['能源站 B', 793.07, 918.82],
  ]) {
    const [g] = assembly(u, v)
    const first = name === '能源站 A'
    g.updateMatrix()
    const inv = g.matrix.clone().invert()
    for (const mesh of oldParts(name)) {
      const c = mesh.material.color.getHex()
      if (c === 0x727985) removeParts(mesh, p => p.y > 87)
      if (c === 0x404650) removeParts(mesh, p => p.y > 97)
      if (c === 0x775439)
        removeParts(mesh, p => {
          p.applyMatrix4(inv)
          return p.y > 92 && p.z > -37 && p.z < -33
        })
      if (c === 0x494847)
        removeParts(mesh, p => {
          const h = p.y / g.scale.y
          return h < 8.6 || (h > 77 && h < 79) || (h > 90.12 && h < 91.8)
        })
      if (castings.has(c)) {
        base.remove(mesh)
        continue
      }
      if (c === 0x3c5581 || c === 0xb2b7be) removeParts(mesh, p => p.y > 125)
    }
    for (const obj of [...g.children]) {
      if (!obj.isMesh) continue
      const p = obj.position
      if (p.y > 130 || (p.y >= 82 && p.y < 93) || (Math.abs(p.x) > 52 && p.y > 80)) g.remove(obj)
    }
    for (const s of sides) {
      cover(g, s, name)
      shields(g, s)
    }
    footing(g, name)
    services(g, name, first)
    hatch(g)
    basin(g, first)
    cowl(g, first ? -39.31 : -37.74, first ? 147.19 : 145.67, 27)
    cowl(g, first ? 0.91 : 3.14, first ? 140.47 : 141.4, -49)
    cowl(g, first ? 37.83 : 37.92, first ? 142.64 : 143.49, 27)
  }
  // A return stair leads from the crane apron to a steel landing. The
  // front rail returns at the top tread, leaving the full stair width open.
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
  {
    const name = '装配厂 · 通风塔'
    const g = base.children.find(o => !o.isMesh && o.userData.asset === name)
    g.updateMatrix()
    const inv = g.matrix.clone().invert()
    // The service landing is part of the fan export. Its stairs run
    // towards the crane, perpendicular to the earlier flight.
    for (const mesh of oldParts(name)) {
      mesh.updateMatrix()
      const toLocal = inv.clone().multiply(mesh.matrix)
      const c = mesh.material.color.getHex()
      if (c === 0x5892ef || c === 0xffffff || c === 0x545455 || c === 0x24272a) {
        base.remove(mesh)
        continue
      }
      removeParts(mesh, p => {
        p.applyMatrix4(toLocal)
        return p.z > 0 || (c === 0xb1bcce && p.x < -153 && p.y > 57) || (c === 0x71706e && p.y > 82 && p.y < 85)
      })
    }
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
  }
  // A low spun dome covers the upper end of the crane spindle.
  function bearing(g) {
    lathe(g, 0xa3acb8, [
      [10.43, 131.73],
      [10.82, 132.54],
      [10.14, 133.12],
      [8.65, 133.79],
      [6.68, 134.24],
      [4.12, 134.58],
      [1.27, 134.75],
    ])
    tube(g, silver, 0, 134.52, 0, 1.56, 0.54, 1, 16)
    lathe(g, 0xb88f56, [
      [21.64, 106.13],
      [22.08, 106.82],
      [22.46, 107.88],
      [22.29, 108.31],
    ])
    lathe(g, silver, [
      [18.84, 44.31],
      [20.33, 44.74],
      [20.39, 45.43],
      [18.91, 46.18],
    ])
    const panel = shared('cheek', () => new T.CylinderGeometry(21.79, 21.79, 24.02, 12, 1, true, -0.48, 0.96))
    for (const s of sides) {
      const angle = s < 0 ? 0.21 : PI + 0.21
      const cowl = local(g, 0, 94.6, 0)
      cowl.rotation.y = angle
      part(cowl, panel, 0xd5973f, 0, 0, 0)
      for (const side of sides) {
        box(cowl, 0x694925, 10.19 * side, 0, 19.5, 1.52, 24.83, 1.32).rotation.y = 0.49 * side
        for (const y of [-8, 8]) tube(cowl, 0x78512e, 9.52 * side, y, 20.36, 1.14, 1.02, 1, 6).rotation.x = PI / 2
      }
    }
    // Rolled edges on the blue bearing cap and its lower race.
    lathe(g, silver, [
      [21.27, 127.39],
      [23.43, 127.63],
      [23.44, 128.33],
      [22.29, 128.61],
    ])
    lathe(g, silver, [
      [19.9, 45.34],
      [20.56, 45.47],
      [20.81, 46.13],
      [19.9, 46.27],
    ])
    lathe(g, metal, [
      [22.15, 41.67],
      [22.52, 42.57],
      [22.07, 43.53],
      [20.16, 43.61],
    ])
  }
  const pivotX = 21,
    grabX = 83,
    sheaveRadius = 5.93
  function rod(g, c, a, b, r, n = 24) {
    const mid = a.clone().lerp(b, 0.5),
      v = b.clone().sub(a)
    const m = tube(g, c, mid.x, mid.y, mid.z, r, v.length(), 1, n)
    m.quaternion.setFromUnitVectors(vec(0, 1, 0), v.normalize())
    return m
  }
  // The cross-braced boom is pinned to the spindle. A pair of rams
  // supports the lower chord. The line leaves the sheave vertically.
  function derrick(g, hook, span, pitch) {
    const bronze = 0x78512e,
      ochre = 0xca8331,
      edge = 0xffdb99,
      brace = 0xb27227
    const arm = local(g, pivotX, 98.61, 0)
    const w = 8.56
    arm.rotation.z = pitch
    const axle = (x, z, r, d, c, y = 0) => tube(arm, c, x, y, z, r, d, 1, 24).rotateX(PI / 2)
    axle(0, 0, 8.52, w * 2 + 5, bronze)
    axle(span, 0, 5.99, 9.3, 0x532c17)
    axle(span, 0, 2.52, 2 * w, metal)
    rod(arm, 0x252629, vec(5.89, sheaveRadius, 0), vec(span, sheaveRadius, 0), 0.81, 8)
    const wrap = new T.TorusGeometry(sheaveRadius, 0.81, 8, 16, PI / 2 + pitch)
    part(arm, wrap, 0x252629, span, 0, 0).rotation.z = -pitch
    for (const s of sides) {
      const z = w * s
      for (const y of [8.14, -5.7]) box(arm, ochre, span * 0.5, y, z, span + 5.23, 3.04, 4.35)
      box(arm, edge, span * 0.5, 9.61, z, span + 5.82, 0.94, 5.39)
      box(arm, 0x693619, span * 0.5, 7.16, z + 2.35 * s, span, 1.56, 0.86)
      box(arm, brace, span * 0.5, -4.51, z, span, 1.12, 4.94)
      for (let i = 0; i < 6; i++) {
        const x = (i * span) / 6,
          y = i % 2 ? -5.7 : 8.14
        beam(arm, brace, vec(x, y, z), vec(x + span / 6, 2.44 - y, z), 3.25, 2.81)
        const d = span / 6
        const cross = box(
          arm,
          s < 0 ? edge : 0xd5973f,
          x + d * 0.5,
          8.94 + s * 0.54,
          0,
          1.84,
          0.93,
          Math.hypot(d, w * 2),
        )
        cross.rotation.y = -s * Math.atan2(d, w * 2)
        tube(arm, bronze, x, y, z + 2.3 * s, 0.9, 0.98, 1, 8).rotation.x = PI / 2
      }
      axle(span, 3.26 * s, 7.54, 1.17, 0x532c17)
      axle(span, 3.88 * s, 7.12, 0.83, bronze)
      for (const x of [0, span]) {
        axle(x, z, 7.64, 5.43, ochre, 1.61)
        axle(x, z + 2.87 * s, 5.62, 1.82, bronze)
        axle(x, z + 3.99 * s, 3.92, 0.94, 0x532c17)
        axle(x, z + 4.82 * s, 2.63, 1.28, metal)
        axle(x, z + 5.83 * s, 1.96, 1.14, 0xb88f56)
      }
      const a = vec(15.88, 78.03, 14.67 * s),
        b = vec(58.78, 84.14, 11.31 * s)
      const tip = a.clone().lerp(b, 0.66)
      rod(g, iron, a, tip, 2.83)
      rod(g, metal, tip, b, 1.69)
      rod(g, metal, a.clone().lerp(tip, 0.85), tip, 3.71)
      rod(g, iron, a.clone().add(vec(0, 1, -1.7 * s)), a.clone().add(vec(0, 1, 1.7 * s)), 4.36)
      box(g, 0x694925, b.x, b.y + 1.83, b.z, 4.6, 7.53, 3.56)
      tube(g, iron, b.x, b.y, b.z + 2.23 * s, 1.9, 1.52, 1, 8).rotation.x = PI / 2
      box(g, bronze, 14.56, 95.45, 17.92 * s, 6.19, 16.6, 3.32).rotation.y = 0.65 * s
      const hose = shared(
        'flex' + s,
        () =>
          new T.TubeGeometry(
            new T.CatmullRomCurve3([
              vec(15.62, 94, 18.12 * s),
              vec(15.42, 87.6, 19.6 * s),
              vec(18.49, 80.43, 18.64 * s),
              vec(25.03, 79.55, 14.94 * s),
            ]),
            10,
            1.14,
            8,
            false,
          ),
      )
      part(g, hose, iron, 0, 0, 0)
    }
    const x = grabX + hook.x,
      top = arm.position.y + span * Math.sin(pitch),
      h = 55 + hook.y
    tube(g, 0x252629, x, (top + h) * 0.5, 0, 0.81, top - h, 1, 8)
    const grab = local(g, x, hook.y, 0)
    tube(grab, 0xb88f56, 0, 55.55, 0, 4.96, 2.1, 1, 24)
    tube(grab, metal, 0, 57.16, 0, 2.32, 1.65, 1, 24)
    for (let i = 0; i < 3; i++) {
      const jaw = local(grab, 0, 0, 0)
      jaw.rotation.y = (i * 2 * PI) / 3
      tube(jaw, bronze, 13.11, 32.14, 0, 2.96, 5.17, 1, 24).rotation.x = PI / 2
      tube(jaw, 0xb88f56, 13.11, 32.14, 0, 1.84, 5.98, 1, 24).rotation.x = PI / 2
    }
  }
  {
    const name = '起重机'
    const [g, trim] = assembly(579.11, 597.99)
    const pitch = -0.1117,
      span = 71.12
    const hook = vec(pivotX + span * Math.cos(pitch) + sheaveRadius - grabX, 5.96, 0)
    g.updateMatrix()
    const inv = g.matrix.clone().invert()
    for (const mesh of oldParts(name)) {
      mesh.updateMatrix()
      const toLocal = inv.clone().multiply(mesh.matrix)
      const c = mesh.material.color.getHex()
      if (c === 0xa3acb8) base.remove(mesh)
      if (c === 0xca8331)
        removeParts(mesh, p => {
          p.applyMatrix4(toLocal)
          return p.y > 82 && p.x > 17
        })
      if (c === 0x727985 || c === 0xb27227)
        removeParts(mesh, p => {
          p.applyMatrix4(toLocal)
          return p.y > 84 && p.y < 104
        })
      if (c === 0x232526) removeParts(mesh, p => p.applyMatrix4(toLocal).x > 70)
      // Keep the original three-jaw grab and translate all pieces together.
      if (c === 0xca8331 || c === 0xb27227 || c === 0x775439) {
        const shift = hook.clone().applyMatrix3(new T.Matrix3().setFromMatrix4(toLocal.clone().invert()))
        const attr = mesh.geometry.attributes.position,
          p = vec()
        for (let i = 0; i < attr.count; i++) {
          p.fromBufferAttribute(attr, i).applyMatrix4(toLocal)
          if (p.x > 70 && p.y < 60) {
            p.fromBufferAttribute(attr, i).add(shift)
            attr.setXYZ(i, p.x, p.y, p.z)
          }
        }
        mesh.geometry.computeBoundingSphere()
      }
    }
    for (const child of [...g.children]) {
      const p = child.position
      if (p.y >= 85 && p.y < 106) g.remove(child)
      if (p.x === grabX && p.y < 60) p.add(hook)
    }
    base.remove(trim)
    bearing(g)
    derrick(g, hook, span, pitch)
  }
}
