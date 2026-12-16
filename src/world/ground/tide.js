// The ground plane is tessellated most densely at the waterline and
// becomes coarser outside the main island. Vertex displacement is shared
// by the camera, sunlight and overhead elevation passes.
import * as T from 'three'
import { terrain } from '../layout.js'
{
  const cols = 376,
    rows = 394
  const coastline = new T.PlaneGeometry(2, 2, cols, rows)
  const a = coastline.attributes.position
  const offshore = (x, extent) => {
    const distance = Math.abs(x)
    // Extend only the last strip for shallow orbits, preserving coastline detail.
    if (distance === 1) return x * 26000
    const far = Math.max(0, (distance - 0.875) / 0.125)
    return x * extent + Math.sign(x) * far * far * (5100 - extent)
  }
  for (let i = 0; i < a.count; i++) {
    const east = a.getX(i),
      south = a.getY(i)
    a.setX(i, offshore(east, 1560))
    a.setY(i, offshore(south, 1590))
  }
  const reduced = []
  for (let y = 0; y < rows; y += 3) {
    for (let x = 0; x < cols; x += 3) {
      const nextX = Math.min(cols, x + 3),
        nextY = Math.min(rows, y + 3)
      const top = y * (cols + 1),
        bottom = nextY * (cols + 1)
      reduced.push(top + x, bottom + x, top + nextX, bottom + x, bottom + nextX, top + nextX)
    }
  }
  coastline.userData.liveIndices = reduced
  coastline.userData.coastline = true
  const floor = terrain.children[0]
  floor.geometry = coastline
  floor.userData.pose = 97
}
