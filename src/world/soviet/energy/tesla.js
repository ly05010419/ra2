import { foundationScale } from '../../buildings/footprints.js'
import { hoops, globe } from './rings.js'
import * as T from 'three'
import { PI, box, part, sides, tube, vec } from '../../../engine/kit.js'
import { shared } from '../../buildings/utilities/shared.js'
import { bevel } from '../parts.js'
import { local, lathe, drum, radial, steel, silver, gun, black, stud, rod, elbow } from './shared.js'
const chrome = 0xcad3f6,
  iron = 0x343338
function support(p) {
  const geo = shared('tower buttress', () => {
    const shape = new T.Shape(
      [
        [124, 0],
        [230, 0],
        [190, 305],
        [134, 336],
        [124, 335],
      ].map(([x, y]) => new T.Vector2(x, y)),
    )
    const panel = new T.ExtrudeGeometry(shape, { depth: 83, bevelThickness: 3, bevelSize: 3, bevelSegments: 2 })
    panel.translate(0, 0, -41.5)
    return panel
  })
  part(p, geo, 0xcb100c, 0, 0, 0).rotation.y = -PI / 2
  const slope = local(p, 0, 0, 233)
  slope.rotation.x = -0.13
  box(slope, 0x781710, 0, 151, 0, 1.3, 300, 1)
  for (const s of sides) {
    for (const y of [23, 165, 280]) stud(slope, 30 * s, y, 1, 5.9)
    for (const [z, y] of [
      [144, 25],
      [195, 29],
      [159, 132],
      [154, 297],
    ])
      stud(p, 44 * s, y, z, 5.4)
  }
  const foot = local(p, 59, 0, 180)
  drum(foot, silver, 30, 0, 20)
  drum(foot, silver, 7, 20, 28)
}
function housing(p) {
  bevel(p, steel, 0, 0, 146, 80, 54, 76, 80, 76, 6)
  box(p, gun, 0, 31, 183, 65, 21, 5)
  for (const s of sides) stud(p, 25 * s, 31, 186, 6)
  for (let j = 0; j < 7; j++) tube(p, steel, 43, 141 + j * 9, 121, 12, 3, 1, 16)
  for (const s of sides) stud(p, 17 * s, 118, 175, 4)
  bevel(p, steel, 0, 50, 146, 51, 75, 60, 51, 60, 6)
  box(p, black, 0, 84, 177, 33, 51, 5)
  for (let j = 0; j < 4; j++) box(p, silver, 0, 65 + j * 12, 181, 31, 4, 5)
  for (const s of sides) {
    rod(p, gun, vec(20 * s, 76, 149), vec(103 * s, 76, 99), 16)
    rod(p, silver, vec(25 * s, 76, 146), vec(55 * s, 76, 128), 18)
  }
  elbow(
    p,
    [
      [0, 152, 59],
      [0, 152, 112],
      [0, 148, 133],
      [0, 125, 144],
    ],
    11,
    steel,
  )
  elbow(
    p,
    [
      [35, 222, 48],
      [38, 222, 96],
      [43, 202, 120],
      [43, 138, 122],
      [23, 129, 135],
    ],
    10,
    gun,
  )
}
export function tower(g) {
  g.scale.setScalar(foundationScale('TESLA', 516, 516))
  drum(g, black, 124, 0, 117)
  drum(g, steel, 116, 110, 146)
  drum(g, gun, 126, 17, 62)
  drum(g, steel, 128, 10, 17)
  radial(g, 12, 0.21, p => stud(p, 0, 134, 116, 7))
  drum(g, iron, 76, 137, 203)
  drum(g, iron, 68, 190, 477)
  for (const y of [241, 394]) {
    drum(g, silver, 74, y - 16, y + 16)
    radial(g, 16, 0.1, p => stud(p, 0, y, 74, 5.6))
  }
  radial(g, 4, 0, p => {
    p.scale.set(1.1, 1.05, 1.09)
    support(p)
  })
  radial(g, 4, PI / 4, p => {
    p.scale.set(1.13, 1.1, 1.17)
    housing(p)
  })
  drum(g, gun, 51, 420, 551)
  drum(g, iron, 44, 539, 739)
  for (const [y, r, h] of [
    [460, 63, 17],
    [529, 57, 14],
    [594, 51, 23],
    [653, 64, 16],
    [678, 49, 30],
    [722, 46, 16],
  ])
    drum(g, silver, r, y - h / 2, y + h / 2)
  for (const { y, radius, gauge, offset } of hoops) {
    const rim = shared('tower orbit/' + radius, () => new T.TorusGeometry(radius, gauge, 24, 128))
    part(g, rim, chrome, 0, y, 0).rotation.x = PI / 2
    radial(g, 4, -0.37, p => {
      rod(p, silver, vec(0, y + offset, 44), vec(0, y, radius), 4.7)
      rod(p, steel, vec(0, y + offset, 42), vec(0, y + offset * 0.9, 62), 8)
      rod(p, steel, vec(0, y, radius - 17), vec(0, y, radius), 8)
      tube(p, steel, 0, y, radius, gauge + 5, gauge * 2.6, 1, 32).rotation.z = PI / 2
      stud(p, 0, y + gauge + 5, radius, 5)
      stud(p, 0, y, radius + gauge + 5, 4.5)
    })
  }
  drum(g, iron, 26, 721, 913)
  for (const [y, r] of [
    [750, 62],
    [787, 63],
    [826, 50],
  ]) {
    lathe(
      g,
      iron,
      [
        [25, y - 17],
        [r * 0.81, y - 10],
        [r, y - 4],
        [r, y],
        [r * 0.7, y + 6],
        [26, y + 12],
      ],
      72,
    )
    drum(g, silver, r + 0.7, y - 4, y)
  }
  drum(g, silver, 30, 831, 842)
  drum(g, gun, 32, 888, 902)
  lathe(
    g,
    steel,
    [
      [27, 901],
      [39, 902],
      [63, 913],
      [59, 916],
      [28, 908],
    ],
    64,
  )
  part(
    g,
    shared('tower globe', () => new T.SphereGeometry(globe.radius, 112, 72)),
    0x919aff,
    0,
    globe.y,
    0,
  )
}
