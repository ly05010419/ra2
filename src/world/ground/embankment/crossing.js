// The raised service crossing, its approach ramps, the road coats and the painted markings.
import * as T from 'three'
// The inset service crossing stands slightly proud of the tar. Leave
// the paving joints open and stop both sets of lines at the step.
import { R, base, box, cube, mat, part, tube } from '../../../engine/kit.js'
import { road } from '../../layout.js'
import { jitter, sample, shoulder, site, stream } from './shared.js'
const crossing = base.children.find(
  g => g.isGroup && g.children.length === 9 && g.position.distanceTo(site(738.5, 56.5, 0)) < 0.01,
)
if (crossing) {
  crossing.scale.z = 0.95
  crossing.position.z -= 2 / R
  crossing.position.y += 0.36
  for (const slab of crossing.children) {
    if (slab.position.y < 0) continue
    slab.material = mat(slab.position.x < 0 ? 0xc1b9ad : 0xc9beaf)
  }
  // Two shallow approach ramps and steel expansion joints are let into
  // the asphalt on either side of the raised pedestrian crossing.
  for (const side of [-1, 1]) {
    const rim = side > 0 ? 83.475 : 25.525
    for (let j = 0; j < 8; j++) {
      const u = 663 + ((j + 0.5) * 151) / 8
      const foot = site(u, rim + side * 2.08, 0.4)
      const bevel = box(base, 0xa5947c, foot.x, foot.y, foot.z, 18.86 / R, 0.57, 4.52 / R)
      bevel.rotation.x = 0.064 * side
      bevel.userData.pose = 94
      const edge = site(u, rim + 0.18 * side, 0.755)
      const strip = box(base, 0x867a6b, edge.x, edge.y, edge.z, 18.61 / R, 0.27, 1.15 / R)
      strip.userData.pose = 95
      for (const k of [-1, 1]) {
        const bolt = site(u + k * 7.62, rim + 0.22 * side, 0.92)
        tube(base, 0x63594b, bolt.x, bolt.y, bolt.z, 0.62, 0.21, 1, 6).userData.pose = 95
      }
    }
  }
}
const coat = new Set([0xc1aa79, 0xd3b87c, 0xc5b49a])
for (const mesh of [...road.children]) {
  const paint = mesh.material.color.getHex()
  if (mesh.geometry === cube && coat.has(paint)) {
    road.remove(mesh)
    continue
  }
  if (paint !== 0xa5947c && paint !== 0x5d5344) continue
  const p = mesh.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(p.getZ(i) * R + 69 - 598) < 0.01) p.setZ(i, (shoulder - 69) / R)
  }
  p.needsUpdate = true
  mesh.geometry.computeVertexNormals()
}

// Thin, chipped ribbons of road paint laid in the same axes as the deck.
stream.seed(25018)
function markings(white) {
  const vertices = [],
    indices = []
  function quad(a, b, c, d) {
    indices.push(a, b, c, a, c, d)
  }
  function line(u, start, end, width) {
    const count = Math.ceil((end - start) / 3.35)
    let prev
    for (let j = 0; j <= count; j++) {
      const v = start + ((end - start) * j) / count
      const base = vertices.length / 3
      const center = u + jitter() * 0.18
      const l = center - width * (0.96 + 0.18 * jitter() - 0.35 * sample() ** 6)
      const r = center + width * (0.96 + 0.2 * jitter() - 0.38 * sample() ** 6)
      for (const x of [l, r]) {
        const z = (v + 0.43 * jitter() - 69) / R
        vertices.push((x - 738.5) / R, 0.618 + 0.03 * jitter(), z, (x - 738.5) / R, 0.47, z)
      }
      if (!j) quad(base, base + 2, base + 3, base + 1)
      else {
        quad(prev, base, base + 2, prev + 2)
        quad(prev + 1, prev + 3, base + 3, base + 1)
        quad(prev + 1, base + 1, base, prev)
        quad(prev + 2, base + 2, base + 3, prev + 3)
      }
      if (j === count) quad(base, base + 1, base + 3, base + 2)
      prev = base
    }
  }
  for (const dir of [-1, 1]) {
    const u = 740.925 + dir * (white ? 43.55 : 1.955)
    if (white) {
      for (let i = -15; i <= 21; i++) {
        if (i === 1 || i === 2) continue
        const v = 16.48 + i * 28.86
        line(u, v - 8.6 + jitter(), v + 8.6 + jitter(), 0.75)
      }
    } else {
      line(u, -414, 25.3, 0.8)
      line(u, 83.8, shoulder - 0.7, 0.8)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  part(road, geo, white ? 0xbfb8ab : 0xc1ab8b, 0, 0, 0).userData.pose = 94
}
markings(true)
markings(false)
