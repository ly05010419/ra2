// The crane: spindle bearing cap, cross-braced boom, rams, hoist line and grab.
import * as T from 'three'

// A low spun dome covers the upper end of the crane spindle.
import { PI, base, beam, box, part, sides, tube, vec } from '../../../engine/kit.js'
import { assembly, iron, lathe, local, metal, polishedSteel, shared } from './shared.js'
function bearing(g) {
  lathe(g, 0xa3acb8, [
    [10.43, 131.73],
    [10.82, 132.54],
    [10.14, 133.12],
    [8.65, 133.79],
    [6.68, 134.24],
    [4.12, 134.58],
    [1.27, 134.75],
  ])
  tube(g, polishedSteel, 0, 134.52, 0, 1.56, 0.54, 1, 16)
  lathe(g, 0xb88f56, [
    [21.64, 106.13],
    [22.08, 106.82],
    [22.46, 107.88],
    [22.29, 108.31],
  ])
  lathe(g, polishedSteel, [
    [18.84, 44.31],
    [20.33, 44.74],
    [20.39, 45.43],
    [18.91, 46.18],
  ])
  const panel = shared('cheek', () => new T.CylinderGeometry(21.79, 21.79, 24.02, 12, 1, true, -0.48, 0.96))
  for (const s of sides) {
    const angle = s < 0 ? 0.21 : PI + 0.21
    const cowl = local(g, 0, 94.6, 0)
    cowl.rotation.y = angle
    part(cowl, panel, 0xd5973f, 0, 0, 0)
    for (const side of sides) {
      box(cowl, 0x694925, 10.19 * side, 0, 19.5, 1.52, 24.83, 1.32).rotation.y = 0.49 * side
      for (const y of [-8, 8]) tube(cowl, 0x78512e, 9.52 * side, y, 20.36, 1.14, 1.02, 1, 6).rotation.x = PI / 2
    }
  }
  // Rolled edges on the blue bearing cap and its lower race.
  lathe(g, polishedSteel, [
    [21.27, 127.39],
    [23.43, 127.63],
    [23.44, 128.33],
    [22.29, 128.61],
  ])
  lathe(g, polishedSteel, [
    [19.9, 45.34],
    [20.56, 45.47],
    [20.81, 46.13],
    [19.9, 46.27],
  ])
  lathe(g, metal, [
    [22.15, 41.67],
    [22.52, 42.57],
    [22.07, 43.53],
    [20.16, 43.61],
  ])
}
const pivotX = 21,
  grabX = 83,
  sheaveRadius = 5.93
function rod(g, c, a, b, r, n = 24) {
  const mid = a.clone().lerp(b, 0.5),
    v = b.clone().sub(a)
  const m = tube(g, c, mid.x, mid.y, mid.z, r, v.length(), 1, n)
  m.quaternion.setFromUnitVectors(vec(0, 1, 0), v.normalize())
  return m
}
// The cross-braced boom is pinned to the spindle. A pair of rams
// supports the lower chord. The line leaves the sheave vertically.
function derrick(g, hook, span, pitch) {
  const bronze = 0x78512e,
    ochre = 0xca8331,
    edge = 0xffdb99,
    brace = 0xb27227
  const arm = local(g, pivotX, 98.61, 0)
  const w = 8.56
  arm.rotation.z = pitch
  const axle = (x, z, r, d, c, y = 0) => tube(arm, c, x, y, z, r, d, 1, 24).rotateX(PI / 2)
  axle(0, 0, 8.52, w * 2 + 5, bronze)
  axle(span, 0, 5.99, 9.3, 0x532c17)
  axle(span, 0, 2.52, 2 * w, metal)
  rod(arm, 0x252629, vec(5.89, sheaveRadius, 0), vec(span, sheaveRadius, 0), 0.81, 8)
  const wrap = new T.TorusGeometry(sheaveRadius, 0.81, 8, 16, PI / 2 + pitch)
  part(arm, wrap, 0x252629, span, 0, 0).rotation.z = -pitch
  for (const s of sides) {
    const z = w * s
    for (const y of [8.14, -5.7]) box(arm, ochre, span * 0.5, y, z, span + 5.23, 3.04, 4.35)
    box(arm, edge, span * 0.5, 9.61, z, span + 5.82, 0.94, 5.39)
    box(arm, 0x693619, span * 0.5, 7.16, z + 2.35 * s, span, 1.56, 0.86)
    box(arm, brace, span * 0.5, -4.51, z, span, 1.12, 4.94)
    for (let i = 0; i < 6; i++) {
      const x = (i * span) / 6,
        y = i % 2 ? -5.7 : 8.14
      beam(arm, brace, vec(x, y, z), vec(x + span / 6, 2.44 - y, z), 3.25, 2.81)
      const d = span / 6
      const cross = box(arm, s < 0 ? edge : 0xd5973f, x + d * 0.5, 8.94 + s * 0.54, 0, 1.84, 0.93, Math.hypot(d, w * 2))
      cross.rotation.y = -s * Math.atan2(d, w * 2)
      tube(arm, bronze, x, y, z + 2.3 * s, 0.9, 0.98, 1, 8).rotation.x = PI / 2
    }
    axle(span, 3.26 * s, 7.54, 1.17, 0x532c17)
    axle(span, 3.88 * s, 7.12, 0.83, bronze)
    for (const x of [0, span]) {
      axle(x, z, 7.64, 5.43, ochre, 1.61)
      axle(x, z + 2.87 * s, 5.62, 1.82, bronze)
      axle(x, z + 3.99 * s, 3.92, 0.94, 0x532c17)
      axle(x, z + 4.82 * s, 2.63, 1.28, metal)
      axle(x, z + 5.83 * s, 1.96, 1.14, 0xb88f56)
    }
    const a = vec(15.88, 78.03, 14.67 * s),
      b = vec(58.78, 84.14, 11.31 * s)
    const tip = a.clone().lerp(b, 0.66)
    rod(g, iron, a, tip, 2.83)
    rod(g, metal, tip, b, 1.69)
    rod(g, metal, a.clone().lerp(tip, 0.85), tip, 3.71)
    rod(g, iron, a.clone().add(vec(0, 1, -1.7 * s)), a.clone().add(vec(0, 1, 1.7 * s)), 4.36)
    box(g, 0x694925, b.x, b.y + 1.83, b.z, 4.6, 7.53, 3.56)
    tube(g, iron, b.x, b.y, b.z + 2.23 * s, 1.9, 1.52, 1, 8).rotation.x = PI / 2
    box(g, bronze, 14.56, 95.45, 17.92 * s, 6.19, 16.6, 3.32).rotation.y = 0.65 * s
    const hose = shared(
      'flex' + s,
      () =>
        new T.TubeGeometry(
          new T.CatmullRomCurve3([
            vec(15.62, 94, 18.12 * s),
            vec(15.42, 87.6, 19.6 * s),
            vec(18.49, 80.43, 18.64 * s),
            vec(25.03, 79.55, 14.94 * s),
          ]),
          10,
          1.14,
          8,
          false,
        ),
    )
    part(g, hose, iron, 0, 0, 0)
  }
  const x = grabX + hook.x,
    top = arm.position.y + span * Math.sin(pitch),
    h = 55 + hook.y
  tube(g, 0x252629, x, (top + h) * 0.5, 0, 0.81, top - h, 1, 8)
  const grab = local(g, x, hook.y, 0)
  tube(grab, 0xb88f56, 0, 55.55, 0, 4.96, 2.1, 1, 24)
  tube(grab, metal, 0, 57.16, 0, 2.32, 1.65, 1, 24)
  for (let i = 0; i < 3; i++) {
    const jaw = local(grab, 0, 0, 0)
    jaw.rotation.y = (i * 2 * PI) / 3
    tube(jaw, bronze, 13.11, 32.14, 0, 2.96, 5.17, 1, 24).rotation.x = PI / 2
    tube(jaw, 0xb88f56, 13.11, 32.14, 0, 1.84, 5.98, 1, 24).rotation.x = PI / 2
  }
}
const [g, trim] = assembly(579.11, 597.99)
const pitch = -0.1117,
  span = 71.12
const hook = vec(pivotX + span * Math.cos(pitch) + sheaveRadius - grabX, 5.96, 0)
g.updateMatrix()
for (const child of [...g.children]) {
  const p = child.position
  if (p.y >= 85 && p.y < 106) g.remove(child)
  if (p.x === grabX && p.y < 60) p.add(hook)
}
base.remove(trim)
bearing(g)
derrick(g, hook, span, pitch)
