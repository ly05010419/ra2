import * as T from 'three'
import { beam, part, vec } from '../../engine/kit.js'
import { local } from '../buildings/utilities/shared.js'
import { brass } from './parts.js'

const arc = new T.Shape()
arc.moveTo(-0.6, -0.16)
arc.bezierCurveTo(0.12, -0.98, 1.25, -0.06, 0.12, 1)
arc.bezierCurveTo(1.51, 0.39, 0.91, -1.62, -0.52, -0.58)
arc.lineTo(-0.84, -0.93)
arc.lineTo(-0.99, -0.75)
arc.lineTo(-0.63, -0.39)
arc.closePath()
const sickle = new T.ExtrudeGeometry(arc, { depth: 0.07, bevelSegments: 2, bevelSize: 0.02, bevelThickness: 0.02 })
export function hammerAndSickle(parent, x, y, z, size, color = brass, depth = size) {
  const g = local(parent, x, y, z)
  g.scale.set(size, size, depth)
  part(g, sickle, color, 0, 0, 0)
  beam(g, color, vec(-0.5, 0.51, 0.05), vec(0.78, -0.84, 0.05), 0.19, 0.13)
  beam(g, color, vec(-0.9, 0.12, 0.07), vec(-0.19, 0.82, 0.07), 0.36, 0.16)
  return g
}
