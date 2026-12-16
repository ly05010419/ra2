import * as T from 'three'
import { PI, part, sides, vec } from '../../../engine/kit.js'
import { plate, drum } from '../../buildings/machinery.js'
import { local, shared } from '../../buildings/utilities/shared.js'
import { steel, silver, iron, stud, fasteners } from '../castings.js'
export { plate, drum, radial } from '../../buildings/machinery.js'
export { local, lathe } from '../../buildings/utilities/shared.js'
export { steel, silver, iron, shadow, red, stud, fasteners, rod } from '../castings.js'
export { ring } from '../../buildings/architecture/shared.js'
export const gun = 0x50505b,
  brass = 0xb78340,
  chrome = 0xc5c3c4,
  black = 0x222029,
  scarlet = 0xfc1b17
export function elbow(g, points, r, c = gun) {
  const geo = shared(
    'plant elbow/' + [r, ...points].join('/'),
    () => new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => vec(...p))), 40, r, 24),
  )
  return part(g, geo, c, 0, 0, 0)
}
export function flange(g, x, y, z, r, axis = [0, 1, 0], c = steel) {
  const lug = local(g, x, y, z)
  lug.quaternion.setFromUnitVectors(vec(0, 1, 0), vec(...axis).normalize())
  drum(lug, iron, r, -9, 4)
  drum(lug, c, r, 4, 10)
  drum(lug, gun, r * 0.66, 10, 16)
  fasteners(lug, 10, r * 0.82, 8, r * 0.077)
}
export function panel(g, c, x, y, z, w, h, d, r = 4) {
  plate(g, c, x, y, z, w, h, d)
  for (const s of sides) for (const t of sides) stud(g, x + s * (w / 2 - r * 2), y + t * (h / 2 - r * 2), z + d / 2, r)
}
// Perforations follow the inclined plane of the panel all the way through.
export function vents(g, c, w, h, d, cols, rows, rx, ry) {
  const geom = shared('plant slots/' + [w, h, d, cols, rows, rx, ry].join('/'), () => {
    const shape = new T.Shape()
    shape.moveTo(-w / 2, -h / 2)
    shape.lineTo(w / 2, -h / 2)
    shape.lineTo(w / 2, h / 2)
    shape.lineTo(-w / 2, h / 2)
    shape.closePath()
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const x = w * 0.84 * ((i + 0.5) / cols - 0.5),
          y = h * 0.8 * ((j + 0.5) / rows - 0.5)
        const hole = new T.Path()
        hole.absarc(x, y + ry - rx, rx, PI, 0, true)
        hole.absarc(x, y - ry + rx, rx, 0, -PI, true)
        hole.closePath()
        shape.holes.push(hole)
      }
    return new T.ExtrudeGeometry(shape, {
      depth: d,
      bevelSegments: 1,
      bevelThickness: 1.6,
      bevelSize: 1.6,
      curveSegments: 8,
    })
  })
  part(g, geom, c, 0, 0, -d)
  for (const s of sides) for (const t of sides) stud(g, s * (w / 2 - 9), t * (h / 2 - 8), 2, 3.8, silver)
}
