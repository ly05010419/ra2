import { foundationScale } from '../buildings/footprints.js'
import * as T from 'three'
import { PI, box, part, sides, vec } from '../../engine/kit.js'
import { local, lathe } from '../buildings/utilities/shared.js'
import { drum, plate, radial } from '../buildings/machinery.js'
import { ring } from '../buildings/architecture/shared.js'
import { steel, silver, iron, shadow, red, ivory, stud, fasteners, rod } from './castings.js'

// The dish is a paraboloid of revolution. Its rim lies in the XZ plane.
function reflector(g, small) {
  const height = r => 0.00162 * r * r - 147
  const curve = Array.from({ length: 41 }, (_, i) => [i * 7.5, height(i * 7.5)])
  lathe(g, 0xc0c1c3, curve, 128)
  lathe(g, iron, curve.map(([r, y]) => [r, y - 13]).reverse(), 112)
  lathe(
    g,
    steel,
    [
      [298, -22],
      [307, -21],
      [309, -17],
      [309, 4],
      [306, 7],
      [297, 7],
      [295, 5],
      [295, -5],
    ],
    112,
  )
  for (const [r, h] of [
    [307, 6],
    [296, 5],
    [307, -20],
  ])
    ring(g, silver, 0, h, 0, r, 1.6)
  fasteners(g, 7, 302, small ? 24 : 32, small ? 4.7 : 3.3)
  radial(g, 32, 0, (p, i) => {
    if (i % 2 === 0) {
      stud(p, -0.5, -8, 309, 3.8)
      for (let j = 1; j <= 6; j++) {
        const a = j * 40,
          b = a + 40
        rod(p, iron, vec(0, height(a) - 14, a), vec(0, height(b) - 14, b), 5.4, 5.4, 8)
      }
    }
  })
  if (small) {
    drum(g, iron, 54, -151, -131)
    fasteners(g, -130, 43, 12, 4)
    drum(g, steel, 26, -131, -112)
    drum(g, iron, 20, -112, 82, 0.72)
    drum(g, silver, 18, 53, 78)
    stud(g, 0, 93, 0, 32)
    return
  }
  // Offset, shallow inner panel follows the same curvature as the outer bowl.
  const panel = new T.LatheGeometry(
    [
      [0, 3],
      [36, 3],
      [72, 3],
      [108, 3],
      [142, 3],
      [149, 6],
      [153, 4],
      [155, -3],
    ].map(q => new T.Vector2(...q)),
    96,
  )
  const pos = panel.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + 115,
      z = pos.getZ(i) - 74
    pos.setXYZ(i, x, pos.getY(i) + height(Math.hypot(x, z)), z)
  }
  panel.computeVertexNormals()
  part(g, panel, 0xc0c1c3, 0, 0, 0)
  drum(g, iron, 77, -221, -151, 1.08)
  drum(g, steel, 85, -181, -165)
  radial(g, 4, 0.37, (p, i) => {
    p.rotation.y += i % 2 ? -0.12 : 0.08
    const a = vec(0, 1, 293),
      b = vec(0, 200, 75)
    rod(p, 0x7d7a75, a, b, 8.6)
    for (const t of [0, 0.9]) {
      const hub = a.clone().lerp(b, t)
      rod(p, steel, hub, a.clone().lerp(b, t + 0.115), 11.7, 10.7)
      rod(p, silver, hub, a.clone().lerp(b, t + 0.014), 12)
    }
  })
  drum(g, iron, 77, 145, 185)
  fasteners(g, 145, 60, 10, 5)
  drum(g, red, 83, 180, 216)
  for (const y of [180, 214]) ring(g, iron, 0, y, 0, 82, 2)
  const cap = Array.from({ length: 25 }, (_, i) => {
    const a = (PI * i) / 48
    return [80 * Math.cos(a), 216 + 68 * Math.sin(a)]
  })
  lathe(g, 0xa5a19c, cap, 72)
  radial(g, 12, 0.14, p => {
    stud(p, 0, 194, 83, 4.6, iron)
    stud(p, 0, 229, 79, 4.7, silver)
    stud(p, 0, 162, 77, 3.5)
  })
}
function bracket(g, small) {
  drum(g, iron, 86, 0, 20)
  drum(g, steel, 86, 20, 36, 0.69)
  fasteners(g, 26, 74, 16, 6)
  drum(g, iron, 48, 36, 117)
  radial(g, 6, 0.22, p => {
    plate(p, steel, 0, 76, 45, 19, 77, 7)
    for (const y of [46, 104]) stud(p, 0, y, 49, 4, iron)
  })
  drum(g, steel, 54, 104, 121)
  fasteners(g, 121, 43, 12, 4)
  for (const s of sides) {
    plate(g, iron, 46 * s, 174, 0, 17, 115, 89)
    const start = vec(54 * s, 163, 0)
    for (const [r, d, c] of [
      [34, 17, steel],
      [21, 25, iron],
      [13, 33, silver],
      [7, 38, iron],
    ])
      rod(g, c, start, vec((54 + d) * s, 163, 0), r)
  }
  rod(g, steel, vec(-52, 163, 0), vec(52, 163, 0), 29)
  plate(g, iron, 0, 227, 0, 77, 134, 65)
  if (!small) {
    rod(g, iron, vec(0, 216, 0), vec(-29, 306, -24), 38, 65)
    rod(g, steel, vec(-29, 306, -24), vec(8, 390, -108), 53, 61)
    plate(g, iron, -23, 239, -17, 139, 47, 105)
    for (const s of sides) {
      const hub = vec(s * 75, 236, -20)
      rod(g, steel, vec(0, 236, -20), hub, 28)
      rod(g, iron, hub, vec(s * 88, 236, -20), 20)
      stud(g, s * 88, 236, -20, 11)
    }
  }
}
function pedestal(g) {
  for (const [c, r, a, b, k] of [
    [iron, 239, -5, 19],
    [shadow, 225, 19, 81],
    [steel, 236, 81, 98],
    [iron, 222, 98, 173],
    [shadow, 241, 172, 184],
    [iron, 243, 184, 212],
    [0xab9472, 199, 215, 221],
  ])
    drum(g, c, r, a, b, k)
  for (const y of [19, 82, 166, 211, 219]) ring(g, iron, 0, y, 0, y === 219 ? 198 : 230, 3)
  radial(g, 32, 0.1, p => {
    box(p, iron, 0, 131, 222, 8, 76, 16)
    stud(p, 0, 153, 230, 4)
  })
  radial(g, 16, -0.33, (p, i) => {
    const segment = new T.CylinderGeometry(251, 251, 34, 10, 1, false, -PI / 16, PI / 8 - 0.005)
    part(p, segment, i % 2 ? ivory : red, 0, 199, 0)
    for (const s of sides) stud(p, 41 * s, 216, 222, 6)
    if (i % 2 === 0) {
      plate(p, iron, 0, 56, 224, 70, 53, 37)
      plate(p, steel, 0, 55, 244, 28, 30, 7)
      for (const s of sides) for (const t of sides) stud(p, 27 * s, 55 + t * 17, 243, 4)
    } else {
      plate(p, steel, 0, 136, 228, 48, 47, 44)
      for (const y of [126, 136, 146]) box(p, shadow, 0, y, 251, 29, 5, 4)
      plate(p, 0x927c5d, 0, 220, 150, 49, 5, 52)
      for (const s of sides) for (const t of sides) stud(p, 17 * s, 223, 150 + 17 * t)
    }
  })
}
function support(g, pale) {
  const paint = pale ? ivory : red
  plate(g, iron, 0, 8, 376, 114, 20, 92)
  plate(g, steel, 0, 19, 376, 109, 8, 86)
  for (const s of sides) for (const t of sides) stud(g, s * 46, 24, 376 + t * 34, 5)
  plate(g, paint, 0, 145, 239, 96, 44, 55)
  const leg = local(g, 0, 96, 325)
  leg.rotation.x = -0.83
  // Through holes in the sloped casting, bevelled at both surfaces.
  const path = new T.Shape()
  path.moveTo(-44, -104)
  path.lineTo(44, -104)
  path.lineTo(44, 104)
  path.lineTo(-44, 104)
  path.closePath()
  for (const x of pale ? [0] : [-19, 19])
    for (const y of [-73, -25, 23, 71]) {
      const hole = new T.Path()
      hole.absarc(x, y, pale ? 11 : 9, 0, 2 * PI, true)
      path.holes.push(hole)
    }
  const geo = new T.ExtrudeGeometry(path, {
    depth: 40,
    bevelSegments: 1,
    bevelSize: 2,
    bevelThickness: 2,
    curveSegments: 12,
  })
  part(leg, geo, paint, 0, 0, -20)
  for (const s of sides) {
    for (const y of [-94, -49, 0, 48, 94]) stud(leg, s * 36, y, 22, 4)
    const brace = local(g, s * 43, 83, 276)
    plate(brace, paint, 0, 0, 0, 9, 119, 76)
    plate(brace, paint, 0, -18, 53, 10, 89, 43).rotation.x = -0.69
    for (const y of [-45, 12]) stud(brace, 5 * s, y, 20)
  }
  plate(g, paint, 0, 33, 389, 93, 24, 42)
  for (const s of sides) for (const y of [63, 131]) stud(g, s * 48, y, 272, 4)
  plate(g, paint, 0, 153, 242, 94, 32, 58)
}
export function radar(g) {
  g.scale.setScalar(foundationScale('NARADR', 824, 832))
  pedestal(g)
  radial(g, 6, -0.74, (p, i) => {
    if (i === 2) p.rotation.y -= 0.23
    if (i === 5) p.rotation.y += 0.22
    support(p, i === 0)
    const pin = local(p, i === 1 ? 138 : 195, 0, i === 1 ? 243 : 274)
    plate(pin, iron, 0, 9, 0, 78, 22, 92)
    plate(pin, steel, 0, 38, 0, 60, 54, 70)
    rod(pin, iron, vec(-62, 58, 0), vec(38, 58, 0), 29)
    rod(pin, steel, vec(-68, 58, 0), vec(49, 58, 0), 17)
    rod(pin, iron, vec(-73, 58, 0), vec(55, 58, 0), 10)
    rod(pin, iron, vec(0, 51, 0), vec(-52, 92, -122), 20)
    plate(pin, steel, 0, 22, 0, 68, 8, 83)
    for (const s of sides) for (const t of sides) stud(pin, s * 25, 26, t * 34, 4)
    rod(pin, steel, vec(-25, 58, 0), vec(25, 58, 0), 34)
  })
  const mast = local(g, -23, 313, -54)
  mast.rotation.y = 0.52
  drum(mast, 0xa48c69, 116, -95, 0, 0.79)
  radial(mast, 8, 0.25, p => {
    plate(p, 0x897456, 0, -38, 103, 34, 72, 12).rotation.x = -0.28
    for (const y of [-12, -60]) stud(p, 0, y, 99 - y * 0.3, 4)
  })
  drum(mast, iron, 96, -8, 3)
  bracket(mast, false)
  const dish = local(g, 30, 836, 0)
  dish.quaternion.setFromUnitVectors(vec(0, 1, 0), vec(0.49, 0.61, 0.62).normalize())
  dish.name = '雷达主碟'
  reflector(dish, false)
  const aux = local(g, 113, 219, 46)
  aux.rotation.y = 1.04
  const post = local(aux, 0, 0, 0)
  post.scale.set(0.9, 0.48, 0.9)
  bracket(post, true)
  const small = local(g, 210, 413, 131)
  small.scale.setScalar(0.426)
  small.quaternion.setFromUnitVectors(vec(0, 1, 0), vec(0.36, 0.54, 0.8).normalize())
  small.name = '雷达副碟'
  reflector(small, true)
  rod(g, iron, vec(113, 325, 68), vec(182, 353, 74), 24)
}
