// Formed ridge caps and enamel channels. Dimensions are local to the
// assembly building, before the final anchor and yaw correction.
import * as T from 'three'
import { PI, base, box, group, part, tube } from '../../engine/kit.js'
{
  for (const mesh of [...base.children]) {
    if (mesh.userData.asset !== '装配厂') continue
    const p = mesh.geometry.attributes.position
    // Only the two isolated white ridge covers lie entirely above the arch.
    mesh.geometry.computeBoundingBox()
    if (mesh.geometry.boundingBox.min.y > 148 && mesh.material.color.getHex() === 0xffffff) base.remove(mesh)
  }
  const hall = group(709.13, 598.47, -0.0046)
  hall.scale.set(1.011, 1.006, 1.011)
  for (const [a, b] of [
    [3, 78],
    [95, 161],
  ]) {
    const length = b - a,
      mid = -(a + b) / 2
    // A continuous rolled section with return flanges at both lower edges.
    const shape = new T.Shape()
    shape.moveTo(-14.6, 148)
    shape.lineTo(-14.6, 150.4)
    shape.quadraticCurveTo(-14.4, 153.6, -7.2, 153.8)
    shape.quadraticCurveTo(0, 154.6, 7.2, 153.8)
    shape.quadraticCurveTo(14.4, 153.6, 14.6, 150.4)
    shape.lineTo(14.6, 148)
    shape.closePath()
    const cap = new T.ExtrudeGeometry(shape, {
      depth: length - 1.6,
      bevelSize: 0.6,
      bevelThickness: 0.75,
      bevelSegments: 3,
      curveSegments: 8,
    })
    part(hall, cap, 0xe3e1dc, 0, 0, -b + 0.8)
    box(hall, 0x263346, 0, 148.4, mid, 34, 2.1, length)
    for (const s of [-1, 1]) {
      const tilt = -s * 0.32
      for (let j = 0; j < 3; j++) {
        const z = -a - ((j + 0.5) * length) / 3
        box(hall, 0x31538a, 19 * s, 145.8, z, 11, 1.3, length / 3 - 0.8).rotation.z = tilt
        box(hall, 0x659cd7, 21.5 * s, 145.68, z, 6.6, 0.59, length / 3 - 2).rotation.z = tilt
        box(hall, 0xbecfde, 24.5 * s, 144.76, z, 2.3, 0.81, length / 3 - 2).rotation.z = tilt
        box(hall, 0x29354a, 20 * s, 146.8, z + length / 6, 11.8, 1.2, 1.1).rotation.z = tilt
      }
      box(hall, 0xd1d7de, 28.2 * s, 142.3, mid, 8.5, 2.5, length - 0.7).rotation.z = -s * 0.48
    }
  }
  const crane = group(579.11, 597.99, PI / 4 - 0.629)
  crane.scale.set(0.976, 1.035, 0.976)
  for (const side of [-1, 1]) {
    box(crane, 0xffdb99, 51, 104.1, 7.4 * side, 62, 1.25, 3.8)
    box(crane, 0x693619, 51, 101.2, 9 * side, 58, 1.9, 0.85)
    for (const x of [22, 79]) {
      const groove = new T.TorusGeometry(4.5, 1.04, 8, 24)
      part(crane, groove, 0x532c17, x, 94, 13 * side)
      tube(crane, 0xb88f56, x, 94, 14 * side, 2.2, 1.86, 0.8, 6).rotation.x = PI / 2
    }
  }
}
