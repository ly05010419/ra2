import * as T from 'three'
import { ball, createRandom, mat, part, vec } from '../../engine/kit.js'

// Retain the planting radius and branch transforms while the woodland and
// nursery passes shape each stand. The proxy never enters the render batch.
const crowns = []
export function crown(parent, color, ...dimensions) {
  const mesh = part(parent, ball, color, ...dimensions)
  crowns.push(mesh)
  return mesh
}

// A branch tip carries overlapping sprays, each with a woody midrib and
// alternating pairs of folded leaves. The contours are open from every angle.
function sprays(random, count) {
  const layers = [[], [], []]
  const live = [[], [], []]
  const triangle = (layer, a, b, c) => layers[layer].push(...a.toArray(), ...b.toArray(), ...c.toArray())
  const up = vec(0, 1, 0)
  for (let i = 0; i < count; i++) {
    const yaw = i * 2.399963 + random() * 0.48
    const rise = (1.91 * (i + random())) / count - 0.92
    const radius = Math.sqrt(1 - rise * rise)
    const axis = vec(Math.cos(yaw) * radius, rise, Math.sin(yaw) * radius)
    const side = vec(-Math.sin(yaw), 0, Math.cos(yaw)).applyAxisAngle(axis, random() * 2.2 - 1.1)
    const normal = vec().crossVectors(side, axis)
    const tip = axis
      .clone()
      .multiplyScalar(0.69 + 0.32 * random())
      .addScaledVector(up, 0.08)
    const base = tip.clone().multiplyScalar(0.19)
    const bend = tip
      .clone()
      .multiplyScalar(0.61)
      .addScaledVector(side, (random() - 0.5) * 0.24)
    triangle(0, base, tip, bend.clone().addScaledVector(side, 0.038))
    const exposure = rise * 0.35 + random() * 0.42
    for (let j = 0; j < 7; j++) {
      const sign = j % 2 ? -1 : 1
      const t = 0.16 + j * 0.12
      const root = base
        .clone()
        .lerp(tip, t)
        .addScaledVector(side, 0.05 * sign)
      const reach = (0.41 + 0.22 * random()) * (1 - 0.5 * t)
      const end = root
        .clone()
        .addScaledVector(axis, reach * 0.71)
        .addScaledVector(side, reach * sign * (j === 6 ? 0.19 : 0.8))
        .addScaledVector(normal, (random() - 0.5) * reach)
        .addScaledVector(up, -0.065)
      const ridge = root.clone().lerp(end, 0.46)
      const edge = vec()
        .crossVectors(end.clone().sub(root), normal)
        .normalize()
        .multiplyScalar(reach * (0.25 + 0.17 * random()))
      const angle = (random() - 0.5) * 1.3
      edge.applyAxisAngle(end.clone().sub(root).normalize(), angle)
      const light = exposure + t * 0.63 + random() * 0.23
      const layer = light > 0.92 ? 2 : light > 0.46 ? 1 : 0
      const index = layers[layer].length / 3
      if (root.lengthSq() >= 0.22 || random() >= 0.39)
        live[layer].push(index, index + 1, index + 2, index + 3, index + 4, index + 5)
      triangle(layer, root, ridge.clone().add(edge), end)
      triangle(layer, root, end, ridge.clone().sub(edge).addScaledVector(normal, 0.063))
    }
  }
  return layers.map((points, i) => {
    const mesh = new T.BufferGeometry()
    mesh.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    mesh.computeVertexNormals()
    // Keep both halves of each leaf when thinning shaded interior foliage.
    mesh.userData.liveIndices = live[i]
    return mesh
  })
}

export function growCanopies() {
  const random = createRandom(281172)
  const forms = [sprays(random, 32), sprays(random, 36), sprays(random, 39), sprays(random, 44)]
  for (const core of crowns) {
    if (!core.parent) continue
    const form = forms[Math.floor(random() * forms.length)]
    const paint = core.material.color.clone().convertLinearToSRGB()
    core.rotation.y += random() * Math.PI * 2
    for (const [i, geometry] of form.entries()) {
      const mesh = i === 0 ? core : core.clone()
      mesh.geometry = geometry
      const color = paint.clone().lerp(new T.Color(0.26, 0.35, 0.13), 0.32)
      color.multiplyScalar([0.68, 1.14, 1.61][i])
      mesh.material = mat(color.convertSRGBToLinear().getHex())
      if (i) core.parent.add(mesh)
    }
  }
  crowns.length = 0
}
