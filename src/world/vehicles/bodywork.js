// Local bodywork for the parked fleet. The same pressed panels, rolled rims
// and recessed lights are repeated on both sides of each chassis.
import * as T from 'three'
import { PI, base, box, cube, mat, part, tube, vec } from '../../engine/kit.js'
;(() => {
  const seam = 0x171b22,
    rubber = 0x252629,
    steel = 0xa9b1ba,
    rim = 0xd5d9db,
    zinc = 0xebeced,
    enamel = 0x355588,
    slate = 0x485975,
    alloy = 0x818994
  // A unit pressing with six faces, twelve chamfers and eight clipped
  // corners. Keep each bevel flat so its reflection follows an orbit.
  const folded = (() => {
    const points = [],
      a = 0.414,
      b = 0.5
    const corner = (s, axis) => s.map((v, i) => v * (i === axis ? b : a))
    const face = (...p) => {
      const normal = vec(...p[1])
        .sub(vec(...p[0]))
        .cross(vec(...p[2]).sub(vec(...p[0])))
      if (normal.dot(vec(...p[0])) < 0) p.reverse()
      for (let i = 1; i < p.length - 1; i++) points.push(...p[0], ...p[i], ...p[i + 1])
    }
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3,
        k = (i + 2) % 3
      for (const s of [-1, 1]) {
        const side = (u, v) => {
          const p = []
          p[i] = s
          p[j] = u
          p[k] = v
          return p
        }
        face(
          ...[
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ].map(([u, v]) => corner(side(u, v), i)),
        )
        for (const t of [-1, 1]) {
          const lo = side(t, -1),
            hi = side(t, 1)
          face(corner(lo, i), corner(lo, j), corner(hi, j), corner(hi, i))
          if (i === 0) for (const p of [lo, hi]) face(corner(p, 0), corner(p, 1), corner(p, 2))
        }
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.computeVertexNormals()
    return geo
  })()
  const ring = new T.TorusGeometry(1, 0.116, 6, 16)
  function panel(g, c, x, y, z, w, h, d, angle = 0) {
    const m = part(g, folded, c, x, y, z, w, h, d)
    m.rotation.z = angle
    return m
  }
  function disc(g, c, x, y, z, r, d) {
    const m = tube(g, c, x, y, z, r, d, 1, r < 1.6 ? 8 : 16)
    m.rotation.x = PI / 2
    return m
  }
  function wheel(g, x, y, z, r) {
    const s = Math.sign(z)
    disc(g, rubber, x, y, z - 0.45 * s, r * 1.3, 1.18)
    disc(g, alloy, x, y, z + 0.08 * s, r * 0.94, 0.84)
    part(g, ring, steel, x, y, z + 0.36 * s, r, r, r * 0.75)
    for (let i = 0; i < 6; i++) {
      const a = (PI * i) / 3
      disc(g, rubber, x + Math.cos(a) * r * 0.625, y + Math.sin(a) * r * 0.625, z + 0.54 * s, r * 0.152, 0.4)
    }
    disc(g, steel, x, y, z + 0.58 * s, r * 0.34, 0.97)
    disc(g, rim, x, y, z + 1.12 * s, r * 0.2, 0.59)
  }
  // Rounded shoulder of the shallow blue shell. Increasing the radius
  // towards the corners gives the sheet a narrow moving highlight.
  function shoulder() {
    const loop = (a, b, h, d, r) => {
      const contour = []
      for (let i = 0; i < 4; i++) {
        const x = i === 0 || i === 3 ? b - r : a + r,
          z = i < 2 ? d - r : r - d
        for (let j = 0; j <= 4; j++) {
          const t = ((4 * i + j) * PI) / 8
          contour.push([x + r * Math.cos(t), h, z + r * Math.sin(t)])
        }
      }
      return contour
    }
    const rows = [
      loop(-23.6, 21.5, 31.2, 18.3, 8.7),
      loop(-23.2, 20.87, 32.24, 18.26, 9.3),
      loop(-20.92, 16.44, 35.63, 15.56, 9.16),
      loop(-19.42, 14.4, 36.3, 14.1, 8.26),
    ]
    const shell = [],
      lip = []
    for (let i = 0; i < 20; i++) {
      const k = (i + 1) % 20
      const vertices = i < 3 || i >= 16 ? lip : shell
      for (let j = 1; j < rows.length; j++) {
        const lo = rows[j - 1],
          hi = rows[j]
        vertices.push(...lo[i], ...hi[i], ...hi[k], ...hi[k], ...lo[k], ...lo[i])
      }
      shell.push(0, 36.3, 0, ...rows[3][k], ...rows[3][i])
    }
    return [shell, lip].map(points => {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
      geo.computeVertexNormals()
      return geo
    })
  }
  const [shoulderMesh, lipMesh] = shoulder()
  function lowBody(g, roof) {
    // Replace the straight outer plates with a shallow folded bonnet.
    for (const m of [...g.children]) if (!m.name && m.geometry === cube && m.position.x > 33) g.remove(m)
    for (const m of roof.children) {
      if (m.isMesh && m.material.color.getHex() === 0x9daab9) {
        m.material = mat(0x859bbc)
        m.geometry = shoulderMesh
      }
      if (m.position.y === 36.8) m.position.y = 36.46
    }
    part(roof, lipMesh, 0xb7c4dc, 0, 0, 0)
    panel(g, rubber, 39.4, 11.44, 0, 5.9, 5.46, 30.37)
    panel(g, 0xe7f4ff, 31.85, 18.19, 0, 21.71, 3.69, 31.7, -0.32)
    panel(g, slate, 24, 24.3, 0, 10, 2.1, 29, -0.15)
    for (const s of [-1, 1]) {
      panel(g, 0xe7f4ff, 36.15, 17.27, 21.52 * s, 14.4, 4.61, 12.58, -0.46)
      box(g, seam, -2.8, 14.8, s * 28.08, 72.7, 11.38, 0.52)
      for (let j = 0; j < 7; j++) {
        const x = -34 + 10.4 * j
        panel(g, j % 3 === 0 ? 0x929aa1 : 0xa4acb5, x, 14.8, 28.59 * s, 9.34, 11.8, 1.08)
        box(g, alloy, x, 20.45, s * 28.65, 8.34, 0.83, 1.05)
      }
      // The black inspection covers sit flush within a rolled silver edge.
      panel(g, seam, -1.7, 23.27, s * 22.28, 37.4, 2.13, 11.2)
      for (let i = 0; i < 3; i++) panel(g, 0x35312b, -13.6 + i * 11.87, 24.43, s * 22.5, 11.12, 0.73, 9.2)
      panel(g, 0x393e45, 25.3, 23.51, s * 21.6, 18.86, 3.04, 11.82)
      panel(g, alloy, 25.8, 25.14, s * 21.6, 11.6, 1.15, 8.62)
      for (const x of [21.5, 27.8]) box(g, rubber, x, 25.73, s * 21.6, 2.7, 0.75, 8.6)
      panel(g, alloy, -30.45, 25.39, s * 21, 12.4, 1.28, 9.9)
      panel(g, seam, -30.45, 26.04, s * 21, 8.84, 0.69, 6.6)
      panel(g, 0xb7b5af, -30.45, 26.5, s * 21, 8.15, 0.84, 5.87)
      panel(roof, enamel, -1.6, 31.94, s * 17.82, 30.7, 1.94, 1.59)
      for (const x of [-14, -3, 8]) panel(roof, slate, x, 34.4, s * 15.3, 3.7, 1.37, 2.08)
    }
    // Twin service lids, with shadow gaps below the rolled top rims.
    for (const [x, z] of [
      [-9, 7],
      [0, -7],
    ]) {
      tube(roof, alloy, x, 40.98, z, 5.77, 2.19, 1, 12)
      tube(roof, steel, x, 42.36, z, 5.53, 1.22, 0.92, 12)
      panel(roof, zinc, x, 43.32, z, 6.2, 1.57, 5.28)
      panel(roof, alloy, x - 5.3, 41.57, z, 2.1, 2.78, 5.1)
      tube(roof, seam, x - 3.3, 43.53, z + 2, 1.84, 1.91, 1, 8)
      tube(roof, zinc, x - 3.3, 44.67, z + 2, 1.54, 1.04, 0.84, 8)
      panel(roof, slate, x + 2.6, 42.67, z + 3.45, 4.34, 2.33, 1.73)
    }
    panel(roof, zinc, -17.9, 42.12, 5.5, 5.23, 1.5, 9.9)
    panel(roof, slate, -4.5, 39.1, 13.4, 12.4, 1.45, 2.68)
    panel(roof, zinc, -4.5, 39.78, 13.4, 10.36, 1.15, 2.84)
    panel(roof, alloy, 10.6, 37.06, 5.5, 5.6, 2.26, 9.55)
    panel(roof, rim, 11.4, 38.67, 5.5, 6.12, 1.44, 9.12, -0.1)
    panel(roof, alloy, -14.5, 38.71, -4.75, 8.42, 4.92, 8.15)
    panel(roof, steel, -14.5, 41.49, -4.75, 8.41, 1.5, 8.16)
    panel(roof, seam, -14.5, 42.49, -4.75, 5.72, 1.09, 1.68)
    panel(roof, alloy, -6, 39.27, -1.92, 4.52, 5.7, 4.8)
    panel(roof, zinc, -6, 42.29, -1.92, 4.86, 1.77, 5.65)
    panel(roof, slate, -2.7, 40.44, -0.13, 3.59, 8.33, 4.66)
    panel(roof, steel, -2.7, 45.2, -0.13, 3.65, 2.22, 4.81)
    panel(roof, zinc, 5.95, 37.68, -7.75, 7.23, 1.64, 6.39)
  }
  // Keep the new cladding and the imported panels on a common mounting
  // frame. The two vans have different roof orientations.
  function refit(g, roof) {
    const near = g.name === '车辆 4'
    roof.updateMatrix()
    const from = roof.matrix.clone().invert()
    roof.rotation.y = near ? 0.365 : -0.16
    roof.scale.set(near ? 0.967 : 0.87, 0.88, near ? 0.847 : 0.813)
    roof.position.set(-7.9, near ? 50.21 : 51.38, near ? -2.4 : -4.1)
    roof.position.sub(vec(-9, 48, 0).multiply(roof.scale).applyQuaternion(roof.quaternion))
    roof.updateMatrix()
    const normal = new T.Matrix3().getNormalMatrix(roof.matrix.clone().multiply(from))
    const q = vec()
    for (const m of g.children) {
      if (!m.isMesh || !m.name) continue
      const geo = m.geometry,
        p = geo.attributes.position,
        n = geo.attributes.normal
      const collar = m.material.color.getHex() === 0x616d7a
      if (m.material.color.getHex() === 0xbfc6d0) m.material = mat(0xbec5ce)
      for (let j = 0; j < p.count; j++) {
        if (p.getY(j) < (collar ? 39.05 : 37.8)) continue
        q.fromBufferAttribute(p, j).applyMatrix4(from)
        q.z += Math.sign(q.z) * 1.76
        q.applyMatrix4(roof.matrix)
        p.setXYZ(j, q.x, q.y, q.z)
        q.fromBufferAttribute(n, j).applyNormalMatrix(normal)
        n.setXYZ(j, q.x, q.y, q.z)
      }
      geo.computeBoundingBox()
      geo.computeBoundingSphere()
    }
    for (const m of roof.children) m.position.z += Math.sign(m.position.z) * 1.76
    tube(g, seam, -9, 39.18, -0.9, 17.64, 4.5, 0.89, 24)
    tube(g, steel, -9, 37.56, -0.9, 20.2, 1.45, 0.98, 24)
    tube(g, slate, -9, 35.6, -0.9, 20.34, 2.37, 1, 24)
  }
  function transport(g, roof) {
    for (const m of g.children) {
      if (m.isMesh && !m.name && m.material.color.getHex() === 0xb4945d) {
        const s = Math.sign(m.position.z)
        m.position.set(13.45, 28.08, 22.15 * s)
        m.scale.set(12.32, 3.72, 1.27)
      }
    }
    // Lift the central skylight off the two separate banks of roof panels.
    for (const m of roof.children) {
      if (!m.isMesh) continue
      const p = m.position
      if (p.z === 0 && p.x === -5) {
        p.x = -9.2
        p.y += 4.4
        m.scale.z *= 0.77
        m.material = mat(steel)
      }
    }
    panel(roof, seam, -9, 60.27, 0, 35, 3.16, 6.96)
    panel(roof, slate, -9.2, 63.08, 0, 14.27, 5.24, 11.63)
    panel(roof, rubber, -9.2, 64.8, 0, 19.36, 1.35, 19.22)
    panel(roof, 0xbac0c9, -9.2, 65.82, 0, 20.26, 1.74, 19.61)
    panel(roof, seam, -9.2, 48.88, 0, 33.2, 22.38, 7.44)
    // Smoked curved glazing, rubber gasket, narrow roof rail and visor.
    panel(g, seam, 32.81, 29.24, 0, 1.8, 5.42, 28.86, 0.51)
    for (const s of [-1, 1]) {
      for (const x of [-28, -7, 22]) wheel(g, x, 11.5, s * 25.55, 5.82)
      panel(g, 0x425160, 33.65, 29.7, s * 6.79, 0.65, 3.65, 12.53, 0.51)
      panel(g, alloy, 33.94, 29.83, s * 6.79, 0.49, 2.33, 1.11, 0.51)
      panel(g, slate, 33.92, 30.23, s * 10.91, 0.54, 3.61, 1.17, 0.51)
      box(g, steel, 31.96, 32.22, s * 7.12, 1.81, 1.09, 14.21).rotation.z = 0.51
      panel(g, seam, 13.47, 28.08, s * 20.76, 16.3, 7.77, 3.13)
      panel(g, slate, 13.47, 31.73, s * 20.6, 16.96, 1.64, 3.74)
      panel(g, slate, -6.7, 22.6, s * 24.61, 52.15, 4.71, 1.54)
      for (const x of [-25.8, -11.2]) {
        panel(g, slate, x, 26.74, s * 21.82, 13.6, 4.83, 6.6)
        panel(g, alloy, x, 26.56, s * 25.19, 11.74, 2.01, 0.92)
      }
      panel(g, slate, 7.47, 14.03, s * 21.9, 8.4, 10.4, 4.65)
      for (const y of [10.68, 14.13, 17.58]) box(g, steel, 7.47, y, s * 24, 7.8, 1.04, 1.52)
      panel(g, slate, 42.5, 18.65, s * 13.4, 7.4, 5.58, 7.35)
      panel(g, rim, 42.4, 21.61, s * 13.4, 8.63, 1.49, 8.37)
      panel(g, seam, 46.26, 18.72, s * 13.4, 0.74, 4.38, 6.35)
      tube(g, zinc, 46.89, 19.05, s * 13.4, 1.55, 1.36, 0.8, 12).rotation.z = -PI / 2
      panel(g, rim, 32.04, 20.86, s * 21, 23.1, 1.69, 5.49, -0.57)
      panel(roof, seam, -9, 48.38, s * 25.53, 34.22, 21.02, 1.42)
      for (const x of [-16.8, -1.2]) {
        for (const y of [43.38, 53.42]) panel(roof, 0x909297, x, y, s * 26.36, 14.6, 8.57, 1.21)
      }
      for (const x of [-24.66, -9, 6.66]) panel(roof, enamel, x, 48.64, s * 26.78, 2.42, 23.4, 1.94)
      panel(roof, g.name === '车辆 4' ? 0x939fae : steel, -9, 60.43, s * 14.39, 35.9, 3.31, 22.78)
      for (const x of [-19.8, 1.8]) box(roof, alloy, x, 62.01, s * 14.39, 0.89, 0.52, 19.48)
      panel(roof, steel, -9, 62.05, s * 24.72, 33.88, 1.17, 1.76)
      panel(roof, enamel, 8.84, 48.74, s * 25.25, 2.59, 23.41, 2.32)
      panel(roof, slate, 9.13, 48.22, s * 2.51, 2.3, 22.03, 1.94)
      panel(roof, steel, 9.31, 59.45, s * 13.8, 2.36, 1.8, 21.52)
      panel(roof, seam, 9.54, 48.15, s * 13.42, 1.74, 1.52, 20.53)
      panel(roof, alloy, -9, 60.91, s * 25.55, 33.48, 1.49, 1.79)
      for (const x of [-23.27, 5.15]) panel(roof, slate, x, 62.01, s * 23.63, 2.68, 1.92, 3.52)
    }
    refit(g, roof)
  }
  function hauler(g) {
    const bronze = g.name === '车辆 6' ? 0x472e1c : 0x684b32
    if (g.name === '车辆 6') {
      g.position.add(vec(0.4, 0, 0.9).applyQuaternion(g.quaternion))
      g.rotation.y -= 0.021
      g.scale.z *= 0.995
      g.scale.x *= 1.018
    } else {
      g.position.add(vec(0.15, 0, 0.53).applyQuaternion(g.quaternion))
      g.scale.z *= 0.954
    }
    for (const m of [...g.children]) {
      if (!m.name && m.geometry === cube && m.position.x === -15 && m.position.y > 52.9) g.remove(m)
    }
    // Rolled bronze top rails, removable centre grille and latch fittings.
    for (const s of [-1, 1]) {
      for (let j = 0; j < 5; j++) wheel(g, -30 + 15 * j, 8.8, s * 39.12, 4.82)
      panel(g, bronze, -12.1, 52.07, s * 15.3, 38.82, 1.88, 27.1)
      for (let j = 0; j < 5; j++) {
        const z = s * (5.2 + 5.33 * j)
        panel(g, bronze, -20.3, 53.09, z, 18.55, 0.8, 4.94)
        panel(g, 0xc0986d, -3, 53.09, z, 15.72, 0.8, 4.94)
      }
      panel(g, 0xc0986d, -11.6, 54.15, s * 29.31, 40.8, 3.16, 3.28)
      panel(g, 0xd8bc94, -7.84, 55.69, s * 29.31, 32.2, 0.91, 2.93)
      panel(g, 0x856240, -14, 34.94, s * 35.07, 41.6, 3.29, 1.93)
      panel(g, 0xc0986d, -16.3, 35.81, s * 35.96, 11.2, 8.66, 1.31)
      panel(g, 0x856240, -16.3, 35.81, s * 36.76, 7.57, 6.41, 0.84)
      box(g, 0xc0986d, -16.3, 35.81, s * 37.21, 1.84, 5.33, 0.81)
      panel(g, rubber, -13.5, 54.02, s * 23.21, 33.47, 2.65, 3.16)
      panel(g, alloy, -13.5, 55.41, s * 23.21, 32.93, 0.97, 2.87)
      panel(g, slate, -10.8, 54.94, s * 18.6, 13.38, 4.08, 6.65)
      panel(g, zinc, -10.8, 56.92, s * 18.6, 9.21, 1.88, 4.25)
      tube(g, rim, -9.23, 57.65, s * 18.2, 2.73, 2.49, 0.77, 12)
      panel(g, enamel, 12.3, 33.68, s * 36.74, 37.2, 4.59, 2.05, 0.95)
      panel(g, steel, 11.55, 34.22, s * 37.85, 35.8, 1.18, 0.74, 0.95)
      // Rounded corner valances wrap around the front of the cab.
      disc(g, steel, 34.4, 42.26, s * 30.12, 6.72, 16.96)
      disc(g, slate, 34.4, 42.26, s * 38.11, 6.26, 2.74)
      disc(g, alloy, 34.4, 42.26, s * 39.26, 5.57, 1.57)
      part(g, ring, steel, 34.4, 42.26, s * 40, 4.21, 4.21, 3.89)
      panel(g, enamel, 22.86, 44.91, s * 29.8, 14.64, 6.56, 15.65)
      panel(g, steel, 22.86, 48.32, s * 29.8, 10.37, 1.26, 9.33)
      panel(g, steel, 1.5, 19.33, s * 40, 72.28, 2.57, 1.38)
      panel(g, rubber, -41.12, 15.45, s * 24, 3.65, 11.2, 9.1)
      tube(g, 0xff3332, -43.1, 12.72, s * 24, 3.01, 1.72, 0.83, 12).rotation.z = PI / 2
      tube(g, 0xff8882, -44.12, 12.87, s * 24, 1.47, 0.84, 0.83, 12).rotation.z = PI / 2
    }
    panel(g, 0xc0986d, 6.34, 52.28, 0, 3.96, 3.14, 61.65)
    panel(g, 0xc0986d, 5.17, 54.66, 0, 3.96, 2.08, 61.65)
    panel(g, seam, -10.8, 53.87, 0, 12.64, 2.76, 21.42)
    panel(g, rubber, -10.8, 55.78, 0, 16.47, 2.41, 31.28)
    panel(g, 0xf8efe4, -10.8, 57.29, 0, 14.33, 1.42, 28.31)
    for (let j = -4; j <= 4; j++) box(g, alloy, -10.8, 58.06, j * 2.7, 12.18, 0.73, 1.09)
    for (const x of [-15.3, -12.3, -9.3, -6.3]) box(g, zinc, x, 58.38, 0, 1.15, 0.61, 24.49)
    panel(g, alloy, 34.61, 46.49, 0, 7.61, 3.92, 50.48)
    for (const x of [19, 22, 25, 28]) box(g, steel, x, 49.48, 0, 1.36, 0.91, 33.53)
  }
  for (const g of base.children) {
    if (!g.isGroup || !/^车辆 [1-7]$/.test(g.name)) continue
    const i = Number(g.name.slice(-1)),
      roof = g.children.find(m => m.isGroup)
    if (i <= 3) lowBody(g, roof)
    else if (i <= 5) transport(g, roof)
    else hauler(g)
    g.traverse(m => {
      if (m.isMesh) m.userData.asset = g.name
    })
  }
})()
