// Architectural fittings in world units. The Blender meshes enter the same
// instance batches as these parts, so all of them cast shadows in both views.
import * as T from 'three'
import { H, PI, W, ball, base, beam, box, ground, group, part, tube, vec } from '../../engine/kit.js'
{
  const steelwork = 0x6a7280,
    gunmetal = 0x313640,
    blackened = 0x1e2228,
    chrome = 0xcfd4d9
  const enamel = 0x385588,
    cobalt = 0x283b61,
    brass = 0xb4813f
  const sides = [-1, 1]
  const registration = {
    '车库 · 风道 -61': [-30, 2, 0.945],
    '车库 · 风道 61': [-30, 2, 0.945],
    '车库 · 回风塔': [0, 0, 1.08],
    '装配厂 · 通风塔': [3, 4, 0.97],
    起重机: [2, 5, 1.035],
  }
  const pigments = {
    0xffcb4c: 0xbe8438,
    0xffec79: 0xd9a254,
    0xffc25f: 0xf9ae58,
    0xfd9946: 0xf77e32,
    0xf5954a: 0xfc9532,
    0xc67e44: 0xaf5523,
  }

  // The Blender export boosts these alloys into the range reserved for
  // luminous glass. Restore the paint on the tracks, rails and unloading bay.
  for (const mesh of [...base.children]) {
    const asset = mesh.userData.asset
    // These two original low-detail shells include duplicate stacks and chutes.
    // Keep the separately exported Blender exhaust towers and unloading dock.
    if (asset === '精炼厂' || asset === '营房') {
      base.remove(mesh)
      continue
    }
    if (!asset || !/^(装配厂|车库|精炼厂|起重机)/.test(asset)) continue
    if (registration[asset]) {
      const [u, v, height] = registration[asset]
      mesh.position.add(ground(W / 2 + u, H / 2 + v))
      mesh.scale.y = height
    }
    if (asset.startsWith('精炼厂 · 排气塔') || asset.startsWith('精炼厂 · 顶冠')) mesh.scale.y = 0.976
    const color = mesh.material.color.getHex()
    if (asset.startsWith('精炼厂 · 顶冠')) {
      const pivot = mesh.geometry.boundingSphere.center,
        k = color === 0x212425 ? 1.12 : 0.96
      mesh.scale.x = mesh.scale.z = k
      mesh.position.set(pivot.x * (1 - k), 0, pivot.z * (1 - k))
    }
    if (asset === '精炼厂 · 装卸台' && (color === 0x3c4f77 || color === 0x5d84c8)) {
      base.remove(mesh) // Replaced by the curved drive covers below.
      continue
    }
    const pigment = pigments[color]
    if (pigment) mesh.material.color.setHex(pigment)
    // Several dissimilar Blender paints clip to the same white during export.
    // Select the inclined garage deck by height, leaving its raised roof alone.
    if (asset === '车库' && color === 0xffffff && mesh.geometry.boundingSphere.center.y < 23)
      mesh.material.color.setHex(0xd5d6d6)
    if (asset === '精炼厂 · 装卸台') {
      if (color === 0xc6bcae) mesh.material.color.setHex(0xb59076)
      if (color === 0xfdffff) mesh.material.color.setHex(0xb8b4ad)
      // The dock faces world +X. Bring the loose ore to the lip of the bin
      // without moving its frame, pipes, treads or the registered dock anchor.
      if ([0xffc25f, 0xfd9946, 0xf5954a, 0xc67e44].includes(color)) mesh.geometry.translate(11, -1.7, 0)
    }
  }

  function ring(g, paint, x, y, z, r, thickness) {
    const geo = section('ring' + r + '/' + thickness, () => new T.TorusGeometry(r, thickness, 6, 40))
    return part(g, geo, paint, x, y, z).rotateX(PI / 2)
  }
  function rail(g, x, z, endX, endZ, y, h) {
    const n = Math.ceil(Math.hypot(endX - x, endZ - z) / 13)
    for (let i = 0; i <= n; i++)
      tube(g, gunmetal, x + ((endX - x) * i) / n, y + h / 2, z + ((endZ - z) * i) / n, 0.66, h, 1, 6)
    for (const height of [0.49 * h, h]) beam(g, steelwork, vec(x, y + height, z), vec(endX, y + height, endZ), 1.2)
  }

  // Elliptical roof extrusions share unit cylinders, including the concentric
  // joints. The dark core closes the back and the recessed entrance.
  const curvedParts = new Map()
  function section(key, make) {
    if (!curvedParts.has(key)) curvedParts.set(key, make())
    return curvedParts.get(key)
  }
  // Rounded hems and rolled lips provide a continuous range of normals at
  // the sheet edges. Both the silhouette and the glint follow the orbit.
  function roll(g, color, h, r, q, z, t) {
    const geo = section('roll' + r + '/' + t, () => new T.TorusGeometry(r, t, 8, 64, PI))
    return part(g, geo, color, 0, h, z, 1, q, 1)
  }
  function hem(g, color, x, y, z, length, width) {
    const geo = section('edgeHem', () => new T.CylinderGeometry(1, 1, 1, 10))
    const mesh = part(g, geo, color, x, y, z, width, length, width)
    mesh.rotation.x = PI / 2
    return mesh
  }
  function collar(g, paint, x, y, z, r) {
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
  function arch(g, color, x, h, z, r, depth, squash, solid = false) {
    const geo = section('arch' + solid, () => new T.CylinderGeometry(1, 1, 1, 64, 1, !solid, -PI / 2, PI))
    part(g, geo, color, x, h, z, r, depth, r * squash).rotation.x = -PI / 2
  }
  function bezel(g, color, x, h, z, r, thickness, squash) {
    const geo = section('bezel' + r + '/' + thickness, () => new T.RingGeometry(r - thickness, r, 64, 1, 0, PI))
    part(g, geo, color, x, h, z, 1, squash, 1)
  }
  function roof(g, h, r, squash, depth, bays, panels, colors, farColors = colors) {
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
  function rib(g, h, r, squash, z, d, skin, rim) {
    arch(g, skin, 0, h, z, r, d, squash)
    for (const s of sides) {
      arch(g, rim, 0, h, z + s * (d / 2 - 0.65), r + 0.54, 1.3, squash)
      bezel(g, rim, 0, h, z + (s * d) / 2, r + 0.54, 3.8, squash)
      if (d >= 5) roll(g, 0xb7c5d1, h, r + 0.39, squash, z + (s * d) / 2, 0.67)
    }
  }
  function pipe(g, color, points, r, n = 10) {
    for (let i = 1; i < points.length; i++) {
      const a = vec(...points[i - 1]),
        b = vec(...points[i]),
        t = a.clone().lerp(b, 0.5)
      const m = tube(g, color, t.x, t.y, t.z, r, a.distanceTo(b) + 0.35, 1, n)
      m.quaternion.setFromUnitVectors(vec(0, 1, 0), b.sub(a).normalize())
    }
  }
  function crate(g, x, y, z, w) {
    box(g, gunmetal, x, y + w / 2, z, w, w, w)
    for (const s of sides) {
      box(g, steelwork, x + (s * w) / 2, y + w / 2, z, 0.65, w * 0.74, w * 0.7)
      box(g, steelwork, x, y + w / 2, z + (s * w) / 2, w * 0.7, w * 0.74, 0.65)
    }
    box(g, 0x93989b, x, y + w, z, w * 0.77, 0.9, w * 0.77)
  }

  // Ribbed service panels and intake grilles on the sheltered ends. Slats
  // are angled outwards from the wall, with a continuous lower sill.
  function louver(g, x, y, z, w, h, rows) {
    box(g, blackened, x, y, z, w, h, 2.1)
    for (const s of sides) {
      box(g, steelwork, x + (s * w) / 2, y, z - 0.8, 1.7, h + 2, 3)
      box(g, gunmetal, x, y + (s * h) / 2, z - 0.8, w + 2, 2, 4)
    }
    for (let i = 0; i < rows; i++)
      box(g, 0x646e79, x, y + h * ((i + 0.5) / rows - 0.5), z - 1.6, w - 2, (h * 0.67) / rows, 2.2).rotation.x = 0.46
  }
  function serviceEnd(g, depth, width, level) {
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
  function standingSeam(g, h, r, squash, angle, z, length) {
    const px = (r + 0.2) * Math.cos(angle),
      py = h + (r + 0.2) * Math.sin(angle) * squash
    const tilt = Math.atan2(squash * Math.cos(angle), -Math.sin(angle))
    box(g, 0xa0aab6, px, py, z, 0.89, 0.83, length).rotation.z = tilt
    for (const s of sides) tube(g, steelwork, px, py, z + s * (length * 0.5 - 2), 0.9, 1.35, 1, 6).rotation.z = tilt
  }

  // Raised coil covers, collars, feed pipes and ceramic spacers around each
  // energy unit. The reference mesh uses a slightly different scale and yaw
  // at each station, so these fittings share its local transform.
  for (const [u, v, yaw, w, h] of [
    [504.42, 742.39, -0.138, 0.987, 0.984],
    [793.07, 918.82, -0.135, 0.991, 0.988],
  ]) {
    const g = group(u, v, yaw + PI / 4)
    g.scale.set(w, h, w)
    for (const [x, z, height] of [
      [-38, 27, 143],
      [38, 27, 139],
      [2, -49, 139],
    ]) {
      collar(g, 0xbec9d9, x, height + 1.6, z, 15.2)
      ring(g, 0x243650, x, height - 3.8, z, 15.9, 0.97)
      ring(g, 0x8597ae, x, height - 5.3, z, 14.4, 0.74)
      for (let j = 0; j < 12; j++) {
        const a = (PI * j) / 6
        tube(g, 0x606d7b, x + 12.4 * Math.cos(a), height + 2.01, z + 12.4 * Math.sin(a), 0.84, 0.85, 1, 6)
      }
    }
    for (const s of sides) {
      const x = s * 38,
        z = 27
      const shroud = section('shroud', () => new T.CylinderGeometry(1, 1, 1, 22, 1, true, -0.69, 1.38))
      const collar = section('collar', () => new T.CylinderGeometry(1, 1, 1, 24, 1, true, -0.83, 1.66))
      const cap = new T.Group()
      cap.position.set(x, 0, z)
      cap.rotation.y = s * 0.48
      g.add(cap)
      part(cap, collar, gunmetal, 0, 58, 0, 23.65, 33, 23.65)
      part(cap, shroud, 0x293f65, 0, 58, 0, 24.3, 30, 24.3)
      for (const y of [42, 74]) ring(g, 0x6a7280, x, y, z, 24.05, 0.72)
      for (const a of [-0.7, 0.7]) {
        const px = 24.2 * Math.sin(a),
          pz = 24.2 * Math.cos(a)
        tube(cap, steelwork, px, 58, pz, 0.9, 31, 1, 8)
        for (const y of [45, 71]) part(cap, ball, 0x929996, px, y, pz, 1.28, 1.28, 1.28)
      }
      for (const j of [40, 76, 94]) ring(g, gunmetal, x, j, z, j === 94 ? 15.6 : 23.6, 1)
      for (let j = 0; j < 20; j++) {
        const a = (PI * j) / 10
        box(g, 0x665f50, x + 20 * Math.sin(a), 34, z + 20 * Math.cos(a), 1.85, 10, 1.4).rotation.y = a
      }
      for (const offset of [-6, 6])
        pipe(
          g,
          gunmetal,
          [
            [s * 53, 112, z + offset],
            [s * 59, 105, z + offset],
            [s * 61, 96, z + offset],
            [s * 61, 81, z + offset],
          ],
          1.15,
          7,
        )
      for (const j of [17, 30, 43, 56]) {
        const x = s * (16 - j * 0.105)
        box(g, gunmetal, x, j, 34, 4, 8, 7).rotation.z = s * 0.12
        tube(g, 0x897a62, x, j, 38, 1.35, 1.2, 1, 6).rotation.x = PI / 2
      }
      beam(g, gunmetal, vec(16 * s, 11, 34), vec(9 * s, 63, 34), 3, 3)
    }
    for (let i = 0; i < 6; i++) box(g, 0x353639, 0, 15 + i * 9, 39.6, 25 - i, 3.8, 4)
    for (const y of [71, 75, 80]) ring(g, gunmetal, 0, y, 0, 31 - (y - 71) * 0.25, 1.25)
    ring(g, 0x76452c, 0, 83, 0, 14, 1.05)
    // The heated opening narrows towards the bright centre. Small clips
    // hold the flared lining under the upper hoop.
    collar(g, 0xc57840, 0, 82.8, 0, 13.2)
    ring(g, 0x713b21, 0, 82.9, 0, 9.3, 0.57)
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8
      box(g, 0x453e38, 29 * Math.sin(a), 90.9, 29 * Math.cos(a), 1.7, 1.8, 3.8).rotation.y = a
    }
  }

  // Reinstate the rear closures on the industrial halls in their authored
  // Blender local frames. The garage entrance itself stays open.
  {
    const g = group(709.13, 598.47, -0.0046)
    g.scale.set(1.011, 1.006, 1.011)
    serviceEnd(g, 166, 126, 75)
    for (const z of [-167, -94, -78, 2.9]) roll(g, 0x9ca9b9, 75, 70.35, 1, z, 0.86)
    roll(g, 0x666d77, 75, 64.7, 1, 3.2, 1.06)
    // Capped guides and a rubber sill separate the roll-up door from its frame.
    box(g, blackened, 0, 9, 4, 103, 4, 4)
    for (const s of sides) {
      box(g, gunmetal, 53 * s, 42, 6, 5, 69, 6)
      box(g, 0x939597, 51 * s, 42, 9.3, 1.3, 68, 1.2)
      for (let j = 0; j < 7; j++) tube(g, steelwork, 54 * s, 14 + j * 9, 9.4, 1.25, 1.4, 1, 6).rotation.x = PI / 2
    }
    for (let i = 0; i < 18; i++) box(g, 0x73777e, 0, 9.55 + i * 3.5, 4.1, 101, 0.73, 1.5).rotation.x = 0.26
    for (const [a, b] of [
      [3, 78],
      [95, 161],
    ]) {
      for (const k of [1, 2, 3, 5, 6, 7]) standingSeam(g, 75, 69, 1, (k * PI) / 8, -(a + b) / 2, b - a - 1)
      for (const s of sides) {
        // The central ridge is folded over a row of blue inspection panels.
        // Align each lip and tab to the circular barrel, not a horizontal plane.
        const tilt = -s * Math.asin(21 / 69),
          mid = -(a + b) / 2
        hem(g, 0xd4dde2, 16.3 * s, 149.5, mid, b - a, 0.91)
        hem(g, cobalt, 24.6 * s, 139.9, mid, b - a, 1.04)
        for (let i = 0; i < 3; i++) {
          const z = -a - ((i + 0.5) * (b - a)) / 3
          box(g, 0x263e69, 21 * s, 141.65, z, 9.6, 1.45, (b - a) / 3 - 1.6).rotation.z = tilt
          box(g, 0x5075a8, 21 * s, 142.4, z, 7.8, 0.46, (b - a) / 3 - 3.1).rotation.z = tilt
          box(g, 0xb6c1cb, 21 * s, 142.73, z + (b - a) / 6, 10.4, 1.2, 1.56).rotation.z = tilt
        }
        box(g, gunmetal, s * 71, 37, -(a + b) / 2, 4, 3, b - a)
        box(g, steelwork, s * 70, 74, -(a + b) / 2, 4, 2, b - a)
        for (let i = 0; i < 3; i++) {
          const z = -a - ((i + 0.5) * (b - a)) / 3
          for (const y of [40, 69]) box(g, cobalt, s * 69, y, z, 1.4, 1.6, (b - a) / 3 - 3)
          box(g, 0x778698, s * 69, 54, z, 1.3, 25, 1)
          box(g, steelwork, s * 73, 24, z + (b - a) / 6, 2.1, 31, 1.8).rotation.z = s * 0.27
          for (const y of [14, 33]) {
            const x = s * (74 - (y - 25) * 0.27)
            box(g, 0x838991, x, y, z, 1.1, 1.1, (b - a) / 3 - 1.6)
          }
        }
      }
    }
  }
  {
    const g = group(1166.75, 495.77, PI / 2)
    g.scale.setScalar(0.984)
    arch(g, gunmetal, 0, 48, -209, 84, 5, 0.73, true)
    serviceEnd(g, 214, 162, 52)
    roll(g, 0xbdc7cb, 48, 89.7, 0.73, 5.86, 1.03)
    roll(g, 0x687385, 48, 74.9, 0.73, 5.74, 0.91)
    for (const s of sides) {
      hem(g, 0xbac8d5, s * 19.8, 118.35, -116, 187, 0.79)
      hem(g, 0x354c74, s * 22.2, 115.9, -116, 187, 1.11)
      for (let i = 0; i < 6; i++) {
        const z = -45.1 - i * 29
        // Folded lower edge of the blue skylights and the top cover flange.
        const a = PI / 2 + s * 0.69
        hem(g, 0x788897, 91 * Math.cos(a), 48 + 91 * 0.73 * Math.sin(a), z, 23, 0.85)
        hem(g, 0xbecbd3, 91 * Math.cos(a), 48 + 91 * 0.73 * Math.sin(a) + 0.9, z, 22, 0.55)
      }
    }
    for (const z of [-18, -54, -90, -126, -162, -198]) {
      arch(g, gunmetal, 0, 48, z, 75, 4, 0.73)
      for (const s of sides) {
        bezel(g, steelwork, 0, 48, z + 2 * s, 79, 4, 0.73)
        box(g, gunmetal, 74 * s, 34, z, 5, 30, 6)
        box(g, 0x848382, 72 * s, 34, z, 2, 27, 3)
      }
    }
    for (const side of sides) {
      const wall = new T.Group()
      wall.position.set(74 * side, 0, 0)
      wall.rotation.y = (side * PI) / 2
      g.add(wall)
      for (let i = 0; i < 5; i++) {
        const x = (36 + i * 36) * side
        box(wall, 0x57595b, x, 34, 0, 31, 26, 2)
        louver(wall, x, 35, -1, 22, 14, 5)
      }
      box(g, 0xc0843d, 68 * side, 20, -90, 2, 1.6, 176)
      box(g, steelwork, 64 * side, 20, -90, 1.3, 1.9, 176)
    }
    // Interior deck, the raised edge of the opening and panel joints on the ramp.
    box(g, 0x615d58, 0, 19, -125, 143, 1, 154)
    for (let i = 0; i < 6; i++) box(g, 0x424240, 0, 19.65, -58 - i * 27, 127, 0.56, 1.35)
    for (let j = 0; j < 9; j++) {
      const x = -52 + j * 12
      box(g, 0xf7b63e, x, 21.14, -15, 6.4, 0.48, 48).rotation.y = 0.52
      if (j < 8) box(g, 0x35312b, x + 6, 21, -15, 4, 0.46, 48).rotation.y = 0.52
    }
    box(g, gunmetal, 0, 20.7, 13, 122, 1.1, 2.1)
    box(g, steelwork, 0, 21.1, 12, 120, 1, 1.1)
    for (const x of [-16, 16]) box(g, 0x515459, x, 11.44, 42.5, 1.2, 1.26, 62).rotation.x = 0.306
    for (const k of [1, 2, 3, 7, 8, 9])
      for (let i = 0; i < 6; i++) standingSeam(g, 48, 90, 0.73, (k * PI) / 10, -45 - i * 29, 25.5)
    for (const s of sides) {
      box(g, 0x6a6b69, s * 48, 11.4, 43, 1.9, 2, 63).rotation.x = 0.306
      box(g, 0x646e79, s * 95, 7, 5, 27, 6, 21)
      for (let j = 0; j < 8; j++) {
        const point = a => vec(s * (88 + 19 * (1 - Math.cos(a))), 47 - 39 * Math.sin(a), 6)
        beam(g, 0x9ca5ad, point((PI * j) / 16), point((PI * (j + 1)) / 16), 10, 16)
      }
      for (const y of [28, 34]) {
        const side = s * 94
        pipe(
          g,
          0x918060,
          [
            [side * 0.93, y, -34],
            [side, y, -43],
            [side, y, -194],
            [side * 0.93, y, -202],
          ],
          1.65,
        )
        for (let j = 0; j < 7; j++) tube(g, gunmetal, side, y, -49 - j * 23, 2.22, 2.1, 1, 8).rotation.x = PI / 2
      }
      for (let j = 0; j < 4; j++)
        for (const x of [13, 45]) {
          const z = 17 + j * 17
          tube(g, steelwork, s * x, 25.05 - 0.316 * z, z, 0.9, 1, 1, 6).rotation.x = 0.306
        }
    }
  }
  // The crane sits on a scalloped bearing race above a bolted foundation.
  {
    const g = group(579.11, 597.99, PI / 4 - 0.629)
    g.scale.set(0.976, 1.035, 0.976)
    for (let i = 0; i < 20; i++) {
      const a = (PI * i) / 10
      box(g, blackened, 28.5 * Math.sin(a), 17, 28.5 * Math.cos(a), 4.6, 15, 4).rotation.y = a
      tube(g, steelwork, 30 * Math.sin(a), 27, 30 * Math.cos(a), 0.97, 1.5, 1, 6)
      box(g, i % 2 ? 0x3e6089 : 0x254375, 22.94 * Math.sin(a), 119.5, 22.94 * Math.cos(a), 5.36, 11, 1.21).rotation.y =
        a
    }
    for (const [y, r] of [
      [12, 29],
      [26, 31],
      [34, 28],
      [41, 25],
    ])
      ring(g, gunmetal, 0, y, 0, r, 1)
    for (const [y, r, paint] of [
      [39, 26, steelwork],
      [81, 21, 0x714825],
      [108, 22, brass],
      [113, 23, cobalt],
      [125, 23.3, 0x738eae],
      [128, 21, chrome],
      [132, 13, 0x778698],
    ])
      ring(g, paint, 0, y, 0, r, 0.76)
    for (const s of sides) {
      for (const x of [22, 79]) {
        tube(g, 0x78512e, x, 94, 11.4 * s, 5.6, 1.6, 1, 18).rotation.x = PI / 2
        tube(g, 0xd5973f, x, 94, 12.4 * s, 4.2, 1.4, 0.78, 12).rotation.x = PI / 2
        tube(g, 0x5c5144, x, 94, 13.2 * s, 1.82, 1.35, 1, 6).rotation.x = PI / 2
      }
      pipe(
        g,
        0xf1ba6d,
        [
          [22, 103.7, 7.8 * s],
          [81, 103.7, 7.8 * s],
        ],
        0.89,
        8,
      )
      pipe(
        g,
        0x79502c,
        [
          [22, 85.7, 7.8 * s],
          [81, 85.7, 7.8 * s],
        ],
        0.76,
        8,
      )
      for (let k = 0; k < 6; k++) {
        const x = 27 + k * 9.7
        for (const y of [87, 102]) tube(g, 0x80562e, x, y, s * 8.75, 1, 1.52, 1, 6).rotation.x = PI / 2
      }
    }
    for (let i = 0; i < 8; i++) {
      const a = (PI * i) / 4
      for (const y of [50, 73])
        box(g, 0x694925, 19.5 * Math.sin(a), y, 19.5 * Math.cos(a), 4.1, 2.1, 2.4).rotation.y = a
    }
    for (const y of [46, 49, 53]) ring(g, 0x775436, 83, y, 0, y === 46 ? 8 : 5.5, 0.7)
  }
  for (const [u, v] of [
    [908.87, 436.57],
    [995.13, 393.43],
  ]) {
    const g = group(u, v, -PI / 2)
    g.scale.y = 0.945
    // The intake faces -X in its own frame.
    const side = new T.Group()
    side.position.x = -37.6
    side.rotation.y = PI / 2
    g.add(side)
    for (const y of [34, 80]) louver(side, 0, y, 0, 35, 28, 8)
    for (const s of sides) box(side, cobalt, s * 23, 62, 0, 3, 98, 3)
  }
  {
    const g = group(713, 601)
    g.scale.y = 0.97
    for (const z of [-41, -116]) {
      const side = new T.Group()
      side.position.set(-191, 0, z)
      side.rotation.y = PI / 2
      g.add(side)
      for (const y of [36, 82]) louver(side, 0, y, 0, 33, 30, 9)
      for (const s of sides) box(side, cobalt, s * 24, 60, 0, 2, 96, 3)
      for (const r of [12, 22, 28]) ring(g, gunmetal, -109, 74, z, r, 0.57)
    }
  }

  // Fit the tapered refinery stacks in their original Blender frames.
  // The bands rotate with their own stacks during assembly registration.
  for (const [u, v, suffix] of [
    [570, 233, ''],
    [644, 195, '.001'],
  ]) {
    const g = group(u, v)
    g.userData.asset = '精炼厂 · 排气塔' + suffix
    g.scale.y = 1.135 * 0.976
    for (const [y, r, color, size] of [
      [12, 42.4, blackened, 1.3],
      [15, 42, steelwork, 0.78],
      [29, 43.6, gunmetal, 1.15],
      [34, 43.4, 0x979fa6, 0.81],
      [52, 45.4, gunmetal, 1.1],
      [66, 32.8, cobalt, 1.18],
      [72, 32.1, 0x354c78, 1.24],
      [74, 30, steelwork, 0.79],
      [96, 21, gunmetal, 0.89],
      [108, 18.3, gunmetal, 0.8],
      [119, 18.4, gunmetal, 0.83],
      [130, 18.6, steelwork, 0.68],
      [141, 19.2, 0x647787, 0.78],
    ]) {
      ring(g, color, 0, y, 0, r, size)
    }
    for (let i = 0; i < 20; i++) {
      const a = (i * PI) / 10,
        s = Math.sin(a),
        c = Math.cos(a)
      box(g, 0x373a3d, 41.9 * s, 42.5, 41.9 * c, 8.85, 13, 1.33).rotation.y = a
      box(g, 0x777d81, 42.7 * s, 42.5, 42.7 * c, 5.38, 11.8, 1.21).rotation.y = a
      beam(g, 0x707982, vec(45.75 * s, 52.4, 45.75 * c), vec(32.4 * s, 66, 32.4 * c), 0.84)
      if (i % 2 === 0) beam(g, 0x3b414a, vec(29 * s, 74, 29 * c), vec(20.3 * s, 95.7, 20.3 * c), 1.38)
    }
    const top = group(u - 1, v + 2)
    top.userData.asset = '精炼厂 · 顶冠' + suffix
    top.scale.y = 0.976
    ring(top, 0xe3e6e5, 0, 175.8, 0, 11.86, 0.74)
    ring(top, 0x8995a0, 0, 168.6, 0, 18.9, 0.76)
  }

  // Refinery. Its local +Z axis runs from the exhaust towers through the
  // ore hopper to the twin steel ramps already present in the Blender dock.
  {
    const g = group(686, 252, PI / 2),
      h = 21,
      r = 86,
      q = 0.894
    box(g, 0x57534c, 0, 2.4, -59, 194, 5, 199)
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 5; j++) box(g, 0x686459, (i - 2) * 38.6, 5, -59 + (j - 2) * 39.6, 37.9, 1, 38.8)
    roof(g, h, r, q, 70, 2, 8, [0xa4aeb9, 0x939fae, 0xa0abb5], [0xd5d9dc, 0xcad3dc, 0xd1d8dd])
    // Split the roof flashing at the ventilated ridge. The outside edge
    // has a rolled aluminium return, the side by the stacks a wider clamp.
    for (const s of sides) {
      const width = s > 0 ? 3.9 : 6.4
      const band = section(
        'halfRib' + s,
        () => new T.CylinderGeometry(1, 1, 1, 40, 1, true, s > 0 ? 0 : -PI / 2, PI / 2),
      )
      const lip = section('halfBead' + s, () => new T.TorusGeometry(r + 1.6, 0.59, 8, 40, PI / 2))
      const end = section('halfEnd' + s, () => new T.RingGeometry(r - 1.6, r + 1.68, 40, 1, s > 0 ? 0 : PI / 2, PI / 2))
      for (const z of [-70, -35, 0]) {
        part(g, band, s > 0 ? 0xdce1df : 0x414953, 0, h, z, r + 1.5, width, (r + 1.5) * q).rotation.x = -PI / 2
        for (const k of sides) {
          const edge = z + (k * width) / 2
          part(g, end, s > 0 ? 0xb7c3d2 : steelwork, 0, h, edge, 1, q, 1)
          part(g, lip, s > 0 ? 0xd2d8d9 : 0x8c99a3, 0, h, edge, 1, q, 1).rotation.y = s > 0 ? 0 : PI
        }
      }
    }
    bezel(g, gunmetal, 0, h, 3.6, r, 10, q)
    bezel(g, cobalt, 0, h, 3.9, r - 6, 5, q)
    bezel(g, steelwork, 0, h, 4.2, r - 7, 1, q)
    for (let i = 0; i < 17; i++) {
      const a = ((i + 0.5) * PI) / 17
      tube(g, 0x959b9d, (r - 2) * Math.cos(a), h + (r - 2) * Math.sin(a) * q, 4.2, 1.05, 1.4, 1, 6).rotation.x = PI / 2
    }
    box(g, cobalt, 0, 50, 2, 80, 54, 4)
    for (let j = 0; j < 10; j++) box(g, 0x4f535d, 0, 32 + 4 * j, 5, 62, 2.4, 1.8).rotation.x = 0.18
    box(g, steelwork, 0, 71, 5, 66, 2.5, 3.8)
    for (const s of sides) {
      box(g, gunmetal, s * 32, 51, 5, 4, 42, 4)
      box(g, steelwork, s * 30, 51, 7, 1.3, 40, 1.8)
    }
    for (const s of sides) {
      box(g, gunmetal, s * 82, 13, -34, 14, 18, 78)
      box(g, cobalt, s * 55, 30, 3, 7, 48, 7)
      box(g, steelwork, s * 58, 31, 7, 3, 46, 3)
      box(g, enamel, s * 38, 36, 3, 24, 51, 6)
      box(g, blackened, s * 36, 40, 7, 22, 32, 3)
      for (let i = 0; i < 9; i++) box(g, steelwork, s * 36, 26 + i * 3.5, 9, 20, 1.6, 1.5).rotation.x = 0.28
      // Short curved housings at both sides of the hopper.
      const cover = new T.Group()
      cover.position.set(65 * s - 5, 0, 39)
      cover.rotation.y = PI / 2
      g.add(cover)
      arch(cover, 0x3b5586, 0, 10, 0, 29, 33, 0.93, true)
      for (const z of [-14, 0, 14]) rib(cover, 10, 29.8, 0.93, z, 2, cobalt, steelwork)
      box(cover, cobalt, 0, 8, 0, 57, 6, 33)
      box(cover, cobalt, 20, 20, 0, 33, 30, 33)
      box(cover, enamel, 19, 37, 0, 35, 5, 34)
      box(cover, cobalt, 19, 40, 0, 24, 1.6, 23)
    }
    // Raised ridge with three capped inspection ports.
    box(g, cobalt, 0, 94, -35, 43, 9, 105)
    box(g, enamel, 0, 99, -35, 42, 3, 104)
    box(g, 0xbcc6ce, 0, 100.8, -35, 38, 1.6, 100)
    for (const s of sides) {
      hem(g, 0xbcc9da, 19.3 * s, 101.2, -35, 101, 0.91)
      hem(g, 0x435f8a, 21.5 * s, 97, -35, 105, 1.2)
    }
    for (const z of [-70, -35, 0]) {
      tube(g, gunmetal, 0, 103, z, 12, 4)
      tube(g, steelwork, 0, 105, z, 11, 2, 0.94)
      tube(g, chrome, 0, 107, z, 10, 2.5, 0.8)
      ring(g, 0x7d8ca1, 0, 105.5, z, 10.2, 0.82)
      ring(g, 0xcfd4d9, 0, 108.1, z, 8.12, 0.51)
    }
    // Flanged delivery pipes bend into the wall above the hopper.
    for (const [x, y, z] of [
      [-1, 86, 35],
      [11, 82, 35],
      [30, 67, 39],
    ]) {
      const path = [
        [x, y, 1],
        [x, y, z - 15],
      ]
      for (let i = 1; i <= 8; i++) {
        const a = (PI * i) / 16
        path.push([x, y - 15 + 15 * Math.cos(a), z - 15 + 15 * Math.sin(a)])
      }
      path.push([x, 35, z])
      pipe(g, 0x899099, path, 3.7, 14)
      for (const lift of [44, y - 16]) tube(g, chrome, x, lift, z, 4.75, 2)
      for (const depth of [6, 17]) tube(g, steelwork, x, y, depth, 5, 3).rotation.x = PI / 2
    }
    for (const [x, z] of [
      [-91, -21],
      [-92, -3],
      [-91, 16],
      [-75, 17],
    ])
      crate(g, x, 5.5, z, 16)
    for (const offset of [0, 12]) {
      const x = -114 + offset
      pipe(
        g,
        0x949795,
        [
          [x, 2, -129],
          [x, 30, -129],
          [x + 3, 36, -129],
          [x + 9, 39, -129],
          [-78, 39, -129],
        ],
        3.1,
      )
    }
  }

  // A small steel service chest sits outside the refinery foundation,
  // beside the twin feed lines. Its legs straddle the paving joint.
  {
    const chest = group(519, 283, 0.21)
    for (const z of [-5.7, 5.7]) box(chest, 0x423e37, 0, 1.63, z, 19, 3.54, 2.4)
    box(chest, 0x525143, 0, 9.3, 0, 20, 13.4, 16)
    box(chest, 0x716c5b, 0, 16.3, 0, 21, 1.33, 16.8)
    for (const x of [-7, 7]) {
      box(chest, 0x484739, x, 16.98, 0, 1.42, 0.66, 16.52)
      box(chest, 0x4a473b, x, 9.8, 8, 1.42, 14, 0.68)
      box(chest, 0x989582, x, 14.4, 8.48, 2.21, 2.4, 0.84)
    }
  }

  // The ore from the exported Blender dock needs a hopper beneath it.
  // This frame uses the same tilted deck and side rails as that dock.
  {
    const g = group(717, 273, PI / 2)
    box(g, 0x443630, 0, 18, -18, 94, 26, 52)
    box(g, 0xa05e34, 0, 30, -18, 95, 3, 52)
    box(g, 0x785844, 0, 28, 8, 92, 10, 3)
    box(g, 0x9f7756, 0, 33, 8, 94, 2, 3.5)
    // Smaller fragments settle against the leading edge of the bin. Keep
    // their bases in the fill and leave the scene-wide random stream alone.
    const chips = [0x9c4823, 0xe07832, 0xc45c20, 0xf4a047]
    for (let i = 0; i < 78; i++) {
      const x = (((i * 43) % 79) - 39) * 1.02,
        z = 5.6 - ((i * 17) % 29) * 0.44
      const radius = 1.16 + 0.54 * Math.cos(i * 2.39)
      part(g, ball, chips[i % 4], x, 32.2 + radius * 0.42, z, radius, 1.55 + radius * 0.34, radius * 0.92).rotation.set(
        i * 0.89,
        i * 0.47,
        i * 1.07,
      )
    }
    // Folded threshold joining the bin to the sloping deck.
    box(g, 0x9c775d, 0, 26.35, 11.75, 58, 1.7, 9.3).rotation.x = 0.94
    box(g, 0xd1ae85, 0, 29.88, 9.45, 58, 1.2, 1.65)
    for (const side of sides) {
      box(g, steelwork, 46 * side, 31, -18, 3.2, 6, 53)
      box(g, 0x887d72, 29 * side, 15.2, 29, 2.5, 1.5, 65).rotation.x = 0.34
      for (let j = 0; j < 14; j++) {
        const z = 57 - 4.5 * j,
          y = 6 + j * 1.52
        box(g, 0xdbcdb7, 39 * side, y + 0.83, z + 0.94, 14.4, 0.86, 0.92).rotation.x = 0.34
      }
      for (let j = 0; j < 9; j++) {
        const z = 4 + 6.6 * j
        tube(g, 0x998473, 25 * side, 26 - 0.354 * z, z, 0.98, 1.4, 1, 6).rotation.x = 0.34
      }
    }
    for (let i = -4; i <= 4; i++) box(g, 0x684d3b, i * 10, 28, 10, 2, 9, 2)
    for (const z of [6, 33, 58]) box(g, 0x4e4038, 0, 25.45 - 0.354 * z, z, 54, 1.1, 1.5).rotation.x = 0.34
  }

  // Twin dormitories share the same entrance profile. Each door is recessed
  // into a short arched vestibule with a split shutter, sill and step.
  {
    const foundation = group(333, 397)
    box(foundation, 0x514f48, 0, 2.4, -41, 216, 4.8, 146)
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++)
        box(foundation, 0x666259, (i - 2.5) * 35.9, 5, -41 + (j - 1.5) * 36.3, 35.1, 1.1, 35.6)
    for (const s of sides) {
      const g = new T.Group()
      g.position.set(s * 51, 0, 0)
      foundation.add(g)
      const h = 37,
        r = 45,
        q = 1,
        d = 105
      roof(g, h, r, q, d, 4, 6, [0xd3dce2, 0xc6d0dd, 0xc2ced8])
      serviceEnd(g, d, 83, h)
      for (const z of [-17, -96]) {
        rib(g, h, r + 2, q, z, 9, enamel, steelwork)
        for (let i = 1; i < 12; i++) {
          const a = (i * PI) / 12
          tube(g, chrome, (r + 2) * Math.cos(a), h + (r + 2) * Math.sin(a), z, 0.9, 1.3, 1, 6).rotation.z = a - PI / 2
        }
      }
      rib(g, h, r + 1, q, -54, 2, gunmetal, steelwork)
      rib(g, h, r + 1, q, -d, 3, cobalt, gunmetal)
      box(g, enamel, 0, 84, -56, 16, 5, 109)
      box(g, chrome, 0, 87, -56, 14, 2, 108)
      for (const k of sides) {
        hem(g, 0xb9cbe0, k * 7, 87.6, -56, 108, 0.8)
        hem(g, 0x4871ac, k * 8.2, 84.6, -56, 109, 0.92)
      }
      for (let j = 0; j < 8; j++) {
        box(g, 0x969da7, 0, 88.25, -8 - j * 13.8, 6, 0.84, 1)
        for (const k of sides) tube(g, steelwork, k * 5, 88.3, -8 - j * 13.8, 0.65, 0.95, 1, 6)
      }
      for (const k of sides) {
        box(g, gunmetal, k * 44, 18, -53, 7, 30, 106)
        box(g, enamel, k * 46, 35, -52, 6, 6, 105)
        box(g, steelwork, k * 46, 38, -52, 7, 1.7, 105)
        box(g, steelwork, k * 44, 12, -52, 9, 10, 106)
        for (let j = 0; j < 5; j++) {
          const z = -12 - j * 20
          box(g, cobalt, k * 48, 23, z, 3.8, 26, 17)
          box(g, blackened, k * 50, 24, z, 1.4, 23, 11)
          box(g, 0x419879, k * 51, 24, z, 1.4, 19, 7)
          box(g, 0x6bb18c, k * 51.6, 24, z, 1, 18, 2)
          box(g, gunmetal, k * 50, 21, z + 9, 4, 30, 3)
        }
        box(g, steelwork, k * 40, 20, 1, 10, 30, 12)
        box(g, gunmetal, k * 40, 12, 4, 12, 13, 16)
        box(g, brass, k * 42, 34, 4, 8, 2, 10)
      }
      // The front arch is stepped in depth so that the lips catch the sun.
      rib(g, h, 46, 1, 0, 5, steelwork, gunmetal)
      bezel(g, brass, 0, h, 2.7, 46, 2.5, 1)
      bezel(g, gunmetal, 0, h, 3, 43.5, 8, 1)
      bezel(g, blackened, 0, h, 3.2, 35.5, 6, 1)
      arch(g, gunmetal, 0, 28, 5, 28, 10, 1, true)
      bezel(g, steelwork, 0, 28, 10.15, 27, 3, 1)
      arch(g, blackened, 0, 28, 10.4, 23, 0.9, 1, true)
      box(g, blackened, 0, 17, 9, 47, 24, 5)
      for (let j = 0; j < 15; j++) {
        const y = 8 + j * 2.7
        const span = Math.sqrt(21 * 21 - Math.max(0, y - 28) ** 2)
        for (const k of sides)
          box(g, j % 3 ? 0x535a5e : 0x666b70, (k * span) / 2, y, 11.8, span - 1.7, 1.6, 1.2).rotation.x = 0.24
      }
      box(g, gunmetal, 0, 27, 12.4, 2.1, 41, 2)
      for (const k of sides) {
        box(g, gunmetal, k * 24, 17, 9, 6, 24, 8)
        box(g, steelwork, k * 24, 28, 10, 6, 1.7, 7)
        box(g, cobalt, k * 31, 24, 5, 7, 18, 7)
      }
      box(g, 0x444442, 0, 6, 22, 53, 4, 25)
      box(g, steelwork, 0, 5, 34, 51, 2, 4)
      for (let i = -2; i <= 2; i++) box(g, 0xb28b43, i * 9, 8.35, 22, 4.7, 0.7, 21).rotation.y = -0.43
    }
    for (const z of [-46, -29, -12, 5]) {
      tube(foundation, 0x63594b, 110, 12, z, 6.6, 19, 1, 16)
      for (const y of [5, 14, 21]) tube(foundation, gunmetal, 110, y, z, 6.9, 1, 1, 16)
      tube(foundation, 0x958975, 110, 22, z, 6.2, 1.5, 1, 16)
      tube(foundation, blackened, 112, 23, z, 1, 1, 1, 8)
    }
  }

  // Fold each band of cloth around the same 3D surface. The two sides of the
  // stitched badges follow the local folds, including when viewed from behind.
  function cloth(g, top, width, height, striped) {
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
        const c = !striped || (i < 16 && j < 7) ? blueCloth : j % 2 ? ivory : red
        const u = i / cols,
          r = (i + 1) / cols,
          v = j / rows,
          b = (j + 1) / rows
        quad(c, point(u, v), point(r, v), point(r, b), point(u, b))
      }
    for (const side of sides) {
      const pt = (x, y) => point(x, y, side * 0.33)
      if (striped) {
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
  standard(346, 675, 16, 236, 73, 34, true)
  standard(333, 332, 126, 194, 52, 25)
  standard(975, 397, 126, 213, 41, 20, false, 422)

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
  {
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
