import * as T from 'three'
import { PI, part, tube } from '../../engine/kit.js'
import { drum, radial } from '../buildings/machinery.js'
import { elbow as conduit } from './energy/shared.js'
const gold = 0xefaf32
export function cupola(g) {
  const profile = [
    [12, 88],
    [16, 91],
    [18.6, 96],
    [19, 101],
    [17, 106],
    [13.2, 111],
    [8, 116],
    [4.4, 123],
    [3.3, 131],
  ]
  const arc = new T.SplineCurve(profile.map(p => new T.Vector2(...p))).getPoints(48)
  const points = [],
    indices = [],
    n = 160
  for (const { x: r, y } of arc) {
    const start = points.length / 3
    for (let j = 0; j < n; j++) {
      const a = (2 * PI * j) / n
      const radius = r * (0.953 - 0.047 * Math.cos(10 * a))
      points.push(radius * Math.sin(a), y, radius * Math.cos(a))
      if (start) {
        const p = start + j,
          q = start + ((j + 1) % n)
        indices.push(p - n, q - n, p, q - n, q, p)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  part(g, geo, gold, 0, 0, 0)
  radial(g, 10, 0, p =>
    conduit(
      p,
      arc.map(({ x: r, y }) => [0, y, r * 0.921]),
      0.76,
      gold,
    ),
  )
  drum(g, gold, 3.9, 130, 133)
  drum(g, gold, 2.3, 133, 140)
  const bead = new T.SphereGeometry(1, 32, 20)
  part(g, bead, gold, 0, 132, 0, 4, 3.8, 4)
  part(g, bead, gold, 0, 140, 0, 3.9, 3.9, 3.9)
  tube(g, gold, 0, 155, 0, 2, 26, 0.54, 24)
  part(g, bead, gold, 0, 168, 0, 2.3, 2.3, 2.3)
}
