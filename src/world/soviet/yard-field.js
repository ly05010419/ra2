import * as T from 'three'
import { vec } from '../../engine/kit.js'

// A small, static occupancy volume keeps the shadowing between the fingers,
// pipes and bricks independent of the viewing direction. One cell spans two
// model units. Mip levels describe increasingly large neighbourhoods.
export function yardField(yard) {
  const size = vec(192, 128, 176)
  const data = new Uint8Array(size.x * size.y * size.z)
  const toCell = new T.Matrix4().makeScale(0.5, 0.5, 0.5).setPosition(96, 6, 88)
  yard.updateWorldMatrix(true, true)
  const frame = yard.matrixWorld.clone().invert()
  const transform = new T.Matrix4()
  const a = vec(),
    b = vec(),
    c = vec(),
    p = vec(),
    step = vec()
  // Scan a triangle with parallel rows. Sampling along the longest side
  // avoids a square grid of samples on long, thin plates.
  function face(start, end, apex) {
    step.subVectors(end, start)
    const span = step.length()
    if (span < 0.001) return
    const height = p.subVectors(apex, start).cross(step).length() / span
    const rows = Math.max(1, Math.ceil(height * 1.4))
    const columns = Math.max(1, Math.ceil(span * 1.4))
    step.divideScalar(columns)
    for (let j = 0; j <= rows; j++) {
      const t = j / rows
      p.copy(start).lerp(apex, t)
      const n = Math.round(columns * (1 - t))
      for (let i = 0; i <= n; i++) {
        const x = Math.floor(p.x),
          y = Math.floor(p.y),
          z = Math.floor(p.z)
        if (x >= 0 && x < size.x && y >= 0 && y < size.y && z >= 0 && z < size.z)
          data[x + size.x * (y + size.y * z)] = 255
        p.add(step)
      }
    }
  }
  yard.traverse(mesh => {
    if (!mesh.isMesh) return
    transform.multiplyMatrices(toCell, frame).multiply(mesh.matrixWorld)
    const { index, attributes } = mesh.geometry
    const pos = attributes.position
    const vertex = (v, i) => v.fromBufferAttribute(pos, index ? index.getX(i) : i).applyMatrix4(transform)
    for (let i = 0; i < (index || pos).count; i += 3) {
      vertex(a, i)
      vertex(b, i + 1)
      vertex(c, i + 2)
      const ab = a.distanceToSquared(b),
        ac = a.distanceToSquared(c),
        bc = b.distanceToSquared(c)
      if (ab >= ac && ab >= bc) face(a, b, c)
      else if (ac >= bc) face(a, c, b)
      else face(b, c, a)
    }
  })
  const volume = new T.Data3DTexture(data, size.x, size.y, size.z)
  volume.format = T.RedFormat
  volume.generateMipmaps = true
  volume.minFilter = T.LinearMipmapLinearFilter
  volume.magFilter = T.LinearFilter
  volume.needsUpdate = true
  return { yardVolume: { value: volume }, yardFrame: { value: frame } }
}
