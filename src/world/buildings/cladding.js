// Formed sheet metal, structural trim and service fittings.
import * as T from 'three'
import { PI, base, box, ground, mat, part, tube, vec } from '../../engine/kit.js'
;(() => {
  const garage = base.children.find(o => o.isGroup && o.position.distanceToSquared(ground(1166.75, 495.77)) < 0.001)
  const carrier = garage.children.find(o => o.isGroup && o.position.x === 0 && o.position.z === 0)
  const barracks = base.children.find(o => o.isGroup && o.position.distanceToSquared(ground(333, 397)) < 0.001)
  const houses = barracks.children.filter(o => o.isGroup && Math.abs(o.position.x) === 51)
  const sides = [-1, 1]
  const steel = 0x6a7280,
    alloy = 0x899199,
    zinc = 0xb3bac0,
    iron = 0x34363b,
    dark = 0x22252a
  function node(g, x = 0, y = 0, z = 0) {
    const n = new T.Group()
    n.position.set(x, y, z)
    g.add(n)
    return n
  }
  function rod(g, c, a, b, r, n = 16) {
    const mid = a.clone().lerp(b, 0.5),
      line = b.clone().sub(a)
    const m = tube(g, c, mid.x, mid.y, mid.z, r, line.length(), 1, n)
    m.quaternion.setFromUnitVectors(vec(0, 1, 0), line.normalize())
    return m
  }
  function old(asset) {
    return base.children.filter(m => m.isMesh && m.userData.asset === asset)
  }
  function omit(mesh, predicate) {
    const geo = mesh.geometry,
      p = geo.attributes.position,
      indices = geo.index.array
    const keep = [],
      skip = new Uint8Array(p.count),
      v = vec()
    for (let i = 0; i < p.count; i++) skip[i] = predicate(v.fromBufferAttribute(p, i), i)
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i],
        b = indices[i + 1],
        c = indices[i + 2]
      if (!skip[a] || !skip[b] || !skip[c]) keep.push(a, b, c)
    }
    if (!keep.length) base.remove(mesh)
    else if (keep.length < indices.length) geo.setIndex(keep)
  }
  // A coved bend joins the rear tower to its inlet. Close both cheeks
  // all the way down to the mounting plate.
  {
    const name = '车库 · 风道 61'
    const g = new T.Object3D()
    g.position.copy(ground(995.13, 393.43))
    g.rotation.y = -PI / 2
    g.scale.y = 0.945
    g.userData.asset = name
    base.add(g)
    g.updateMatrix()
    // Retain the bevels on the original lid. At the shared joint the
    // lower face of the lid and the top of the old side rails face opposite ways.
    for (const m of old(name)) {
      const c = m.material.color.getHex()
      if (c === 0x5892ef || c === 0x636d7c || c === 0x5d84c8) {
        base.remove(m)
        continue
      }
      // The old inspection boss was proud of the new skin by four units.
      // It is a disconnected solid, separate from the tall supports.
      if (c === 0x3c4f77) omit(m, p => p.z > -274 && p.y < 30)
      if (c === 0xb1bcce) omit(m, (p, i) => p.y < 108.99 || (p.y < 109.01 && m.geometry.attributes.normal.getY(i) > 0))
    }
    function shell(points, width) {
      const profile = new T.Shape(points)
      return new T.ExtrudeGeometry(profile, { depth: width, bevelEnabled: false })
    }
    const v = (x, y) => new T.Vector2(x, y)
    const round = new T.CubicBezierCurve(v(29.5, 14), v(29.5, 49), v(24, 66.2), v(16, 73))
    const bend = new T.CubicBezierCurve(v(16, 73), v(5, 82.45), v(-18, 92.9), v(-18, 103))
    const outline = [
      v(-21, 11.4),
      v(29.5, 11.4),
      ...round.getPoints(26),
      ...bend.getPoints(21).slice(1),
      v(-18, 110),
      v(-21, 110),
    ]
    part(g, shell(outline, 44), 0x3c4f77, 0, 0, -22)
    function sheet(curve, width, depth) {
      const inboard = [],
        outer = []
      for (let j = 0; j <= 32; j++) {
        const t = j / 32,
          p = curve.getPoint(t),
          d = curve.getTangent(t)
        const n = v(d.y, -d.x)
        inboard.push(p.clone().addScaledVector(n, -0.86))
        outer.unshift(p.clone().addScaledVector(n, depth))
      }
      return shell(inboard.concat(outer), width)
    }
    part(g, sheet(round, 44.4, 1.3), 0x636d7c, 0, 0, -22.2)
    part(g, sheet(bend, 44.6, 1.3), 0x5892ef, 0, 0, -22.3)
    box(g, 0x5892ef, -18.48, 106.4, 0, 3.54, 8.48, 44.6)
    const seam = sheet(round, 4.1, 3.21),
      rim = sheet(bend, 4.34, 3.29)
    for (const z of [-22, 0, 22]) part(g, seam, 0x5d84c8, 0, 0, z - 2.05)
    for (const s of sides) {
      part(g, rim, 0xffffff, 0, 0, s * 22.2 - 2.17)
      box(g, 0xb1bcce, -17.24, 106.3, s * 22.2, 5.08, 8.31, 4.42)
      box(g, 0x385b96, 28.95, 14, 21.6 * s, 6.43, 5.63, 5.09)
      box(g, 0x636d7c, 4, 20.2, s * 22.46, 30, 16.3, 1.26)
      for (const y of [14.2, 26.2])
        for (const x of [-9, 17]) tube(g, 0xb1bcce, x, y, s * 23.29, 0.94, 1.08, 1, 6).rotation.x = PI / 2
    }
    box(g, 0x636d7c, 28.7, 13.07, 0, 4.16, 4.3, 44.8)
    const a = vec(-17.32, 97.27, -2),
      b = vec(38.26, 97.27, -16.93)
    // Seat both ends within the housing walls beneath the collars.
    rod(g, 0x385b96, a.clone().lerp(b, -0.022), b.clone().lerp(a, -0.072), 6.64, 24)
    for (const d of [0.24, 0.76]) rod(g, 0x3c4f77, a.clone().lerp(b, d), a.clone().lerp(b, d + 0.053), 8.15, 24)
    g.traverse(o => {
      if (o.isMesh) o.userData.asset = name
    })
  }
  // Sweep a closed section around a curved edge. Separate runs at the
  // folds keep the width of the rolled lips visible against the light.
  const profiles = new Map()
  function mould(key, section, bend, count = 48) {
    if (profiles.has(key)) return profiles.get(key)
    const p = [],
      indices = []
    for (let i = 0; i < section.length; i++) {
      const a = section[i],
        b = section[(i + 1) % section.length]
      for (let j = 0; j <= count; j++) {
        const k = p.length / 3
        for (const v of [a, b]) p.push(...bend(v[0], v[1], (PI * j) / count))
        if (j < count) indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
      }
    }
    const ends = T.ShapeUtils.triangulateShape(
      section.map(a => new T.Vector2(...a)),
      [],
    )
    for (const angle of [0, PI]) {
      const k = p.length / 3
      for (const a of section) p.push(...bend(a[0], a[1], angle))
      for (const [a, b, c] of ends) indices.push(k + a, k + (angle ? c : b), k + (angle ? b : c))
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    profiles.set(key, geo)
    return geo
  }
  function bay(r, z, a) {
    const u = Math.max(0, Math.min(1, (z + 26) / 29)),
      t = u * u * (3 - 2 * u)
    const x = r * Math.cos(a),
      q = (1 - (0.108 + 0.00076 * x) * t) * 0.73
    return [x - (3.35 + 0.014 * x) * t, 48 + (r * q - Math.max(0, 72 - r) * 0.61) * Math.sin(a), z]
  }
  // The sliding door runs on an inner channel, just inside the fascia.
  {
    const section = [
      [67.4, 1.42],
      [67.42, 7.77],
      [66.72, 8.65],
      [63.2, 8.65],
      [61.93, 7.95],
      [61.93, -1.34],
      [64.82, -1.34],
      [65.1, 1.42],
    ]
    part(garage, mould('channel', section, bay, 64), iron, 0, 0, 0)
    const lip = [
      [65.8, 8.51],
      [65.66, 9.12],
      [65.2, 9.54],
      [64.21, 9.54],
      [63.82, 9.2],
      [63.57, 8.5],
    ]
    part(garage, mould('return', lip, bay, 64), 0x313640, 0, 0, 0)
    for (const s of sides) {
      const x = 64 * s - 3.35
      box(garage, iron, x, 36.28, 3.8, 6.45, 23.66, 10.06)
      box(garage, 0x313640, x, 36.28, 8.9, 1.89, 23.66, 1.14)
    }
  }
  // Keep the paired straps, fasteners and cap on the same roof radius.
  function vault(r, z, a) {
    return [r * Math.cos(a), 37 + r * Math.sin(a), z]
  }
  for (const g of houses) {
    for (const m of [...g.children]) {
      if (!m.isMesh) continue
      const c = m.material.color.getHex(),
        p = m.position
      if (m.geometry.type === 'TorusGeometry' && p.z === -2.5) {
        g.remove(m)
        continue
      }
      if (m.geometry.type === 'RingGeometry' && p.z === -2.5) m.scale.x = m.scale.y = 0.99
      if (m.geometry.type === 'CylinderGeometry' && p.z === -1.85) m.scale.x = m.scale.z = 46.12
      if (m.geometry.type === 'RingGeometry' || (m.geometry.type === 'CylinderGeometry' && m.scale.x > 45)) {
        if (c === steel || c === 0x313640) {
          if (p.z <= -52.9 && p.z >= -55.1) {
            p.z -= 8.12
            m.material = mat(0x22252a)
          }
        }
      }
      if (m.geometry.type === 'CylinderGeometry' && m.scale.x > 45 && Math.abs(p.z) < 3) m.material = mat(0xcfd4d9)
      if (m.geometry.type === 'CylinderGeometry' && (p.z === -17 || p.z === -96) && m.scale.x < 1) {
        if (m.scale.x > 0.84) {
          g.remove(m)
          continue
        }
        p.z -= 6.98
        m.material = mat(steel)
        m.scale.y *= 1.34
      }
      if (c === 0x335ca1 && m.geometry.type === 'CylinderGeometry') {
        m.position.z -= 1.22
        m.scale.y *= 0.87
      }
    }
    const fold = [
      [45.86, -3.45],
      [47.36, -0.87],
      [47.79, 2.16],
      [47.38, 2.57],
      [44.86, 2.57],
      [44.86, -3.45],
    ]
    for (const z of [-24.19, -103.19]) part(g, mould('cover', fold, vault), 0x4d79a2, 0, 0, z)
  }
  // The outer edges of the dormitories are independent wall cassettes.
  for (const g of houses) {
    const s = Math.sign(g.position.x)
    for (const m of [...g.children]) {
      const p = m.position
      if (m.isMesh && m.geometry.type === 'BoxGeometry' && Math.abs(p.x) >= 43 && p.y < 40 && p.z < 0) g.remove(m)
    }
    const panel = (c, x, y, z, w, h, d) => box(g, c, s * x, y, z, w, h, d)
    // Inside the narrow service passage the walls are solid. Space the
    // rain gutters back from the centre so the two buildings do not meet.
    panel(0x313640, -44.46, 21.19, -53, 6.32, 31.43, 105.5)
    panel(0x283b61, -45.97, 36.57, -53, 6.05, 3.8, 106.34)
    for (const z of [-17, -62, -96]) panel(steel, -47.48, 20.45, z, 1.91, 31.52, 3.29)
    panel(0x313640, 44.55, 24.52, -53, 6.1, 39.12, 105.5)
    panel(0x283b61, 47.26, 43.84, -53, 8.35, 4.35, 106.34)
    panel(0x4871ac, 49.57, 46.21, -53, 5.6, 1.52, 106.34)
    panel(0x313640, 46.35, 13.23, -53, 5.04, 13.2, 106.32)
    for (let i = 0; i < 5; i++) {
      const z = -17.95 - i * 18.94
      panel(0x1e2228, 47.69, 30.23, z, 2.13, 23.1, 13.38)
      panel(i % 2 ? 0x367364 : 0x6cd6ab, 48.98, 34.89, z, 1.35, 15.62, 7.45)
      panel(0x535a5e, 48.88, 25.72, z, 2.2, 1.55, 10.64)
      panel(0x535a5e, 48.75, 41.91, z, 3.54, 1.78, 12.77)
      for (const k of sides) {
        panel(0x7d91a7, 49.21, 34.46, z + 4.49 * k, 1.74, 16.75, 1.1)
        panel(0x283b61, 48.27, 29.3, z + 7.61 * k, 3.25, 25.4, 2.72)
      }
    }
    for (const z of [-3.78, -27.42, -46.36, -65.3, -84.24, -103.18]) {
      panel(0x313640, 48.45, 25.26, z, 4.65, 33.68, 3.36)
      panel(0x535a5e, 48.29, 11.44, z, 5.52, 10.5, 4.22)
    }
  }
  // Form the front return over the glazing. Keep the rear seam in
  // place and round the sunward shoulder of the upper channel.
  {
    for (const m of carrier.children) {
      if (m.geometry?.type !== 'BufferGeometry') continue
      const c = m.material.color.getHex()
      if (c !== 0x354e74 && c !== 0x8e8f8d && c !== iron) continue
      const geo = m.geometry,
        p = geo.attributes.position
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i)
        if (x <= 13 || x >= 85 || z < -25 || z > -18.9) continue
        const t = Math.sin((PI * (x - 13)) / 72),
          r = Math.hypot(x, (y - 48) / 0.73)
        const f = Math.min(1, Math.max(0, (r - 86) / 7.5))
        p.setXYZ(i, x, y + (5.9 * f - 4.1) * t, z + (2.2 - 3.68 * f) * t)
      }
      geo.computeVertexNormals()
      geo.computeBoundingSphere()
    }
  }
  // A folded ridge cover bridges the vent trays. Each tray has real slots
  // between sloped blades and an upstand at both ends.
  {
    for (const m of old('车库')) if (m.material.color.getHex() === 0xd4d7dc) omit(m, p => p.y > 117.5 * garage.scale.y)
    for (const m of [...carrier.children]) {
      const p = m.position
      if (m.isMesh && p.x > 8 && p.y > 118.37) carrier.remove(m)
      if (p.x === 2.83 && p.y === 118.55) {
        p.x = 1.77
        m.scale.x = 10.95
      }
    }
    for (const m of [...garage.children]) {
      const p = m.position
      if (!m.isMesh || p.y < 117.95) continue
      if (p.x > 8) garage.remove(m)
      if (p.x === -19.5 && p.y === 119.22) {
        m.scale.x = m.scale.z = 0.91
        p.x -= 0.33
      }
    }
    box(garage, dark, 8.17, 119.09, -116, 1.98, 1.69, 186.55)
    box(garage, alloy, 9.16, 119.61, -116, 0.98, 1.11, 186.55)
    for (let i = 0; i < 6; i++) {
      const z = -33.14 - i * 29.12
      box(garage, 0x1e2228, 18.54, 118.51, z, 19.45, 1.11, 19.15)
      for (const x of [15.33, 21.13, 26.61])
        box(garage, 0xf5f7fb, x, 119.87, z, x < 16 ? 2.76 : 2.43, 1.64, 18.74).rotation.z = 0.29
      for (const s of sides) box(garage, zinc, 18.41, 119.16, z + 9.72 * s, 20.18, 1.78, 1.52)
    }
  }
  // Curved brace on each exterior pier. The rib follows a quarter
  // ellipse into the concrete footing, with a folded skin around it.
  {
    for (const m of old('车库')) {
      const c = m.material.color.getHex()
      if (c === 0xfdffff) base.remove(m)
      if (c === 0x545455) omit(m, p => p.x - garage.position.x > -16.48 * garage.scale.x)
    }
    for (const m of [...garage.children])
      if (m.isMesh) {
        const c = m.material.color.getHex()
        if (c === 0x9ca5ad || c === 0x646e79) garage.remove(m)
      }
    const cover = [
      [0.6, -8.02],
      [3.3, -8.02],
      [4.12, -7.22],
      [4.12, 7.22],
      [3.3, 8.02],
      [0.6, 8.02],
    ]
    const web = [
      [-4.8, -5.8],
      [1, -5.8],
      [1, 5.8],
      [-4.8, 5.8],
    ]
    for (const s of sides) {
      const outer = s === 1
      const frame = node(garage, s * (outer ? 86.6 : 91.7), 0, outer ? 1.02 : -1.84)
      if (!outer) frame.rotation.y = PI
      const span = outer ? 18.39 : 16.34,
        run = outer ? 0.93 : 10.34
      const bow = (r, z, a) => {
        const t = (PI - a) * 0.5
        return [
          r * Math.cos(t) + span * (1 - Math.cos(t)),
          48.06 - ((outer ? 37.49 : 40.73) - r) * Math.sin(t),
          z + run * (1 - Math.cos(t)),
        ]
      }
      part(frame, mould('gusset' + s, web, bow, 17), steel, 0, 0, 0)
      part(frame, mould('liner' + s, cover, bow, 17), 0xb1bcce, 0, 0, 0).userData.asset = '车库'
      const outline = [new T.Vector2(-5.4, 4.2), new T.Vector2(-5.4, 47.51)]
      for (let j = 0; j <= 16; j++) {
        const t = (j * PI) / 32
        outline.push(new T.Vector2(span - (span + 1.86) * Math.cos(t), 47.51 - (outer ? 39.12 : 42.36) * Math.sin(t)))
      }
      if (outer) outline.push(new T.Vector2(span, 4.2))
      const side = new T.ExtrudeGeometry(new T.Shape(outline), { depth: 12.18, bevelEnabled: false })
      const p = side.attributes.position
      for (let j = 0; j < p.count; j++) p.setZ(j, p.getZ(j) - 6.09 + (run * (p.getX(j) + 1.86)) / (span + 1.86))
      side.computeVertexNormals()
      part(frame, side, 0x9ca5ad, 0, 0, 0)
      const far = 108.5
      box(garage, 0x545455, s * (outer ? 82.8 : 84.22), 25.96, -3.93, 15.2, 44.08, 24.26)
      box(garage, 0x385b96, s * (outer ? 83.2 : 84.5), 39.65, 7.85, 14.8, 15.79, 1.77)
      box(garage, iron, s * (outer ? 82.8 : 84.22), 21.25, 8.13, 15.31, 21.3, 1.89)
      box(
        garage,
        0xa19887,
        s * ((far + 80) / 2),
        2.71,
        outer ? 1.88 : -8.91,
        far - 80,
        5.42,
        outer ? 21.19 : 24.11,
      ).userData.asset = '车库'
      box(
        garage,
        outer ? 0xb1bcce : steel,
        s * ((far + 87) / 2),
        5.36,
        outer ? 1.88 : -8.91,
        far - 87,
        0.96,
        outer ? 20.91 : 23.83,
      )
      box(garage, alloy, s * (outer ? 85.5 : 86.9), 43.72, 9.12, 1.74, 7.95, 1.86)
    }
  }
  // The outer walkway carries three barrels by the loading alcove
  // and a smaller one at the end of the building.
  {
    for (const m of barracks.children) {
      if (m.position.x < 110 || m.geometry?.type !== 'CylinderGeometry') continue
      if (m.position.z === -46) m.position.z = -89.5
      m.position.y += 2.99
      if (m.position.z === -89.5) {
        m.position.y = 5.52 + (m.position.y - 5.52) * 0.69
        m.scale.y *= 0.69
      }
    }
    box(barracks, 0x514f48, 112.41, 2.4, -45, 8.84, 4.8, 130)
    for (let i = 0; i < 5; i++) box(barracks, 0x666259, 112.41, 5, 7 - i * 26, 8.84, 1.08, 25.55)
    for (const z of [-29, -12, 5]) {
      tube(barracks, 0x313640, 110, 24.97, z, 6.53, 1.21, 1, 16)
      tube(barracks, z === -12 ? 0x958975 : 0x666259, 110, 25.56, z, 5.97, 0.41, 1, 16)
    }
    const chest = node(barracks, -15.31, 5.39, 25.47)
    box(chest, dark, 0, 2.52, 0, 16.76, 5.07, 9.95)
    box(chest, iron, 0, 5.51, 0, 17.13, 1.17, 10.27)
    for (const s of sides) {
      box(chest, dark, s * 5.61, 3.04, 5.09, 1.85, 4.2, 0.77)
      box(chest, steel, s * 5.61, 4.94, 5.22, 1.97, 1.57, 0.85)
    }
  }
  // Pressed drums sit on the side slab, with crimped rims, inset lids
  // and a filling bung. Leave room between the pipe hangers and barrels.
  {
    const scale = garage.scale.x
    for (const m of old('车库')) {
      const c = m.material.color.getHex()
      if (c === 0x988c76 || c === 0xcebca3) base.remove(m)
      if (c === 0x636d7c) omit(m, p => p.y < 26 * scale && p.z - garage.position.z > 90 * scale)
      if (c === 0x71706e)
        omit(m, p => p.z - garage.position.z > 91.5 * scale && p.y > 24.9 * scale && p.y < 25.5 * scale)
      if (c === 0x36393b) omit(m, p => p.z - garage.position.z > 94 * scale && p.y < 26.2 * scale)
    }
    box(garage, 0x46484c, -85.35, 11.02, -112.86, 5.12, 14.07, 186.1)
    const profile = [
      [6.37, 0],
      [7.34, 0],
      [7.46, 0.18],
      [7.46, 0.83],
      [7.16, 1.08],
    ]
    for (const y of [6.68, 13.87]) profile.push([7.16, y - 0.64], [7.46, y - 0.21], [7.46, y + 0.21], [7.16, y + 0.64])
    profile.push(
      [7.16, 19.94],
      [7.46, 20.08],
      [7.46, 20.86],
      [7.33, 21.04],
      [6.79, 21.04],
      [6.62, 20.73],
      [6.59, 20.39],
    )
    const rolled = new T.LatheGeometry(
      profile.map(p => new T.Vector2(...p)),
      16,
    )
    for (const z of [-194, -177, -160, -130, -113, -96, -77, -51]) {
      const bright = z === -160 || z === -130
      const c = bright ? alloy : 0x988c76
      const drum = node(garage, -99.07, 4, z)
      part(drum, rolled, c, 0, 0, 0)
      tube(drum, bright ? steel : c, 0, 10.33, 0, 6.83, 20.66, 1, 16)
      const x = 4.26 * Math.cos(z),
        u = 4.26 * Math.sin(z)
      tube(drum, bright ? zinc : 0x71706e, x, 20.72, u, 1.52, 0.25, 1, 8)
      tube(drum, iron, x, 20.79, u, 1.03, 0.47, 1, 8)
      if (!bright)
        drum.traverse(o => {
          if (o.isMesh) o.userData.asset = '车库'
        })
    }
  }
  // Heat lines leave the wall at the first service bay. The paired
  // clamps sit over the panel joints, clear of the drum lids.
  {
    for (const m of old('车库')) if (m.material.color.getHex() === 0xfeeaa1) base.remove(m)
    for (const m of [...garage.children])
      if (m.isMesh) {
        const c = m.material.color.getHex(),
          p = m.position
        if (c === 0x918060 || (c === 0x313640 && Math.abs(p.x) === 94 && (p.y === 28 || p.y === 34))) garage.remove(m)
      }
    for (const s of sides) {
      for (const z of [-206, -175, -144, -113]) {
        box(garage, 0x46484c, s * 90.91, 36.64, z, 3.63, 20.72, 3.54)
        box(garage, 0x46484c, s * 91.64, 44.1, z, 1.63, 9.12, 2.54)
        box(garage, 0x46484c, s * 92.88, 31.52, z, 3.8, 11.54, 2.35)
      }
      for (const y of [29.5, 35.1]) {
        const a = vec(s * 93.24, y, -200.2),
          b = vec(s * 93.24, y, -114.69)
        const copper = 0x806a4a
        rod(garage, copper, a, b, 1.45, 10)
        rod(garage, copper, vec(88.31 * s, y, -205.79), a, 1.45, 10)
        rod(garage, copper, b, vec(88.31 * s, y, -112.37), 1.45, 10)
        for (const z of [-200.2, -175, -144, -114.69])
          tube(garage, steel, s * 93.24, y, z, 1.93, 1.57, 1, 10).rotation.x = PI / 2
      }
    }
    for (const z of [-82, -51, -20]) {
      box(garage, 0x46484c, -91.43, 36.9, z, 2.69, 21.5, 4.62)
      box(garage, 0x283b61, -92.07, 42.68, z, 2.68, 9.73, 2.5)
    }
  }
  // Folded slats run into a rounded frame on each side of the door.
  // Each leaf has a grab handle and a wear strip.
  for (const g of houses) {
    for (const m of [...g.children]) {
      const p = m.position
      // Extend the dark semicircular backing up to the rear of the slats.
      if (m.geometry?.type === 'CylinderGeometry' && p.z === 10.4 && m.scale.x === 23) {
        p.z = 10.71
        m.scale.y = 1.52
      }
      if (m.isMesh && m.geometry.type === 'BoxGeometry' && (p.z === 11.8 || p.z === 12.57)) g.remove(m)
    }
    for (const s of sides) {
      for (let j = 0; j < 14; j++) {
        const y = 9.51 + j * 2.91
        const radius = Math.sqrt(21.3 ** 2 - Math.max(0, y - 27.9) ** 2)
        const w = radius - 1.42,
          x = s * (w / 2 + 1.31)
        box(g, 0x535a5e, x, y, 11.86, w, 1.59, 1.18).rotation.x = 0.29
        box(g, 0x7d91a7, x, y + 0.56, 12.54, w, 0.62, 0.77).rotation.x = 0.29
      }
      box(g, steel, s * 20.97, 18.18, 11.86, 1.71, 21.44, 2.38)
      box(g, 0x313640, s * 3.16, 22.17, 12.92, 1.56, 6.37, 1.26)
      box(g, alloy, s * 3.16, 22.17, 13.61, 0.91, 4.73, 0.95)
      for (const y of [10.47, 23.01]) {
        box(g, steel, s * 22.83, y, 12.34, 3.54, 1.72, 1.99)
        tube(g, iron, s * 22.83, y, 13.13, 0.77, 1.24, 1, 7).rotation.x = PI / 2
      }
    }
  }
  // A short folded valance covers the ends of the bright roof sheets
  // above the service lane. Its edge turns down over the top of the fascia.
  {
    const edge = (r, z, t) => {
      const a = 0.11 + 0.397 * t
      const lap = 0.32 + 0.68 * Math.sin(0.82 * t)
      return bay(89.45 + (r - 89.45) * lap, 7.29 + (z - 7.29) * lap, a)
    }
    const cheek = [
      [89.62, 6.93],
      [90.18, 7.69],
      [89.2, 8.48],
      [85.99, 10.36],
      [84.39, 10.36],
      [84.39, 7.28],
      [86.17, 7.25],
    ]
    const lip = [
      [89.68, 7.79],
      [89.97, 8.25],
      [89.06, 9.08],
      [85.87, 10.88],
      [85.32, 10.69],
      [85.24, 10.22],
    ]
    part(garage, mould('valance', cheek, edge, 29), iron, 0, 0, 0)
    part(garage, mould('turn', lip, edge, 29), 0xf5f7fb, 0, 0, 0)
  }
  // Long folded panels run from the outer band to the central joint.
  // Each bay is a separate curved sheet with a narrow expansion seam.
  {
    const limits = [0, 19, 44, 60, 90, 120, 136, 161, 180]
    const tones = [0xd3dce2, 0xc2ced8, 0xc6d0dd]
    const panels = new Map()
    for (const g of houses)
      for (const m of [...g.children]) {
        if (m.geometry?.type !== 'CylinderGeometry') continue
        const p = m.position
        if ((m.scale.x === 45 && p.y === 37) || Math.abs(Math.hypot(p.x, p.y - 37) - 45.26) < 0.01) g.remove(m)
      }
    for (let i = 0; i < limits.length - 1; i++) {
      const a = (limits[i] * PI) / 180,
        b = (limits[i + 1] * PI) / 180
      const width = limits[i + 1] - limits[i],
        n = Math.ceil((b - a) * 23)
      if (!panels.has(width)) panels.set(width, new T.CylinderGeometry(1, 1, 1, n, 1, true, 0.004, b - a - 0.008))
      const arc = panels.get(width)
      for (const g of houses) {
        for (const [z, d, j] of [
          [-31.11, 61.71, 0],
          [-83.58, 42.88, 1],
        ]) {
          part(g, arc, tones[(i + j) % 3], 0, 37, z, 45, d, 45).rotation.set(-PI / 2, PI / 2 - b, 0)
          for (const k of sides) {
            const theta = a + 0.071
            tube(
              g,
              steel,
              45.21 * Math.cos(theta),
              37 + 45.21 * Math.sin(theta),
              z + k * (d / 2 - 3.1),
              0.59,
              0.66,
              1,
              6,
            ).rotation.z = theta - PI / 2
          }
        }
      }
    }
  }
  // Tapered jamb boots carry the projecting edge of each entrance
  // onto the pavement without covering the brass sill.
  for (const g of houses) {
    for (const m of [...g.children]) {
      const p = m.position
      if (m.isMesh && m.geometry.type === 'BoxGeometry' && Math.abs(p.x) >= 39 && (p.z === 1 || p.z === 4)) g.remove(m)
    }
    for (const s of sides) {
      box(g, 0x283b61, 36.02 * s, 20.83, 2.4, 6.17, 30.77, 10.36)
      box(g, steel, 38.67 * s, 20.89, 2.37, 6.43, 30.96, 9.23)
      box(g, 0xb4813f, 40.46 * s, 36.3, 1.58, 10.14, 1.96, 6.38)
      box(g, 0x313640, 38.89 * s, 19.87, 7.19, 1.78, 24.49, 1.81)
      box(g, 0x535a5e, s * 42.97, 7.43, 1.55, 13.16, 4.32, 10.39)
      box(g, steel, s * 41.09, 12.77, 1.55, 8.52, 10.44, 9.75)
      const anchor = node(g, s * 39.54, 0, 1.56)
      if (s < 0) anchor.rotation.y = PI
      const curve = (r, z, a) => {
        const t = 0.5 * (PI - a)
        return [r * Math.cos(t) + 10.01 * (1 - Math.cos(t)), 35.7 - (29.72 - r) * Math.sin(t), z]
      }
      const boot = [
        [-1.85, -5.24],
        [1.37, -5.24],
        [2.67, -4.21],
        [2.67, 4.21],
        [1.37, 5.24],
        [-1.85, 5.24],
      ]
      part(anchor, mould('boot', boot, curve, 16), steel, 0, 0, 0)
      const flashing = [
        [2.18, -2.36],
        [3.02, -2.36],
        [4.25, -2.07],
        [4.25, 2.07],
        [3.02, 2.36],
        [2.18, 2.36],
      ]
      part(anchor, mould('boot lip', flashing, curve, 16), 0xb9cbe0, 0, 0, 0)
    }
  }
  // Pressed louvres span the upper panes. The flanged bases attach
  // to the radial mullions, leaving the forward edge open for drainage.
  {
    for (const z of [-17.27, -13.1]) {
      const blade = (r, k, t) => {
        const a = PI * 0.125 + t * 0.302
        return bay(89.14 + (r - 89.14) * (0.31 + 0.69 * Math.sin(0.82 * t)), z + k, a)
      }
      const sheet = [
        [89.07, -0.38],
        [94.53, -0.38],
        [94.92, -0.13],
        [94.68, 0.37],
        [89.07, 0.37],
      ]
      part(garage, mould('louvre' + z, sheet, blade, 29), iron, 0, 0, 0)
    }
  }
  // Inset the warning bars in the deck, flush against the dark threshold
  // plate. Their angle clears the rails at both ends of the bay.
  for (const m of carrier.children)
    if (m.isMesh && m.material.color.getHex() === 0xf7b63e) {
      m.position.y = 23.91
      m.scale.set(5.15, 0.51, 37.17)
      m.rotation.y = 0.411
    }
  // Separate pans keep the elastomer seals below the six inspection
  // covers on the ramp. The outer track runs in its own deep channel.
  {
    const ramp = carrier.children.find(o => o.isGroup && o.position.x === 2 && o.position.z === 42.5)
    const span = Math.hypot(75, 24.2 - 0.56)
    const cuts = [-span / 2, -10.98, 13.09, span / 2]
    for (const m of [...ramp.children]) {
      const p = m.position
      if (!m.isMesh) continue
      if (p.y === -1.37 || p.y === 0.18) {
        ramp.remove(m)
        continue
      }
      if (p.y === 0.65) {
        const row = Math.round((3 * p.z) / span) + 1
        p.z += (cuts[row] + cuts[row + 1]) / 2 - ((row - 1) * span) / 3
        if (Math.abs(p.x) < 4) p.x += 2.67
      }
    }
    for (let i = 0; i < 3; i++) {
      const z = (cuts[i] + cuts[i + 1]) / 2,
        length = cuts[i + 1] - cuts[i]
      box(ramp, iron, 0, -1.43, z, 102.7, 2.53, length - 0.13)
      box(ramp, dark, 2.67, 0.05, z, 1.07, 0.56, length - 0.15)
      for (const [u, v] of [
        [-32.94, 2.28],
        [3.06, 32.94],
      ]) {
        const c = [0xa2a8ad, 0xc0c4c6, 0xd5d6d6][i]
        box(ramp, c, (u + v) / 2, 0.18, z, v - u, 0.69, length - 1.06).userData.asset = '车库'
      }
    }
    for (const z of cuts.slice(1, 3)) box(ramp, dark, 0, 0.05, z, 66.18, 0.59, 1.23)
  }
  // Cabinets at the two trackway stops. The outer one sits above
  // the raised delivery step, clear of the track channels and jamb.
  {
    for (const m of [...carrier.children])
      if (m.isMesh) {
        const p = m.position,
          c = m.material.color.getHex()
        if ((c === 0x25457d || c === 0x5982bd) && p.z === 17.1) carrier.remove(m)
        if ((c === dark || c === 0xffcf56) && Math.abs(p.x) === 65) {
          p.x = p.x < 0 ? -68.52 : 60.62
          p.y += 1.92
        }
      }
    box(garage, 0xa19887, 78.45, 3.98, 17.41, 48.76, 7.88, 12.65).userData.asset = '车库'
    box(garage, 0xd5cdbc, 78.45, 8.29, 17.41, 48.76, 0.99, 12.65)
    for (const [x, y, z, h, w, d] of [
      [-69.34, 4, 20.78, 15.92, 9.71, 10.32],
      [68.57, 8.72, 19.18, 10.88, 9.51, 7.58],
    ]) {
      const g = node(garage, x, y, z)
      box(g, 0x25457d, 0, h * 0.5, 0, w, h, d)
      box(g, x < 0 ? 0x5982bd : 0xd4d7dc, 0, h + (x < 0 ? 0.25 : 0.36), 0, w + 0.53, x < 0 ? 0.93 : 1.43, d + 0.63)
      box(g, iron, 0, h * 0.5, d / 2, w * 0.68, h * 0.71, 0.76)
      box(g, steel, 0, h * 0.66, d / 2 + 0.49, 2.38, 1.18, 0.74)
      box(g, alloy, 0, h + 0.13, d / 2 + 0.12, w + 0.31, 1.26, 0.84)
    }
  }
  // A stop under the ridge closes the front of the service channel.
  // The cap overhangs the final strap at the far end of the roof.
  for (const g of houses) {
    for (const m of [...g.children]) {
      const p = m.position
      if (!m.isMesh || Math.abs(p.x) > 8.5 || p.y < 83) continue
      if (p.z === -56 && m.geometry.type === 'BoxGeometry') {
        p.z = -62.59
        m.scale.z -= 6.57
      }
      if (p.z === -56 && m.geometry.type === 'CylinderGeometry') {
        p.z = -62.59
        m.scale.y -= 6.57
      }
      if (p.y === 88.25 || p.y === 88.3) {
        const row = Math.round((-p.z - 8) / 13.8)
        if (row === 7) g.remove(m)
        else p.z = -12.91 - row * 14.37
      }
    }
    box(g, 0x283b61, 0, 82.34, -8.39, 15.87, 4.24, 6.43)
    box(g, 0x4871ac, 0, 84.67, -8.24, 14.55, 0.97, 5.91)
  }
  // Flush painted anti-slip strips sit between the two low stair edges.
  for (const g of houses) {
    for (const m of [...g.children]) {
      const p = m.position
      if (m.isMesh && m.geometry.type === 'BoxGeometry' && (p.z === 34.38 || p.z === 34)) g.remove(m)
      if (m.isMesh && m.material.color.getHex() === 0xb28b43) {
        m.scale.set(4.29, 0.43, 21.88)
        p.y = 8.14
        m.material = mat(0xb9944f)
      }
    }
    box(g, 0x313640, 0, 6.33, 34.02, 52.1, 3.98, 3.37)
    box(g, steel, 0, 8.12, 35.22, 51.74, 0.94, 1.05)
    for (const s of sides) {
      box(g, iron, s * 26.36, 8.03, 22.69, 1.44, 0.95, 24.65)
      for (const z of [14.93, 31.84]) tube(g, alloy, s * 25.63, 8.59, z, 0.73, 0.47, 1, 7)
    }
  }
  // Fold the brass edging over the end panel, leaving a shadow line
  // where it meets the smaller vestibule arch.
  for (const g of houses) {
    const outer = [
      [46.19, 2.4],
      [46.74, 2.82],
      [46.34, 3.54],
      [45.78, 3.69],
      [45.22, 3.22],
      [45.22, 2.46],
    ]
    const inner = [
      [43.67, 2.75],
      [43.51, 3.63],
      [42.91, 3.93],
      [41.97, 3.44],
      [41.97, 2.75],
    ]
    part(g, mould('brass', outer, vault, 40), 0xb4813f, 0, 0, 0)
    part(g, mould('arch fillet', inner, vault, 40), 0x313640, 0, 0, 0)
  }
  for (const g of houses) {
    const nose = vec(-6.91, 87.05, -11.72)
    rod(g, 0xb9cbe0, nose, vec(6.91, 87.05, -11.72), 1.03, 12)
    for (const s of sides) box(g, 0x283b61, s * 7.58, 83.37, -7.91, 1.44, 4.12, 6.51)
  }
})()
