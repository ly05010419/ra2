// The imported groups contain world-space vertices grouped by finish. Recover
// their Blender local frames so trim follows each body in all viewing angles.
import * as T from 'three'
import { PI, base, box, ground, group, part, tube, vec } from '../../engine/kit.js'
import { proceduralVehicle } from './chassis.js'
;(() => {
  const poses = [
    // original centre, yaw, horizontal / vertical scales, then new parking pose
    [911.56, 841.43, -0.0318, 0.9911, 0.9381, 911, 831, -0.026, 1.076, 0.977, 1.04],
    [1148.43, 724.56, -0.0197, 0.9856, 0.9731, 1144, 714, 0.106, 1.155, 0.973, 1.05],
    [1378.36, 605.14, -0.0448, 0.9802, 0.9609, 1380, 594.5, 0.05, 1.118, 0.985, 1.068],
    [972.5, 746.47, -0.0028, 0.9989, 0.9967, 977, 746, 0.071, 1.09, 0.995, 1.053],
    [1208.56, 623.75, -0.059, 1.0002, 1.018, 1208.5, 628, -0.124, 1.064, 1.023, 1.06],
    [774.93, 177.45, PI / 2 - 0.005, 0.9679, 0.9796, 784.5, 174.5, PI / 2 - 0.018, 1.036, 0.947, 0.976],
    [835.63, 211.76, PI / 2 - 0.0053, 0.9781, 1.0004, 845, 207, PI / 2 - 0.018, 1.076, 0.969, 0.987],
  ]
  const trim = 0x474a4e,
    shadow = 0x292d34,
    edge = 0xcdd1d1,
    metal = 0xa9b1ba,
    enamel = 0x38558a,
    glass = 0x28394a,
    bronze = 0x8e6945
  // Balance the cool enamel and alloy against the warm backlight. Keep the
  // cargo ribs matte so the raised edges and steel rails catch the highlights.
  const finishes = {
    0x98a0ab: 0xadb4bf,
    0x8c99a6: 0xa4acb5,
    0xa6aab1: 0xbfc4c7,
    0x6a717c: 0x929aa1,
    0x384f78: 0x3f6396,
    0x8694a7: 0x788ba8,
    0x242f48: 0x304460,
    0x808895: 0x9099a3,
    0x435f90: 0x395684,
    0xe1e6e9: 0xafb6bd,
    0x484e5a: 0x616d7a,
    0xb7c1ce: 0xa1abba,
    0xc7cdd5: 0xb0bcc6,
    0x999c9f: 0xbfc6d0,
    0x525150: 0x596068,
    0x1c1f22: 0x333333,
    0x565554: 0x655e54,
    0x4c535e: 0x766f64,
    0x476498: 0x546993,
    0x436fb6: 0x5774a9,
    0xcd9d65: 0xaf8758,
    0x9b7144: 0x885e38,
    0xc5995c: 0xa97948,
    0xd3a668: 0xaa7941,
    0x978f84: 0x937759,
    0x8c6343: 0x805a36,
    0x878f9d: 0xb6b8ba,
    0xca462e: 0xed4638,
  }
  const assets = base.children.filter(m => m.isMesh && /^车辆 [1-7]$/.test(m.userData.asset || m.name))
  // Fold sheet metal around tapered, bevelled corner loops. One shared mesh
  // per panel keeps the three matching bodies in the same instance batch.
  function pressing(x0, x1, z, y, topX0, topX1, topZ, topY) {
    const loop = (a, b, c, h) => [
      [a + 6, h, -c],
      [b - 8, h, -c],
      [b, h, -c + 7],
      [b, h, c - 7],
      [b - 8, h, c],
      [a + 6, h, c],
      [a, h, c - 6],
      [a, h, -c + 6],
    ]
    const low = loop(x0, x1, z, y),
      high = loop(topX0, topX1, topZ, topY),
      points = []
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      points.push(...low[i], ...high[i], ...high[j], ...low[i], ...high[j], ...low[j])
    }
    for (let j = 1; j < 7; j++) points.push(...high[0], ...high[j + 1], ...high[j], ...low[0], ...low[j], ...low[j + 1])
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.computeVertexNormals()
    return geo
  }
  const apron = pressing(-24, 22, 18.6, 28, -23.6, 21.5, 18.3, 31.2)
  const shell = pressing(-23.6, 21.5, 18.3, 31.2, -19.5, 14.4, 14.1, 36.3)
  function accent(g, upper) {
    part(upper, apron, enamel, 0, 0, 0)
    part(upper, shell, 0x9daab9, 0, 0, 0)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 7; j++) {
        const x = -34 + j * 10.4
        // Folded top edges and hardware along the silver side panels.
        box(g, j % 3 === 0 ? metal : edge, x, 21.6, s * 26.8, 9.5, 0.51, 1.14)
        box(g, trim, x, 19.5, s * 28, 8.35, 0.61, 0.32)
        for (const k of [-1, 1]) box(g, edge, x + 3.1 * k, 18.3, s * 28.1, 0.82, 0.82, 0.29)
      }
      box(g, enamel, -4, 23.1, s * 20.8, 36, 1.4, 2.1)
      box(g, shadow, 22.7, 23.3, s * 21.35, 12.4, 2.2, 9.1)
      for (let j = 0; j < 5; j++) box(g, j === 4 ? edge : trim, 18.4 + 2.2 * j, 24.5, s * 21.35, 1.16, 0.83, 7.86)
      box(g, trim, -28, 23, s * 21, 14.4, 2, 9.7)
      box(g, metal, -28, 24.3, s * 21, 12.7, 1.15, 8.4)
      box(g, edge, -28, 25, s * 21, 10, 0.34, 1.6)
      box(g, shadow, -39.55, 14.8, s * 13, 1.23, 4, 8)
      box(g, 0x923c30, -40.3, 15.2, s * 13, 0.63, 2.4, 5)
      box(g, metal, 37, 15.5, s * 21.1, 17, 5.7, 12.6).rotation.z = -0.66
      box(g, edge, 36.8, 18.72, s * 26.36, 17.1, 0.55, 1.26).rotation.z = -0.66
      box(g, trim, 36.57, 19.5, s * 20.8, 0.69, 0.65, 8.4).rotation.z = -0.66
      box(upper, edge, -1.2, 31.45, s * 18, 29, 0.77, 1.02)
      for (const x of [-14, -8, 2, 9]) tube(upper, trim, x, 36.8, s * 11.5, 0.76, 0.87, 1, 6)
      box(g, trim, -39.4, 8.5, s * 9, 2, 2.1, 14.4)
      box(g, metal, -40.7, 8.5, s * 9, 1.46, 2.41, 6.6)
      box(g, metal, 34.1, 16.9, s * 14.5, 26, 3.5, 3.5).rotation.z = -0.49
    }
    box(g, metal, 33.2, 17.2, 0, 26, 3.85, 29).rotation.z = -0.49
    box(g, trim, 43, 11.1, 0, 3.6, 4.2, 26)
    box(g, metal, 44.7, 11.1, 0, 1.42, 2, 23)
    box(g, shadow, -39.6, 14, 0, 1, 6.2, 14.7)
    for (let j = 0; j < 3; j++) box(g, trim, -40.3, 12 + j * 2, 0, 0.72, 0.69, 13.2)
    box(upper, trim, -19, 38, 5.6, 7, 3.9, 10)
    box(upper, metal, -19, 40.5, 5.6, 6.7, 1.6, 9.3)
    for (const j of [-3, 0, 3]) box(upper, shadow, -19, 41.5, 5.6 + j, 4.8, 0.56, 1.02)
    for (const [x, z] of [
      [-9, 7],
      [0, -7],
    ]) {
      box(upper, shadow, x, 42.28, z, 6, 1.3, 3.3)
      box(upper, edge, x, 43.2, z, 4.5, 1.23, 2.4)
      tube(upper, metal, x - 3.3, 42.4, z + 2, 1.36, 2, 1, 8)
      box(upper, edge, x + 3.2, 40.5, z - 2.6, 1.58, 2, 3.8)
      box(upper, trim, x - 5.7, 39, z - 2.3, 1.72, 3.3, 3.4)
    }
    box(upper, metal, 4, 38.2, 3, 7.3, 1.8, 6)
    box(upper, glass, 6.5, 39.45, 3, 1.83, 0.77, 4.6)
  }
  function van(g, upper) {
    for (const s of [-1, 1]) {
      box(g, glass, 21.5, 28.35, s * 16, 13.4, 4, 1.25)
      box(g, metal, 21.5, 31.5, s * 16.8, 15.68, 1.1, 1.3)
      box(g, trim, 18, 28.3, s * 16.8, 1.15, 5.9, 0.61)
      box(g, trim, 25, 24.5, s * 19.7, 9, 1.3, 4)
      box(g, trim, 42.5, 18.3, s * 13, 5.6, 4.6, 6.6)
      box(g, edge, 45.3, 18.7, s * 13, 1.48, 2.58, 4)
      box(g, metal, 42.2, 20.8, s * 13, 6.7, 0.87, 6.7)
      box(g, glass, -40.6, 15.6, 13 * s, 2.1, 5, 7)
      box(g, 0xa54432, -41.8, 16, 13 * s, 1.5, 2.8, 5)
      box(g, metal, -5, 24.7, s * 24, 49, 1.11, 1.3)
      box(g, enamel, -8, 30.5, s * 19.87, 18, 2.6, 2.5)
      box(g, 0xb4945d, 6.1, 22.17, s * 24.6, 12.7, 3.6, 0.96)
      for (const x of [-28, -7, 22]) {
        tube(g, metal, x, 11.5, s * 25.55, 3.25, 0.84, 1, 12).rotation.x = PI / 2
        tube(g, trim, x, 11.5, s * 26.1, 1.47, 0.65, 1, 8).rotation.x = PI / 2
      }
      box(upper, enamel, -9, 45, s * 24.6, 21, 4.7, 0.8)
      box(upper, metal, -9, 51.1, s * 24.65, 27, 9, 0.83)
      for (const x of [-23, -9, 5]) {
        box(upper, trim, x, 48, s * 25.2, 2.4, 23.2, 1.3)
        box(upper, edge, x + 0.3, 48, s * 25.74, 1.35, 21.6, 1.04)
      }
      box(upper, trim, -27, 48, s * 13, 1.7, 17, 17.4)
      for (let i = 0; i < 5; i++) box(upper, metal, -28.1, 41.5 + 3.1 * i, s * 13, 1.3, 1.52, 14)
      box(upper, edge, -9, 59.36, s * 24, 35.6, 1.1, 1.7)
      box(upper, metal, -1, 59.7, s * 12.7, 7, 1.5, 14)
    }
    box(g, metal, 31.32, 28.6, 0, 2.5, 8, 28.2).rotation.z = 0.51
    box(g, glass, 32.31, 29.3, 0, 1.56, 4.3, 26.8).rotation.z = 0.51
    box(g, trim, 32.97, 29.8, 0, 0.86, 4.5, 1.25).rotation.z = 0.51
    box(g, metal, 38, 20.24, 0, 17.25, 4, 32.7).rotation.z = -0.68
    for (const s of [-1, 1]) {
      box(g, edge, 37.7, 21.3, s * 16, 17.4, 3.7, 2.88).rotation.z = -0.68
      box(g, metal, 31, 28.5, s * 14.7, 2.5, 8.33, 2).rotation.z = 0.51
      box(g, trim, -40.5, 10.8, s * 8, 2.5, 3.5, 16)
      box(g, metal, -42, 10.8, s * 8, 1.1, 2.3, 6.7)
    }
    box(g, trim, 41.4, 12.55, 0, 4.7, 5.5, 24)
    box(g, metal, 43.4, 11.3, 0, 1.8, 2.5, 26)
    for (let i = -3; i <= 3; i++) box(g, glass, 44, 13.8, i * 2.7, 0.7, 1.35, 1.5)
    box(upper, trim, -8, 59, 0, 24, 1.6, 4)
    box(upper, metal, -5, 60.9, 0, 17.4, 1.8, 24.3)
    box(upper, edge, -5, 62, 0, 14.4, 0.74, 20.4)
  }
  function carrier(g) {
    for (const s of [-1, 1]) {
      box(g, trim, 5, 18.8, s * 39, 68, 2.1, 2.37)
      box(g, enamel, 20, 25.9, s * 36.6, 27.5, 6.6, 2.1)
      box(g, glass, 30, 38.75, s * 28.8, 11, 7, 2)
      box(g, edge, 27, 42.9, s * 28.3, 15, 2.3, 2.5)
      box(g, metal, 31, 44.5, s * 30.7, 10.4, 3.6, 6.7)
      box(g, bronze, -14, 46.6, s * 32.1, 46, 3.4, 3.1)
      box(g, trim, -14, 43, s * 32.6, 45, 1.8, 2.4)
      box(g, bronze, -15, 51.25, s * 30.6, 43, 2.6, 2.4)
      box(g, trim, 39, 26, s * 22, 3.6, 6.3, 10)
      box(g, edge, 41, 27.2, s * 22, 1.33, 3.2, 7)
      box(g, 0xdd4c35, -40.3, 17, s * 25, 1.9, 3.5, 4.4)
      box(g, trim, 38.8, 19.5, s * 30, 7.3, 5.3, 14)
      box(g, metal, 40, 22.4, s * 30, 6.6, 1.2, 11.6)
      box(g, trim, 45.1, 14.4, s * 31.7, 16.3, 4.2, 13)
      box(g, metal, 46.6, 16.66, s * 31.7, 14.35, 1.4, 11.45)
      for (const x of [44, 47, 50]) box(g, trim, x, 17.37, s * 31.7, 1, 0.65, 9.5)
      box(g, edge, 53.42, 14.55, s * 31.7, 1.4, 2.4, 10.2)
      for (let j = 0; j < 5; j++) {
        const x = -30 + 15 * j
        tube(g, 0xb8b3a5, x, 8.8, s * 39.12, 3, 0.97, 1, 12).rotation.x = PI / 2
        tube(g, trim, x, 8.8, s * 39.78, 1.5, 0.84, 1, 8).rotation.x = PI / 2
        box(g, metal, x, 18.05, s * 40.2, 9.4, 0.74, 0.68)
      }
      box(g, metal, 38.6, 38.8, s * 26, 3.2, 9.3, 3.1)
      box(g, trim, -39.9, 10.4, s * 15, 2.7, 5.3, 30)
      box(g, metal, -41, 10.4, s * 21, 2.4, 2.8, 8.8)
      tube(g, metal, 22, 32, s * 37.2, 4.5, 1.8, 1, 12).rotation.x = PI / 2
      tube(g, trim, 22, 32, s * 38.1, 3.2, 1.92, 1, 12).rotation.x = PI / 2
      tube(g, metal, 22, 32, s * 39, 1.7, 1.3, 1, 8).rotation.x = PI / 2
      for (const x of [-33, -25, -17, -9, -1]) {
        box(g, bronze, x, 32.8, s * 34, 1.4, 22, 2.6)
        box(g, metal, x, 43.5, s * 35.4, 1.2, 1.3, 0.77)
      }
      for (const z of [6, 14, 23]) box(g, trim, -39.3, 36, z * s, 1.2, 3.3, 5.9)
    }
    box(g, glass, 39.16, 37.25, 0, 2.6, 8.4, 47)
    box(g, metal, 39.1, 41.92, 0, 3.33, 1.75, 49.5)
    for (const z of [-12, 0, 12]) box(g, trim, 40.5, 37.3, z, 1.12, 8.7, 1.35)
    box(g, trim, 39.27, 25.9, 0, 1.9, 10.68, 27)
    for (let j = -2; j <= 2; j++) box(g, metal, 40.5, 26.2 + j * 1.89, 0, 1.1, 0.94, 25)
    box(g, trim, 39.64, 14.3, 0, 4.3, 8.2, 53.7)
    box(g, metal, 41.8, 13.5, 0, 1.93, 2.43, 49.5)
    box(g, trim, 24, 47.87, 0, 12.2, 1.45, 38)
    for (let j = -5; j <= 5; j++) box(g, edge, 24, 48.9, j * 3, 11.9, 1.2, 1.5)
    box(g, bronze, -14, 49.94, 0, 43.3, 5.5, 2.42)
    box(g, trim, -15, 53.04, 0, 17.3, 2.2, 34)
    box(g, metal, -15, 54.64, 0, 14.9, 1.65, 32)
    for (const z of [-12, 12]) box(g, edge, -15, 55.55, z, 14.7, 0.93, 2.7)
    for (let j = -3; j <= 3; j++) box(g, trim, -15, 55.47, j * 2.7, 10.4, 0.81, 1.33)
  }
  const shared = new Map()
  poses.forEach(([u, v, a, sz, sy, x, y, yaw, l, h, w], i) => {
    const name = '车辆 ' + (i + 1),
      parts = assets.filter(m => (m.userData.asset || m.name) === name)
    const g = group(x, y, yaw)
    g.name = name
    g.scale.set(l, h, w)
    const local = new T.Matrix4()
      .compose(ground(u, v), new T.Quaternion().setFromAxisAngle(vec(0, 1, 0), a), vec(sz, sy, sz))
      .invert()
    const upper = new T.Group()
    if (i < 3) upper.position.set(3.1, -2.14, 0)
    else {
      upper.rotation.y = i === 3 ? 0.345 : -0.38
      upper.scale.set(0.93, 1, 0.965)
      upper.position.set(-8, 1.6, -1.05).sub(vec(-9 * 0.93, 0, 0).applyQuaternion(upper.quaternion))
    }
    upper.updateMatrix()
    const normalMatrix = new T.Matrix3().getNormalMatrix(upper.matrix)
    let tyreBottom = proceduralVehicle(g, upper, i)
    for (const m of parts) {
      // Matching castings have the same topology once the source placement is
      // removed. Keep the two turned roof variants independent.
      const code = m.material.color.getHex()
      const family = i < 3 ? 'low' : i < 5 ? name : 'cargo'
      const key = family + '-' + code
      const first = shared.get(key)
      if (first) {
        m.geometry = first.geometry
        m.material = first.material
        tyreBottom = Math.min(tyreBottom, m.geometry.boundingBox.min.y)
        g.add(m)
        continue
      }
      shared.set(key, m)
      const geo = m.geometry
      geo.applyMatrix4(local)
      const p = geo.attributes.position,
        n = geo.attributes.normal,
        q = vec(0, 0, 0)
      for (let j = 0; j < p.count; j++) {
        const x = p.getX(j),
          y = p.getY(j),
          z = p.getZ(j)
        if (i < 3) {
          // Fold the blunt ends under the oblique nose sheet.
          if (code === 0x98a0ab && x > 30) p.setX(j, x - 14)
          if (code === 0x3c414a && x > 30 && y > 12) p.setY(j, y - 5.8)
          if (code === 0xa6aab1 && x > 20 && Math.abs(z) < 15.2 && y < 28) p.setY(j, y - 5.9)
          if (y > 27.3 && code !== 0x384f78) {
            const insideShell = code === 0x8694a7
            p.setX(j, (insideShell ? (x + 4) * 0.79 - 4 : x) + upper.position.x)
            if (insideShell) p.setZ(j, z * 0.78)
            p.setY(j, (code === 0x444342 && y > 37 ? 37 + (y - 37) * 0.53 : y) + upper.position.y)
          }
        } else if (i < 5) {
          if (code === 0xb7c1ce && x > 30) p.setX(j, x - 10)
          if (code === 0x808895 && Math.abs(z) < 16.3 && x > 24 && y < 34) p.setY(j, y - Math.max(0, x - 25) * 0.37)
          if (code === 0x484e5a && x > 30 && y > 12) p.setY(j, y - 3.1)
          // The blue-grey base ring reaches 39. The separate light metal
          // straps have a lower lip at 36.5, which turns with the housing.
          if (y < 36.25 || (y < 39.05 && code === 0x484e5a)) continue
          q.fromBufferAttribute(p, j).applyMatrix4(upper.matrix)
          p.setXYZ(j, q.x, q.y, q.z)
          q.fromBufferAttribute(n, j).applyNormalMatrix(normalMatrix)
          n.setXYZ(j, q.x, q.y, q.z)
        } else if (code === 0x565554 && y < 3) p.setY(j, y + 4.1)
        else if (code === 0xd2d8e0 && y > 50) p.setY(j, y - 0.86)
      }
      if (finishes[code]) m.material.color.setHex(finishes[code])
      if ([0x98a0ab, 0x3c414a, 0x808895, 0x484e5a].includes(code)) geo.computeVertexNormals()
      geo.computeBoundingBox()
      tyreBottom = Math.min(tyreBottom, geo.boundingBox.min.y)
      geo.computeBoundingSphere()
      g.add(m)
    }
    if (i < 3) {
      g.add(upper)
      accent(g, upper)
    } else if (i < 5) {
      g.add(upper)
      van(g, upper)
    } else carrier(g)
    g.traverse(m => {
      if (m.isMesh) m.userData.asset = name
    })
    // The concrete top is 0.5. Seat the tyres by 0.02 to avoid a lit slit.
    g.position.y = 0.48 - h * tyreBottom
  })
})()
