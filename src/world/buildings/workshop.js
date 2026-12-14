// Workshop fittings live in the Blender assemblies' local frames. They
// follow the parent buildings through the final registration pass.
import * as T from 'three'
import { PI, ball, base, beam, box, ground, mat, part, tube, vec } from '../../engine/kit.js'
{
  const iron = 0x34363b,
    darkSteel = 0x46484c,
    zinc = 0xb3bac0,
    satin = 0x899199
  const gasket = 0x22252a
  const sides = [-1, 1],
    up = vec(0, 1, 0),
    sections = new Map()
  function cached(key, make) {
    if (!sections.has(key)) sections.set(key, make())
    return sections.get(key)
  }
  function mount(u, v, yaw, w = 1, h = w, asset) {
    const node = asset ? new T.Object3D() : new T.Group()
    node.position.copy(ground(u, v))
    node.rotation.y = yaw
    node.scale.set(w, h, w)
    if (asset) node.userData.asset = asset
    base.add(node)
    node.updateMatrix()
    return node
  }
  function local(g, x, y, z) {
    const node = new T.Group()
    node.position.set(x, y, z)
    g.add(node)
    return node
  }
  // A formed sheet between two rails, with continuous normals along each.
  function ribbon(count, edge, strip = { positions: [], indices: [] }) {
    const { positions, indices } = strip,
      offset = positions.length / 3
    for (let i = 0; i <= count; i++) {
      for (const p of edge(i / count)) positions.push(p.x, p.y, p.z)
      const k = offset + i * 2
      if (i < count) indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
    }
    return strip
  }
  function formed({ positions, indices }) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    return geo
  }
  function spun(g, color, x, y, z, profile) {
    const shape = cached(
      'turned' + profile.join('/'),
      () =>
        new T.LatheGeometry(
          profile.map(p => new T.Vector2(...p)),
          48,
        ),
    )
    return part(g, shape, color, x, y, z)
  }
  // The export packs multiple solid parts into one mesh for each paint.
  // Remove only complete, superseded parts and keep the remaining normals.
  function omit(mesh, predicate) {
    const geo = mesh.geometry,
      p = geo.attributes.position,
      index = geo.index.array
    const exclude = new Uint8Array(p.count),
      a = vec()
    for (let i = 0; i < p.count; i++) exclude[i] = predicate(a.fromBufferAttribute(p, i))
    const keep = []
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i],
        b = index[i + 1],
        c = index[i + 2]
      if (!exclude[a] || !exclude[b] || !exclude[c]) keep.push(a, b, c)
    }
    if (keep.length === 0) base.remove(mesh)
    else if (keep.length !== index.length) geo.setIndex(keep)
  }
  // A rectangular clerestory goes through all three skins of the curved
  // roof. Clip the few triangles which cross a jamb, keeping the normals at
  // each new edge on the original sheet.
  function aperture(mesh, planes) {
    const geo = mesh.geometry,
      { position, normal } = geo.attributes,
      idx = geo.index.array
    let p = position.array,
      n = normal.array
    const keep = []
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i],
        b = idx[i + 1],
        c = idx[i + 2]
      if (
        planes.some(
          ([k, v, s]) => (p[3 * a + k] - v) * s < 0 && (p[3 * b + k] - v) * s < 0 && (p[3 * c + k] - v) * s < 0,
        )
      ) {
        keep.push(a, b, c)
        continue
      }
      if (!Array.isArray(p)) {
        p = Array.from(p)
        n = Array.from(n)
      }
      let poly = [a, b, c]
      for (const [k, v, s] of planes) {
        if (poly.length < 3) break
        const inner = [],
          outer = []
        let prev = poly[poly.length - 1],
          d = (p[prev * 3 + k] - v) * s
        for (const id of poly) {
          const dist = (p[id * 3 + k] - v) * s
          if (d < 0 !== dist < 0) {
            const mid = p.length / 3,
              mix = d / (d - dist)
            for (let j = 0; j < 3; j++) {
              p.push(p[3 * prev + j] * (1 - mix) + p[3 * id + j] * mix)
              n.push(n[3 * prev + j] * (1 - mix) + n[3 * id + j] * mix)
            }
            inner.push(mid)
            outer.push(mid)
          }
          if (dist < 0) outer.push(id)
          else inner.push(id)
          prev = id
          d = dist
        }
        for (let j = 2; j < outer.length; j++) keep.push(outer[0], outer[j - 1], outer[j])
        poly = inner
      }
    }
    if (Array.isArray(p)) {
      geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
      geo.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
      geo.setIndex(keep)
      geo.computeBoundingSphere()
    }
  }
  // Lower the projecting hangar bay over the entrance. The six main
  // roof sections keep their original curvature.
  {
    const parent = base.children.find(o => o.isGroup && o.position.distanceToSquared(ground(1166.75, 495.77)) < 0.001)
    const g = local(parent, 0, 0, 0)
    const span = parent.scale.x,
      center = parent.position
    const blend = z => Math.max(0, Math.min(1, (z + 26) / 29))
    const sag = x => 0.108 + 0.00076 * x
    const taper = x => -3.35 - 0.014 * x
    function crown(x, y, z) {
      const t = blend(z)
      return y - Math.max(0, y - 48) * sag(x) * t * t * (3 - 2 * t)
    }
    for (const mesh of [...base.children]) {
      if (!mesh.isMesh || mesh.userData.asset !== '车库') continue
      const color = mesh.material.color.getHex()
      if (color === 0x545455)
        omit(mesh, p => {
          const x = (center.z - p.z) / span,
            z = (p.x - center.x) / span
          return x > 74 && z > -86 && z < -78
        })
      if (color === 0x385b96 || color === 0x71706e) {
        omit(mesh, p => {
          const x = (center.z - p.z) / span,
            z = (p.x - center.x) / span
          return color === 0x385b96
            ? x > 0
            : x > 74.9 && x < 89.4 && z > -211 && (z < -208 || z > 8.5) && p.y >= 17.8 * span && p.y < 50.1 * span
        })
      }
      if ([0x3c4f77, 0x636d7c, 0xeaf6ff, 0xdeefff, 0xecf8ff].includes(color)) {
        aperture(mesh, [
          [0, center.x - 111.7 * span, 1],
          [0, center.x - 74 * span, -1],
          [1, 44.5 * span, 1],
          [1, 63.8 * span, -1],
          [2, center.z - 68 * span, -1],
        ])
      }
      if (color === 0x5d84c8) {
        // Fit the inspection doors closer to the ridge, following the barrel.
        mesh.material = mat(0x4777de)
        const { position: p, normal: n } = mesh.geometry.attributes
        const normal = vec(),
          k = 0.779
        for (let i = 0; i < p.count; i++) {
          const x = (center.z - p.getZ(i)) / span,
            u = k * x
          const a = Math.sqrt(8100 - x * x),
            b = Math.sqrt(8100 - u * u)
          p.setZ(i, center.z - u * span)
          p.setY(i, p.getY(i) + span * (0.75 + 0.73 * (b - a)))
          const dz = 0.73 * x * (1 / a - (k * k) / b)
          normal.set(n.getX(i), n.getY(i), (n.getZ(i) + n.getY(i) * dz) / k).normalize()
          n.setXYZ(i, normal.x, normal.y, normal.z)
        }
        mesh.geometry.computeBoundingSphere()
        continue
      }
      if (color === 0xb1bcce) omit(mesh, p => p.y > 117.42 * span)
      if (color === 0xffffff) {
        if (mesh.geometry.attributes.position.count === 216) {
          base.remove(mesh)
          continue
        }
        omit(mesh, p => p.x - center.x > -25 * span)
      }
      if ([0x24272a, 0xd7c8af, 0xffdb4c, 0xd5d6d6].includes(color)) {
        base.remove(mesh)
        continue
      }
      if ([0xb1bcce, 0x71706e, 0xd4d7dc].includes(color))
        omit(mesh, p => p.x - center.x > 10.7 * span && p.y < 25 * span && Math.abs(p.z - center.z) < 66 * span)
      const { position: p, normal: n } = mesh.geometry.attributes
      const normal = vec()
      for (let i = 0; i < p.count; i++) {
        const x = (center.z - p.getZ(i)) / span,
          y = p.getY(i) / span,
          z = (p.getX(i) - center.x) / span
        if (z <= -26 || y < 47.72) continue
        const t = blend(z),
          f = t * t * (3 - 2 * t),
          s = sag(x)
        p.setY(i, span * crown(x, y, z))
        p.setZ(i, p.getZ(i) - span * taper(x) * f)
        // Inverse transpose of the local height change for the smooth metal.
        normal.fromBufferAttribute(n, i)
        normal.y /= 1 - s * f
        normal.z = (normal.z - normal.y * (y - 48) * 0.00076 * f) / (1 - 0.014 * f)
        normal.x += ((normal.y * (y - 48) * s + normal.z * taper(x)) * 6 * t * (1 - t)) / 29
        normal.normalize()
        n.setXYZ(i, normal.x, normal.y, normal.z)
      }
      mesh.geometry.computeBoundingSphere()
    }
    // Release the former floor trim and the two circular lips. The new
    // entrance has a higher sill, thicker inner liner and a tapered arch.
    for (const obj of [...parent.children]) {
      if (obj.isGroup && obj.position.x === 74) {
        for (const panel of [...obj.children]) if (panel.position.x < 126) obj.remove(panel)
      }
      if (!obj.isMesh) continue
      const p = obj.position
      if (p.y > 96 && p.z < -30 && Math.abs(p.x) > 57 && Math.abs(p.x) < 59) {
        p.x *= 0.779
        p.y += 6.8
      }
      if (
        (obj.geometry.type === 'TorusGeometry' && p.z > 5) ||
        (Math.abs(p.x) < 70 && p.y <= 26 && p.z >= -45) ||
        (p.x === 0 && p.y < 20 && p.z <= -58)
      )
        parent.remove(obj)
    }
    // The service wall has a bank of louvres beneath the clerestory.
    // Sills and jambs follow the existing piers. The rear bays stay solid.
    for (const [a, b] of [
      [-209, -112],
      [-21, 9.5],
    ]) {
      box(g, 0x71706e, 82, 34, (a + b) / 2, 14, 32, b - a)
      if (b < 0) box(g, 0x385b96, 89, 43, -157.75, 5, 10, 91.5)
    }
    box(g, 0x71706e, 82, 21.5, -66.5, 14, 7, 92)
    box(g, 0x71706e, 82, 47.5, -44.5, 14, 5, 48)
    box(g, 0x385b96, 89, 46, -48.5, 5, 4, 41)
    box(g, 0x545455, 82, 16, -82, 15, 19, 6)
    for (const z of [-35.5, -66.5, -97.5]) {
      for (const y of [25.1, z === -97.5 ? 38 : 44]) {
        const offset = y > 30 && z === -66.5 ? 5.5 : 0
        box(g, iron, 82, y, z + offset, 17.1, 1.9, 24.5 - 2 * offset)
      }
      for (const s of sides) {
        const post = z + s * 12.7
        if (Math.abs(post + 82) > 8) box(g, 0x385b96, 89, 34.4, post, 5.1, 20.2, 2.4)
      }
      if (z === -66.5) {
        for (const y of [28, 33.6, 37.2]) box(g, satin, 82, y, z, 15.2, 0.83, 24.6).rotation.z = 0.39
      } else {
        box(g, darkSteel, 82, z === -97.5 ? 31.56 : 34.5, z, 12, z === -97.5 ? 11.2 : 17.1, 25)
        for (let j = 0; j < (z === -97.5 ? 3 : 5); j++)
          box(g, satin, 89, 28 + j * 3.2, z, 1.4, 1.48, 24.6).rotation.z = 0.39
      }
    }
    const vent = local(g, 88.1, 54.1, -92.85)
    vent.rotation.z = 0.188
    for (const s of sides) {
      box(vent, iron, 0, 0, 18.73 * s, 9.3, 20.8, 1.85)
    }
    box(vent, iron, 0, 9.81, 0, 8.9, 1.54, 39)
    box(vent, 0x385b96, 4.1, 9.81, 0, 4.2, 1.9, 40)
    box(vent, iron, 3.5, -14.1, 0, 3.02, 1.37, 39)
    box(vent, satin, 4.97, -13.92, 0, 0.91, 0.98, 39.3)
    // Carry the interrupted barrel rib down into the sill.
    box(vent, 0x354e74, 3.23, -2.2, 2.61, 2.64, 24.68, 1.97)
    box(vent, satin, 4.68, -2.24, 2.61, 0.77, 24.75, 1.27)
    for (const s of sides) box(vent, iron, 2.75, -11.77, 18.75 * s, 6.2, 6.22, 2.08)
    const sheets = new Map()
    function sheet(color, count, edge) {
      sheets.set(color, ribbon(count, edge, sheets.get(color)))
    }
    function arc(radius, z, angle) {
      const x = radius * Math.cos(angle)
      const tuck = Math.max(0, 72 - radius) * 0.61 * Math.sin(angle)
      const t = blend(z)
      return vec(x + taper(x) * t * t * (3 - 2 * t), crown(x, 48 + 0.73 * radius * Math.sin(angle), z) - tuck, z)
    }
    function band(color, r1, z1, r2, z2) {
      sheet(color, 64, t => [arc(r2, z2, t * PI), arc(r1, z1, t * PI)])
    }
    // Rounded blue panes seat on a recessed backplate. Their crossbars
    // follow the transition from the main roof into the lower canopy.
    for (const z of [-20.87, -3.45]) {
      const s = z < -12 ? 1 : -1
      band(gasket, 87.2, z - 1.6 * s, 89.1, z - 0.81 * s)
      band(iron, 89.1, z - 0.81 * s, 89.1, z + 0.78 * s)
      band(gasket, 89.1, z + 0.78 * s, 86.55, z + 1.29 * s)
    }
    for (let i = 1; i < 16; i++) {
      const a = (i * PI) / 16
      sheet(i < 8 ? iron : gasket, 12, t => {
        const z = -21 + 18 * t
        return [arc(89.36, z, a - 0.013), arc(89.36, z, a + 0.013)]
      })
      for (const s of sides)
        sheet(gasket, 12, t => {
          const z = -21 + 18 * t
          return [arc(89.36, z, a + s * 0.013), arc(86.67, z, a + s * 0.019)]
        })
    }
    // A deep return on the sunward half shades the inset glazing.
    function shade(a, r, z) {
      const depth = Math.max(0, Math.sin(2 * a)) * Math.sin(a)
      return arc(r, z + 3.1 * depth, a)
    }
    band(0x354e74, 93, -27, 95.3, -26.7)
    sheet(0x8e8f8d, 64, t => [shade(t * PI, 95.3, -22.2), arc(95.3, -26.7, t * PI)])
    sheet(0x354e74, 64, t => [shade(t * PI, 94.6, -21.45), shade(t * PI, 95.3, -22.2)])
    sheet(iron, 64, t => [shade(t * PI, 86.5, -21.45), shade(t * PI, 94.6, -21.45)])
    band(gasket, 90.7, -2.63, 90.7, 3.8)
    band(0x606468, 90.7, 3.8, 90.7, 6.1)
    band(darkSteel, 90.7, 6.1, 89.4, 7)
    band(iron, 89.4, 7, 74, 7)
    band(darkSteel, 75, 7.3, 72, 8.5)
    band(gasket, 72, 8.5, 72, 2)
    band(darkSteel, 72, 2, 68, 2)
    band(iron, 68, 2, 65.5, 0.7)
    band(iron, 65.5, 0.7, 65.5, -12)
    band(darkSteel, 65.5, -12, 78, -12)
    const coverPaint = [0x74736d, 0x706f6b]
    for (let j = 0; j < 19; j++) {
      const left = (PI * j) / 19 + 0.009,
        right = (PI * (j + 1)) / 19 - 0.009
      const face = t => left + (right - left) * t
      sheet(coverPaint[j % 2], 5, t => [arc(75, 7.64, face(t)), arc(88.8, 7.64, face(t))])
      sheet(0x8e8f8d, 5, t => [arc(88.8, 7.64, face(t)), arc(89.4, 7, face(t))])
      const bolt = arc(85, 7.88, face(0.5))
      tube(g, satin, bolt.x, bolt.y, bolt.z, 0.85, 0.85, 1, 6).rotation.x = PI / 2
    }
    for (const s of sides) {
      // Folded crest flashing and channels following the arched glazing.
      const lip = (side, z) => {
        const t = (z + 24.5) / 35.1,
          x = -4.1 + 4.4 * t + side * (1 + 0.11 * t)
        return arc(95.7, z, Math.acos(x / 95.7))
      }
      sheet(0xf5f7fb, 24, t => {
        const z = -24.5 + t * 35.1
        return [lip(s * 0.7, z), lip(s * 14.8, z)]
      })
      sheet(zinc, 24, t => {
        const z = -24.5 + t * 35.1,
          a = lip(s * 14.8, z)
        return [a, vec(a.x, a.y - 4, z)]
      })
      sheet(iron, 8, t => {
        const p = lip(s * (0.7 + 14.1 * t), 10.6)
        return [p, vec(p.x, p.y - 4, p.z)]
      })
      for (const x of [68.5, 73.2]) {
        box(g, iron, s * x, 35.8, 3, 5.6, 26, 10)
        box(g, satin, s * x, 35.2, 8.1, 1.3, 25.6, 1.3)
      }
      box(g, darkSteel, s * 69, 17.2, 8, 11, 29.7, 14)
      box(g, 0x25457d, s * 71, 7.2, 17.1, 9.3, 9.1, 11)
      box(g, 0x5982bd, s * 71, 11.8, 17.1, 9.7, 0.93, 11.6)
      box(g, gasket, s * 65, 35, 11, 5.2, 4, 4)
      box(g, 0xffcf56, s * 65, 35.1, 13.2, 3.6, 1.65, 1.1)
    }
    // A folded ridge cap with twin rain channels. The shoulders of the
    // six vent trays overhang the blue spine on the service side.
    box(g, 0x354e74, 2.1, 116.29, -116, 47, 1.96, 186.5)
    box(g, zinc, -13.57, 117.93, -116, 12.41, 1.8, 186.5)
    box(g, darkSteel, -5.7, 118, -116, 4.62, 1.87, 186)
    box(g, zinc, -5.7, 118.88, -116, 1.12, 0.97, 186.4)
    box(g, zinc, 2.83, 118.55, -116, 13.07, 2.42, 186.5)
    box(g, satin, 17.2, 117.41, -116, 17.7, 1.73, 186)
    for (let i = 0; i < 6; i++) {
      const z = -32.7 - i * 29.12
      box(g, gasket, 17.84, 118.7, z, 18.75, 1.15, 19)
      for (let j = 0; j < 4; j++) box(g, 0xf5f7fb, 9.34 + 5.73 * j, 119.7, z, 2.46, 1.54, 18.64).rotation.z = 0.22
      for (const s of sides) box(g, zinc, 17.9, 119.15, z + s * 9.39, 19.7, 1.87, 1.9)
      for (const s of sides) {
        const x = 39 * s
        box(g, 0x354e74, x, 109.32, z - 12.4, 3.8, 1.54, 5.1).rotation.z = -s * 0.32
        box(g, 0x637790, x, 110.21, z - 12.4, 2.4, 0.74, 4.2).rotation.z = -s * 0.32
      }
    }
    for (const [color, strips] of sheets) part(g, formed(strips), color, 0, 0, 0)
    const top = 24.2,
      bottom = 0.56,
      projection = 75,
      run = Math.hypot(projection, top - bottom)
    box(g, darkSteel, 0, 18.3, -80, 146, 9.3, 174)
    box(g, 0x989ea4, 0, 23.08, -69, 143, 0.62, 152)
    for (const z of [-49, -84, -119]) box(g, iron, 0, 23.5, z, 137, 0.24, 1.2)
    for (const x of [-39, 39]) box(g, darkSteel, x, 23.58, -93, 4.7, 0.45, 94)
    box(g, 0xd5cdbc, 14, 23.6, -49.7, 64, 0.54, 16.3)
    box(g, darkSteel, 39, 23.94, -49.7, 5, 0.62, 16)
    box(g, 0x35312b, 0, 23.55, -18.7, 105, 0.28, 44.3)
    for (let i = -4; i <= 3; i++) box(g, 0xf7b63e, 10.8 * i + 2.94, 23.96, -20.4, 4.87, 0.31, 36.3).rotation.y = 0.375
    box(g, 0x817e79, 0, 23.8, 5.2, 124, 1.4, 2)
    for (const s of sides) {
      box(g, darkSteel, 59 * s, 23.4, 6, 14, 1.9, 8)
      box(g, satin, 59 * s, 24.5, 9, 13, 0.83, 1)
    }
    const ramp = local(g, 2, (top + bottom) / 2, 5 + projection / 2)
    ramp.rotation.x = Math.atan2(top - bottom, projection)
    box(ramp, iron, 0, -1.37, 0, 102.7, 2.4, run)
    box(ramp, darkSteel, 0, -0.17, run / 2, 101.4, 1.43, 1.27)
    for (const s of sides) {
      for (let i = 0; i < 3; i++) {
        const z = ((i - 1) * run) / 3
        box(ramp, i === 0 ? 0x989ea4 : 0xd5d6d6, s * 16.72, 0.18, z, 32.45, 0.69, run / 3 - 0.91).userData.asset =
          '车库'
        for (const x of [2.4, 30.6])
          for (const offset of [-10.6, 10.6]) tube(ramp, 0x747779, s * x, 0.65, z + offset, 0.63, 0.36, 1, 6)
      }
      for (const x of [34.5, 50.2]) box(ramp, s > 0 ? 0xa99f8c : 0x575958, s * x, 0.97, 0, 1.86, 3.35, run + 1.6)
      for (let i = 0; i < 18; i++) {
        const z = run * ((i + 0.5) / 18 - 0.5)
        box(ramp, s > 0 ? 0xd4d7dc : 0x66696c, s * 42.3, 0.73, z, 13.4, 1.7, 3.37).userData.asset = '车库'
        box(ramp, 0x6a7280, s * 42.3, 1.62, z + 0.86, 13, 0.47, 0.59)
      }
    }
  }
  // A curved pipe joins the return filter to the tall separator. Crossed
  // wires span the opening underneath the pipe.
  {
    const name = '车库 · 回风塔',
      g = mount(975, 422, 0, 1, 1.08, name)
    const inv = g.matrix.clone().invert()
    for (const mesh of [...base.children]) {
      if (!mesh.isMesh || mesh.userData.asset !== name) continue
      const c = mesh.material.color.getHex()
      if (c === 0x36393b || c === 0x24272a || c === 0x71706e) {
        base.remove(mesh)
        continue
      }
      if (c === 0xb1bcce || c === 0x636d7c || c === 0xd4d7dc) {
        mesh.updateMatrix()
        const toLocal = inv.clone().multiply(mesh.matrix)
        omit(mesh, p => {
          p.applyMatrix4(toLocal)
          if (c === 0x636d7c) return p.y > 38
          if (c === 0xd4d7dc) return p.z > 31
          return p.y > 33 && p.y < 72 && p.z > 12
        })
      }
    }
    const body = local(g, 13.3, 0, 51.9)
    body.scale.y = 1.066
    tube(body, 0x36393b, 0, 17.4, 0, 19.65, 34.8, 1, 40)
    tube(body, iron, 0, 35.8, 0, 20.88, 9.2, 1, 40)
    for (const y of [5, 9.3, 31.7]) tube(body, 0x545455, 0, y, 0, 21.3, 2.4, 1, 40)
    for (let i = 0; i < 16; i++) {
      const a = (PI * i) / 8
      box(body, 0x545455, 19.58 * Math.sin(a), 20, 19.58 * Math.cos(a), 1.85, 21, 1.2).rotation.y = a
    }
    spun(body, 0x7787a0, 0, 0, 0, [
      [20.05, 38.9],
      [21, 39.6],
      [21.1, 41.4],
      [20.86, 42.6],
      [19.4, 43.8],
      [16.7, 44.1],
      [15.5, 43.3],
      [15.5, 39.1],
    ])
    for (let i = -5; i <= 5; i++) {
      const x = i * 2.83,
        length = 2 * Math.sqrt(16.2 ** 2 - x * x)
      box(body, 0x7787a0, x, 42.9, 0, 0.59, 0.65, length)
      box(body, 0x7787a0, 0, 42.4, x, length, 0.65, 0.59)
    }
    const neck = local(body, 0, 0, 0)
    neck.rotation.y = Math.atan2(body.position.x, body.position.z)
    tube(neck, 0x545455, 0, 44.1, 0, 5.6, 2.4, 0.74, 20)
    tube(neck, 0x71706e, 0, 47.85, 0, 2.58, 6.9, 1, 20)
    const elbow = part(neck, new T.TorusGeometry(7, 2.58, 12, 16, PI / 2), 0xb1bcce, 0, 51.3, -7)
    elbow.rotation.y = -PI / 2
    tube(neck, 0xb1bcce, 0, 58.3, -19, 2.58, 24, 1, 20).rotation.x = PI / 2
    for (const z of [-10.8, -24.3]) tube(neck, 0x545455, 0, 58.3, z, 3.81, 1.8, 1, 20).rotation.x = PI / 2
    body.traverse(m => {
      if (m.isMesh && ![0x7787a0, iron].includes(m.material.color.getHex())) m.userData.asset = name
    })
  }
  // A single rolled bend joins the raised duct to the front air intake.
  {
    const name = '车库 · 风道 -61'
    const g = mount(908.87, 436.57, -PI / 2, 1, 0.945, name)
    for (const mesh of [...base.children]) {
      if (!mesh.isMesh || mesh.userData.asset !== name) continue
      const c = mesh.material.color.getHex()
      if (c === 0x636d7c || c === 0x5d84c8 || c === 0x5892ef || c === 0xb1bcce) base.remove(mesh)
    }
    box(g, 0xb1bcce, -27.5, 112.3, 0, 22.7, 7.8, 52.3)
    box(g, 0x5892ef, -17.2, 92.9, 0, 4.35, 31.9, 44)
    box(g, 0x385b96, 9.7, 14.4, 0, 55.8, 8, 47.8)
    const bend = (t, k, z) => vec(-16 + (53 + k) * Math.cos(PI * 0.5 * t), 18 + (59 + k) * Math.sin(PI * 0.5 * t), z)
    part(g, formed(ribbon(36, t => [bend(t, 0, 22), bend(t, 0, -22)])), 0x636d7c, 0, 0, 0)
    const cheek = new T.Shape()
    cheek.moveTo(-19.1, 17)
    for (let i = 0; i <= 36; i++) {
      const p = bend(i / 36, 0, 0)
      cheek.lineTo(p.x, p.y)
    }
    cheek.lineTo(-19.1, 77)
    cheek.closePath()
    const sidePlate = new T.ShapeGeometry(cheek)
    for (const s of sides) {
      part(g, sidePlate, 0x3c4f77, 0, 0, s * 21.6)
      box(g, 0xb1bcce, -17.8, 93.4, s * 23.4, 6.6, 32.5, 4.8)
      tube(g, 0x71706e, -12.1, 88.9, s * 16, 2.3, 24.5, 1, 16)
      for (const y of [81.2, 97.3]) tube(g, 0xb1bcce, -12.1, y, s * 16, 3.01, 2.9, 1, 16)
      box(g, 0x3c4f77, -14.5, 101, s * 16, 7.5, 6.6, 6.4)
      box(g, 0x3c4f77, 36.3, 15, s * 21.9, 6.1, 8.2, 5.9)
    }
    for (const [z, r] of [
      [-21.7, 2.61],
      [0, 1.31],
      [21.7, 2.61],
    ]) {
      const paint = z ? 0x5d84c8 : 0x71706e
      part(g, formed(ribbon(36, t => [bend(t, r, z + r), bend(t, r, z - r)])), paint, 0, 0, 0)
      for (const s of sides)
        part(g, formed(ribbon(36, t => [bend(t, r, z + s * r), bend(t, -2.5, z + s * r)])), 0x385b96, 0, 0, 0)
      box(g, paint, 36.4, 15.2, z, 5.9, 7.3, 2 * r)
    }
    g.traverse(m => {
      if (m.isMesh) m.userData.asset = name
    })
  }
  // The axial fan blades sit inside the casings below the rolled rims.
  {
    const name = '装配厂 · 通风塔'
    const g = mount(713, 601, 0, 1, 0.97, name)
    const inv = g.matrix.clone().invert()
    for (const old of base.children.filter(o => o.isGroup && o.position.distanceToSquared(g.position) < 0.001)) {
      for (const rim of [...old.children]) {
        if (rim.geometry?.type === 'TorusGeometry' && rim.position.x === -109) old.remove(rim)
        if (rim.isGroup && rim.position.x === -191) {
          rim.position.x = -189.6
          rim.position.z += 4.13
          rim.scale.x = 0.814
          g.add(rim)
        }
      }
    }
    for (const mesh of [...base.children]) {
      if (!mesh.isMesh || mesh.userData.asset !== name) continue
      const c = mesh.material.color.getHex()
      mesh.updateMatrix()
      const toLocal = inv.clone().multiply(mesh.matrix)
      if (c === 0x36393b) {
        base.remove(mesh)
        continue
      }
      if ([0xb1bcce, 0x71706e, 0x636d7c, 0xd4d7dc, 0x24272a].includes(c)) {
        omit(mesh, p => {
          p.applyMatrix4(toLocal)
          return p.x > -146 && p.z < 0 && p.y > 57 && p.y < 80
        })
      }
      const { position: pos, normal } = mesh.geometry.attributes,
        p = vec(),
        N = vec()
      for (let i = 0; i < pos.count; i++) {
        p.fromBufferAttribute(pos, i).applyMatrix4(toLocal)
        if (p.z > 0) continue
        pos.setX(i, pos.getX(i) + 1.85)
        if (p.x < -176 && p.y <= 94 && (c === 0x545455 || c === 0x24272a || c === 0x71706e)) {
          pos.setY(i, pos.getY(i) * 0.905)
          continue
        }
        const z = p.z < -80 ? -116 : -41
        if (Math.abs(p.z - z) > 27.6 || p.x > -133.8) continue
        const flap = (c === 0x5892ef || c === 0xb1bcce) && p.y >= 42 && p.y <= 82.2 && p.x > -175
        const width = z === -41 ? 0.805 : 0.832
        pos.setZ(i, pos.getZ(i) + 4.13 + (width - 1) * (p.z - z))
        N.fromBufferAttribute(normal, i)
        N.z /= width
        if (p.x <= -169.5 || flap) {
          const dx = Math.min(p.x, -172) + 181
          pos.setX(i, pos.getX(i) - 0.135 * dx - 0.495 * Math.max(0, p.x + 172))
          N.x /= p.x < -172 ? 0.865 : 0.505
          if (flap && p.y < 82) {
            pos.setY(i, pos.getY(i) + 0.394 * (82 - p.y) * 0.97)
            N.y /= 0.606
          }
        }
        N.normalize()
        normal.setXYZ(i, N.x, N.y, N.z)
      }
      mesh.geometry.computeBoundingSphere()
    }
    g.translateX(1.85)
    for (const z of [-41, -116]) {
      box(g, 0x697483, -156, 58.4, z + 4.13, 1.41, 1.1, 38.2).rotation.z = -0.49
      const fan = z === -41 ? local(g, -117.9, 4.72, -39.5) : local(g, -121.37, -1.62, -121.7)
      tube(fan, 0x383a40, 0, 24, 0, 36.8, 53, 1, 44)
      for (const y of [8, 17, 26, 35, 44, 49]) tube(fan, 0x535960, 0, y, 0, 37.55, 1.52, 1, 48)
      spun(fan, 0x6e635c, 0, 0, 0, [
        [36.8, 47],
        [37.9, 48],
        [38.1, 50],
        [37.8, 52],
        [36, 54],
      ])
      spun(fan, 0xc9d3e2, 0, 0, 0, [
        [37.4, 50],
        [37.8, 52],
        [37.8, 55],
        [37, 60.3],
        [35.8, 64.7],
        [33.5, 69.4],
        [32.5, 70.3],
        [28, 70.6],
      ])
      spun(fan, 0x697483, 0, 0, 0, [
        [33.1, 68],
        [33.6, 69.8],
        [33.1, 71.6],
        [32.6, 72.62],
        [30.8, 73.13],
        [29.16, 72.21],
        [28.7, 71.3],
      ])
      spun(fan, 0x53504c, 0, 0, 0, [
        [29.1, 72.4],
        [28.8, 71.2],
        [28, 50],
        [26, 48],
      ])
      tube(fan, 0x413b32, 0, 62, 0, 28, 2, 1, 40)
      for (let i = 0; i < 16; i++) {
        const a = (i * PI) / 8,
          c = Math.cos(a),
          s = Math.sin(a)
        beam(fan, 0x5e6771, vec(37.8 * c, 54, 37.8 * s), vec(33.9 * c, 69, 33.9 * s), 0.91, 0.92)
        tube(fan, iron, c * 31.7, 73.08, s * 31.7, 0.63, 0.57, 1, 6)
      }
      const rotor = cached('impeller', () =>
        formed(
          ribbon(14, t =>
            sides.map(s => {
              const r = 6.9 + 21.4 * t,
                a = 0.37 * t * t + s * (0.51 - 0.22 * t)
              return vec(r * Math.cos(a), s * (1 + 1.23 * t), r * Math.sin(a))
            }),
          ),
        ),
      )
      for (let i = 0; i < 5; i++) {
        const paint = z === -41 ? 0x53504c : 0x887968
        part(fan, rotor, paint, 0, 70.15, 0).rotation.y = i * PI * 0.4 + (z === -41 ? 0.75 : 0.11)
      }
      tube(fan, 0x53504c, 0, 60, 0, 7.2, 24, 0.85, 20)
      tube(fan, z === -41 ? 0x697483 : 0xc9d3e2, 0, 72, 0, 6.15, 2.05, 0.74, 20)
      tube(fan, 0x697483, 0, 73.18, 0, 3.8, 0.89, 0.86, 20)
      tube(fan, gasket, 0, 73.71, 0, 1.9, 1.1, 1, 8)
    }
    for (const z of [-84, -159]) {
      // Open returns between the upturned air scoops.
      spun(g, 0x687078, -186, 84.2, z, [
        [9.1, -3],
        [9.18, -0.34],
        [8.95, 0.58],
        [7.28, 0.82],
        [6.76, 0.31],
        [6.72, -1],
      ])
      tube(g, gasket, -186, 84.6, z, 6.8, 0.33, 1, 20)
      for (const y of [38, 67]) tube(g, 0x687078, -186, y, z, 8.29, 1.73, 1, 24)
    }
  }
  // A roller shutter is built from interlocking slats, with a folded
  // leading edge and the recessed face of the next leaf above the knuckle.
  {
    const g = mount(709.13, 598.47, -0.0046, 1.011, 1.006)
    const inv = g.matrix.clone().invert()
    for (const old of [...base.children]) {
      if (old.isGroup && old.position.distanceToSquared(g.position) < 0.001) {
        for (const obj of [...old.children]) {
          if (!obj.isMesh) continue
          const { x, y, z } = obj.position,
            paint = obj.material.color.getHex()
          if (paint === 0x73777e) old.remove(obj)
          if (x === 0 && y === 9 && z === 4) {
            obj.position.y = 7.6
            obj.scale.y = 2.4
          }
          if (Math.abs(x) > 64 && z < 0 && y <= 75) {
            if (y === 37 || [0x778698, 0x838991, 0x283b61].includes(paint)) old.remove(obj)
            else if (y === 24) obj.position.y += 6
          }
        }
      }
      if (!old.isMesh || old.userData.asset !== '装配厂') continue
      const c = old.material.color.getHex()
      // Some facets of the mirrored cast badge were exported with the
      // reverse winding. Orient only the open relief faces toward the yard.
      if ([0x3c4f77, 0xb1bcce, 0xd4d7dc, 0xffffff, 0xfdffff].includes(c)) {
        const { position: p, normal: n } = old.geometry.attributes
        const index = old.geometry.index.array,
          flipped = new Uint8Array(p.count),
          v = vec()
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(inv)
          if (Math.abs(v.x) >= 39 || v.y < 73 || v.y > 122 || v.z <= 4) continue
          const relief = Math.abs(v.x) < 25 && v.y > 88 && v.y < 117 && v.z > 6.8
          if ((relief || c === 0x3c4f77) && n.getZ(i) < -0.9) {
            flipped[i] = 1
            n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i))
          }
          v.x = 0.917 * v.x + 5.25
          v.y -= 1.75
          v.applyMatrix4(g.matrix)
          p.setXYZ(i, v.x, v.y, v.z)
        }
        for (let j = 0; j < index.length; j += 3)
          if (flipped[index[j]] && flipped[index[j + 1]] && flipped[index[j + 2]]) {
            const t = index[j]
            index[j] = index[j + 1]
            index[j + 1] = t
          }
        old.geometry.computeBoundingSphere()
      }
      if (c === 0xf0fbff) old.position.y += 6 * 1.006
      if (c === 0x71706e) {
        omit(old, p => {
          p.applyMatrix4(inv)
          return p.z > 2 && p.z < 4.2 && p.y > 73
        })
      }
      if (c === 0x636d7c) {
        // The structural liner must remain inside the standing-seam roof.
        // Recess both skins together, leaving clearance between the sheets
        // even where the stiffer supporting shell spans several bays.
        const positions = old.geometry.attributes.position,
          p = vec()
        for (let i = 0; i < positions.count; i++) {
          p.fromBufferAttribute(positions, i).applyMatrix4(inv)
          const r = Math.hypot(p.x, p.y - 75)
          if (p.y <= 75 || r < 64.8 || r > 68.76) continue
          const inset = 1.36 * Math.min(1, (p.y - 75) / 12)
          p.x *= 1 - inset / r
          p.y = 75 + (p.y - 75) * (1 - inset / r)
          p.applyMatrix4(g.matrix)
          positions.setXYZ(i, p.x, p.y, p.z)
        }
        old.geometry.computeBoundingBox()
        old.geometry.computeBoundingSphere()
        omit(old, p => {
          p.applyMatrix4(inv)
          const x = Math.abs(p.x)
          return (x > 71.8 && p.y < 34) || (p.y < 75.6 && x > 66 && p.z < -114 && p.z > -143)
        })
      }
      if (c === 0xb1bcce) {
        omit(old, p => {
          p.applyMatrix4(inv)
          return Math.abs(p.x) < 52 && p.y > 8.6 && p.y < 71.3 && p.z > 2 && p.z < 4
        })
      }
    }
    // The badge stands proud of its frame. Folded wings and a faceted
    // centre give the very thin relief an edge visible across the yard.
    const badge = local(g, 8.41, -0.11, 10.45)
    for (const s of sides) {
      for (let j = 0; j < 3; j++) {
        const a = vec(s * 3, 105 - j * 3.35, 0.61)
        const b = vec(s * (20 - 4 * j), 111.5 - 4 * j, 0)
        beam(badge, j === 1 ? 0x68717f : 0x9ca5b1, a, b, 1.95, 1.58)
      }
    }
    part(badge, ball, 0xafa18d, 0, 103.3, 1.55, 3.42, 12.33, 2.6)
    // Narrower ventilating leaves continue above the shutter lintel.
    for (let i = 0; i < 11; i++) {
      const h = 76.7 + i * 4.27,
        width = 2 * Math.sqrt(59 * 59 - (h - 73) * (h - 73))
      box(g, gasket, 0, h, 3.35, width, 3.58, 0.89)
      box(g, 0x74736d, 0, h + 1.48, 3.49, width, 0.79, 2.1).rotation.x = 0.26
    }
    function fold(color, y1, z1, y2, z2) {
      const h = Math.hypot(y2 - y1, z2 - z1)
      box(g, color, 0, (y1 + y2) / 2, (z1 + z2) / 2, 101.4, h, 0.37).rotation.x = Math.atan2(z2 - z1, y2 - y1)
    }
    for (let i = 0; i < 13; i++) {
      const h = 8.88 + i * 4.8
      fold(i > 10 ? satin : 0x9ca5b1, h + 0.14, 5.87, h + 0.86, 4.29)
      fold(gasket, h + 0.83, 4.29, h + 4.78, 5.87)
      fold(darkSteel, h - 0.13, 5.87, h + 0.14, 5.87)
    }
    box(g, iron, 0, 71.8, 5, 104, 1.6, 4)
    for (const s of sides) {
      box(g, darkSteel, s * 50.1, 40, 6.77, 1.8, 63, 1.2)
      for (let i = 0; i < 7; i++) tube(g, satin, s * 54, 14 + i * 9, 10.43, 1.05, 1, 1, 6).rotation.x = PI / 2
    }
    // Corrugated expansion collar. The rib ends line up with the vertical
    // corrugations already modelled on the two side piers.
    for (let i = 0; i < 48; i++) {
      const a = ((i + 0.5) * PI) / 48,
        x = Math.cos(a),
        y = Math.sin(a)
      const rib = local(g, 70.45 * x, 75 + 70.45 * y, -86)
      rib.rotation.z = a - PI / 2
      box(rib, i % 4 === 0 ? 0x343b44 : 0x5d5e60, 0, 0, 0, 3.8, 0.93, 13.7)
      box(rib, iron, 1.96, 0, 0, 0.62, 1.03, 13.9)
      if (i % 2 === 0) tube(rib, 0xc0c7ca, 0, 0.54, 0, 0.86, 0.63, 1, 6)
    }
    for (const s of sides)
      for (const [a, b, n] of [
        [3, 78, 3],
        [95, 161, 2],
      ]) {
        const z = -(a + b) / 2
        box(g, 0x5d5e60, s * 70.5, 45.2, z, 4.83, 3, b - a)
        box(g, darkSteel, s * 73, 10.5, z, 10.8, 10.2, b - a)
        box(g, satin, s * 78.5, 8, z, 1.24, 1.12, b - a)
        box(g, gasket, s * 78.5, 13.5, z, 1.3, 3.25, b - a)
        for (let j = 0; j < 12; j++) box(g, satin, s * 79, 13.56, -a - ((j + 0.5) * (b - a)) / 12, 1.3, 1.65, 2.9)
        for (let j = 0; j <= n; j++) box(g, iron, s * 70, 60.1, -a - (j * (b - a)) / n, 4.5, 29.4, 4.7)
        for (let j = 0; j < 3; j++) {
          const z = -a - ((j + 0.5) * (b - a)) / 3
          tube(g, iron, s * 75, 29, z, 1.25, 1.8, 1, 6).rotation.z = PI / 2
          box(g, darkSteel, s * 74.95, 29, z, 1.5, 1.4, 4.5)
        }
      }
    // Bank of angled blades beneath the hood on the outer roof.
    const vent = local(g, 57.6, 113.78, -130)
    vent.rotation.z = Math.atan2(38.78, 57.6) - PI / 2
    box(vent, gasket, 0, 0.12, 0, 21, 1.4, 14.4)
    for (let j = -2; j <= 2; j++) box(vent, satin, j * 3.93, 1.35, 0, 1.32, 1.83, 13.8).rotation.z = 0.51
    for (const s of sides) box(vent, iron, 0, 1, s * 7.2, 21.5, 1.86, 0.8)
  }
  // A flush carriage track with two boxed steel rails, recessed timber
  // sleepers and a double yellow stop line near the open end.
  {
    const name = '装配厂 · 地台'
    const g = mount(709.13, 598.47, -0.0046, 1.011, 1.006, name)
    const inv = g.matrix.clone().invert()
    function moveDrum(p) {
      const rear = p.z < -80
      p.x += rear ? 2.54 : 3.98
      p.z += rear ? 21.67 : 22.8
      p.y = 5.2 + 0.786 * (p.y - 5.2)
      return p
    }
    for (const old of [...base.children]) {
      if (!old.isMesh || old.userData.asset !== name) continue
      const c = old.material.color.getHex()
      if ([0x636d7c, 0x36393b, 0xd4d7dc, 0xbe8438, 0xd9a254].includes(c)) {
        omit(old, p => {
          p.applyMatrix4(inv)
          return Math.abs(p.x) < 55 && p.z >= -1 && p.z < 124
        })
      }
      if (![0x71706e, 0x636d7c, 0x36393b, 0x988c76, 0xcebca3].includes(c)) continue
      if (c === 0x988c76) old.material = mat(0x655f52)
      if (c === 0xcebca3) old.material = mat(0x84806c)
      const { position: pos, normal } = old.geometry.attributes,
        p = vec(),
        n = vec()
      for (let i = 0; i < pos.count; i++) {
        p.fromBufferAttribute(pos, i).applyMatrix4(inv)
        if (p.x < 64) continue
        // Move the stacked drums together with their hoops and the plugs.
        moveDrum(p).applyMatrix4(g.matrix)
        pos.setXYZ(i, p.x, p.y, p.z)
        n.fromBufferAttribute(normal, i)
        n.y /= 0.786
        n.normalize()
        normal.setXYZ(i, n.x, n.y, n.z)
      }
      old.geometry.computeBoundingSphere()
    }
    box(g, 0x9c9484, 92, 2.53, -49, 22, 5.06, 248)
    for (const [x, z] of [
      [87.8, -166.3],
      [87.9, -148.5],
      [88, -130.7],
      [88.1, -112.9],
      [87.6, 1.9],
      [88.7, 19.7],
      [88.8, 37.5],
      [72.9, 23.7],
    ]) {
      const lid = moveDrum(vec(x, 26.45, z))
      spun(g, 0x6a6b63, lid.x, lid.y, lid.z, [
        [7.61, -1],
        [7.63, 0.37],
        [7.1, 0.69],
        [6.68, 0.37],
        [6.64, -0.25],
      ])
      tube(g, 0x524b40, lid.x + 3.68, lid.y + 0.53, lid.z, 1.05, 0.86, 1, 8)
    }
    box(g, 0x9c9484, 12, 2.58, 125, 97, 5.16, 30)
    const rail = local(g, -1.62, 0.26, 0)
    box(rail, 0x74685b, 9.5, 5.83, 71, 77, 0.53, 132)
    for (let i = 0; i < 10; i++) {
      const z = 8 + i * 12
      box(rail, i > 4 ? 0x828281 : 0x535253, 9.5, 6.52, z, 51, 1.21, 10.64)
    }
    for (const x of [-17, 36]) {
      box(rail, 0x3e4148, x, 7.36, 69, 8, 2.67, 133)
      box(rail, 0x72829b, x, 8.52, 69, 4.44, 1.5, 133)
      box(rail, zinc, x, 9.28, 69, 2.7, 0.45, 133)
      for (let i = 0; i < 11; i++) {
        const z = 11 + 12 * i
        box(rail, 0x9aa3b0, x, 9.16, z, 5.22, 0.84, 1.9)
        for (const s of sides) tube(rail, zinc, x + s * 2.7, 9.5, z, 0.86, 0.75, 1, 6)
      }
    }
    for (const x of [-28, 51]) box(rail, 0xeeb15c, x, 6.13, 68, 3.54, 0.95, 137)
    for (const z of [53, 127.5, 134]) box(rail, 0xf9bd68, 9.5, 6.92, z, 46, 0.65, 2.4)
  }
  // Formed pipework. The outer elbows are swept in one continuous run,
  // with separate couplings where they pass through the stack skirt.
  {
    function elbow(g, paint, a, corner, d, bend, r) {
      const path = new T.CurvePath()
      const b = corner.clone().addScaledVector(a.clone().sub(corner).normalize(), bend)
      const c = corner.clone().addScaledVector(d.clone().sub(corner).normalize(), bend)
      path.add(new T.LineCurve3(a, b))
      path.add(new T.QuadraticBezierCurve3(b, corner, c))
      path.add(new T.LineCurve3(c, d))
      return part(g, new T.TubeGeometry(path, 34, r, 16, false), paint, 0, 0, 0)
    }
    const station = mount(570, 233, PI / 4, 1, 1, '精炼厂 · 排气塔')
    for (const [x, z, h, r] of [
      [-65.3, 9, 46.7, 2.45],
      [-68.1, 19.5, 45.4, 2.31],
      [-58.75, 23.4, 25.9, 2.19],
      [-50.8, 28.7, 26.8, 2.24],
    ]) {
      const corner = vec(x, h, z),
        depth = 0.73 * z
      const junction = vec(-Math.sqrt(43 * 43 - depth * depth), h, depth)
      const axis = junction.clone().sub(corner).normalize()
      elbow(station, 0xe6e5dc, vec(x, 4, z), corner, junction.clone().addScaledVector(axis, 4), 8.8, r)
      tube(station, satin, x, 3.98, z, r + 1.51, 8, 1, 16)
      tube(station, zinc, x, 9, z, r + 1.22, 2.4, 1, 16)
      for (const [color, offset, width, lip] of [
        [iron, -2, 4.5, 1.29],
        [zinc, -4, 1.3, 0.98],
      ]) {
        const p = junction.clone().addScaledVector(axis, offset)
        tube(station, color, p.x, p.y, p.z, r + lip, width, 1, 16).quaternion.setFromUnitVectors(up, axis)
      }
    }
    const g = mount(686, 252, PI / 2)
    for (const old of base.children.filter(o => o.isGroup && o.position.distanceToSquared(g.position) < 0.001)) {
      for (const obj of [...old.children]) {
        const { x, y, z } = obj.position
        if (obj.geometry?.type === 'BoxGeometry' && (y === 13.5 || y === 21.5) && x <= -67 && z >= -29 && z <= 25)
          old.remove(obj)
        if (obj.geometry?.type !== 'CylinderGeometry') continue
        if ((z === -129 && x < -75) || ([-1, 11, 30].includes(x) && y > 31 && z > 0)) old.remove(obj)
      }
    }
    // Spare filter cases have overhanging lids and recessed pulls.
    // A low extension of the service slab carries the outer stack.
    box(g, 0x57534c, -109, 2.4, -12, 24.5, 4.9, 92)
    for (const z of [-35, 11]) box(g, 0x686459, -109.4, 5, z, 23.1, 1, 45.3)
    for (const [x, z, y] of [
      [-106, -13, 5.5],
      [-112.6, 5.8, 5.5],
      [-112.6, 22.3, 5.5],
      [-96.1, 22.3, 5.5],
      [-96.1, 5.8, 5.5],
      [-104, 13.4, 22],
    ]) {
      const bin = local(g, x, y, z)
      box(bin, 0x313640, 0, 7.8, 0, 15.7, 15.6, 15.7)
      for (const s of sides) {
        box(bin, 0x6a7280, 7.9 * s, 7.5, 0, 0.52, 11.9, 12.1)
        box(bin, 0x6a7280, 0, 7.5, 7.9 * s, 12.1, 11.9, 0.52)
      }
      box(bin, iron, 0, 15.48, 0, 16.3, 1.56, 16.3)
      box(bin, y > 6 ? 0xbcc6ce : 0x93989b, 0, 16.13, 0, 12.7, 0.81, 12.7)
      box(bin, 0x6a7280, 0, 16.57, -1, 4.8, 0.5, 2.7)
      box(bin, iron, 0, 16.86, -1, 3.7, 0.28, 1.03)
    }
    box(g, 0x364664, 0, 64, 7.3, 28, 37, 4.2)
    box(g, 0x845d41, 0, 37, 8.4, 30, 22, 4)
    for (const x of [-14, 0, 14]) box(g, iron, x, 37, 10.5, 1.55, 22, 1.77)
    for (const [x, y, z] of [
      [-3.4, 87.6, 35.6],
      [9.1, 86.6, 35.1],
    ]) {
      elbow(g, 0x899199, vec(x, y, 0), vec(x, y, z), vec(x, 36, z), 15, 3.44)
      for (const depth of [6.8, 16]) {
        tube(g, iron, x, y, depth, 5.25, 4, 1, 16).rotation.x = PI / 2
        tube(g, 0xe6e5dc, x, y, depth + 1.7, 5.3, 1.91, 1, 16).rotation.x = PI / 2
      }
      tube(g, iron, x, 58.4, z, 3.57, 22.4, 1, 16)
      for (const h of [46.9, 69.9]) {
        tube(g, iron, x, h, z, 4.8, 3.75, 1, 16)
        tube(g, 0xe6e5dc, x, h + 0.68, z, 5.23, 1.94, 1, 16)
        for (const s of sides) tube(g, satin, x + s * 4.5, h + 0.7, z, 0.98, 2.42, 1, 6)
      }
    }
    for (const x of [-70, 60]) {
      for (const dx of [-15, 15]) {
        for (let i = 0; i < 13; i++) {
          const a0 = (i * PI) / 26,
            a1 = a0 + PI / 26
          const edge = a => vec(x + dx, 10 + 28.6 * Math.sin(a), 39 + 30.7 * Math.cos(a))
          beam(g, satin, edge(a0), edge(a1), 0.93, 1.23)
        }
      }
      for (let i = 0; i < 4; i++) {
        const a = 0.43 + i * 0.084
        box(g, iron, x + 7.5, 10 + 28.41 * Math.sin(a), 39 + 30.44 * Math.cos(a), 8.35, 1.3, 1.43).rotation.x = 0.12 - a
      }
    }
    for (const [x, z, h] of [
      [-58, 16, 66],
      [56, 13, 59],
    ]) {
      tube(g, 0x373a40, x, (h + 37) / 2, z, 4.52, h - 37, 1, 20)
      for (const y of [42, h - 11, h - 1]) tube(g, iron, x, y, z, 5.1, 2.55, 1, 16)
      spun(g, satin, x, h, z, [
        [4.8, -1],
        [5.3, -0.56],
        [5.14, 1.31],
        [3.77, 1.58],
        [3.07, 0.83],
        [3.12, -0.38],
      ])
      tube(g, gasket, x, h + 0.17, z, 3.55, 0.35, 1, 16)
      for (let j = 0; j < 4; j++)
        box(g, satin, Math.sign(x) * 39, 43 + 3.45 * j, 10.3, 22, 1.05, 1.56).rotation.x = 0.37
    }
  }
  // Tipping apron. The conveyor bed sits between two banks of individual
  // inclined steel treads. A deeper side web carries the load to the slab.
  {
    const name = '精炼厂 · 装卸台',
      g = mount(717, 273, PI / 2)
    const inv = g.matrix.clone().invert()
    const high = new Map()
    for (const old of [...base.children]) {
      if (old.isGroup && old.position.distanceToSquared(g.position) < 0.001) {
        for (const obj of [...old.children]) {
          if (!obj.isMesh) continue
          const c = obj.material.color.getHex()
          if ([0x887d72, 0xdbcdb7, 0x998473, 0x4e4038].includes(c)) old.remove(obj)
        }
      }
      if (!old.isMesh || old.userData.asset !== name) continue
      const c = old.material.color.getHex()
      if ([0xb8b4ad, 0xb59076, 0xd4d7dc].includes(c)) base.remove(old)
      if (c === 0xb1bcce)
        omit(old, p => {
          p.applyMatrix4(inv)
          return Math.abs(p.x) < 47.6 && (p.z < 9 || p.z > 49)
        })
      if ([0xf77e32, 0xaf5523, 0xf9ae58, 0xfc9532].includes(c)) {
        const pos = old.geometry.attributes.position,
          p = vec()
        for (let i = 0; i < pos.count; i++) {
          p.fromBufferAttribute(pos, i).applyMatrix4(inv)
          if (p.y < 33 || p.z > 6 || Math.abs(p.x) > 44) continue
          const k = Math.floor(p.x / 5) + 100 * Math.floor(p.z / 5)
          if ((high.get(k)?.y || 0) < p.y) high.set(k, p.clone())
        }
      }
    }
    // Fragment sizes and directions are local to the fill. The highest
    // points of the mesh anchor individual exposed facets.
    let n = 491
    const rng = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
    const ore = [0xea8a3c, 0xcc6c34, 0x843d21, 0xf6b464, 0x623622]
    const chunk = new T.IcosahedronGeometry(1, 0)
    for (const p of high.values()) {
      const size = 1.36 + rng() * 1.28
      const stone = part(
        g,
        chunk,
        ore[Math.floor(rng() * ore.length)],
        p.x,
        p.y - 0.55,
        p.z,
        size * 1.14,
        size * 0.76,
        size * 0.91,
      )
      stone.rotation.set(rng() * PI, rng() * PI, rng() * PI)
    }
    box(g, 0xbd9668, 0, 34, 8.52, 94, 1.35, 2.1)
    box(g, darkSteel, 0, 31.72, 10, 94, 1.7, 1.32)
    for (let i = -4; i <= 4; i++) tube(g, satin, 10 * i, 32.2, 11.31, 1, 0.95, 1, 6).rotation.x = PI / 2
    const slope = 0.354,
      angle = Math.atan(slope),
      deck = z => 26.8 - slope * z
    function skid(color, x, y, z, w, h, d) {
      return box(g, color, x, deck(z) + y, z, w, h, d).rotateX(angle)
    }
    skid(0x806253, 5.1, -3.3, 36.3, 80, 5.2, 65.8)
    skid(0x806253, 4.8, -1.7, 36.8, 79.8, 2.4, 64.9)
    skid(0x956745, 4.6, -0.33, 37, 35.6, 1.6, 64.6)
    skid(0xf7decd, 3.8, 0.24, 39, 29.3, 0.99, 58.4)
    skid(0xb59076, 2.3, 0.59, 45, 22.5, 0.51, 45).userData.asset = name
    for (const x of [-14.5, 23.2]) {
      skid(0x734e40, x, 0.9, 37, 3.3, 3.34, 65.3)
      skid(0xdebfa9, x, 2.68, 37, 2, 0.75, 65.7)
      for (let j = 0; j < 7; j++) {
        const z = 13 + 8.22 * j
        tube(g, iron, x, deck(z) + 3, z, 0.72, 0.72, 1, 6).rotation.x = angle
      }
    }
    for (const s of sides) {
      const x = s > 0 ? 34.4 : -23.6
      skid(0x725952, x, -0.62, 36.7, 17.41, 1.14, 64.7)
      skid(0xd5beb3, x + 9 * s, -1.42, 36.9, 3.2, 5.4, 66)
      skid(s > 0 ? 0x877676 : 0xd4d7dc, x + 9.3 * s, 1.19, 36.9, 2.42, 1.53, 66.1).userData.asset = name
      for (let j = 0; j < 11; j++) {
        const z = 10.88 + j * 4.99
        box(g, 0x725952, x, deck(z) - 0.62, z, 15.9, 1.04, 3.42)
        const tread = local(g, x, deck(z) + 0.52, z)
        tread.rotation.x = 0.07
        for (const k of sides) {
          const face = box(tread, 0xd4d7dc, k * 3.94, 0, 0, 7.99, 0.9, 3.41)
          face.rotation.z = -k * 0.085
          face.userData.asset = name
        }
      }
    }
  }
}
