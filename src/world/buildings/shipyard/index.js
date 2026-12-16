import { foundationScale } from '../footprints.js'
import { PI, beam, box, sides, tube, vec } from '../../../engine/kit.js'
import { local, lathe } from '../utilities/shared.js'
import { assembly } from '../assembly.js'
import { pipe, ring } from '../architecture/shared.js'
import { steel, pearl, white, graphite, seam, zinc, enamel, navy, drum, plate, radial } from './metal.js'
import { crane } from './crane.js'

function caisson(g) {
  drum(g, graphite, 76, -14, 5)
  drum(g, steel, 77, 4, 28, 0.98)
  drum(g, zinc, 76, 28, 31)
  drum(g, pearl, 74, 31, 33)
  drum(g, graphite, 63, 33, 45)
  drum(g, pearl, 62, 34, 42)
  radial(g, 12, 0.91, (p, i) => {
    tube(p, graphite, 0, 33, 70, 2, 2, 1, 6)
    if (i % 3 === 0) {
      plate(p, zinc, 0, 19, 75, 24, 34, 8)
      for (const x of sides) {
        pipe(
          p,
          graphite,
          [
            [x * 8, -4, 80],
            [x * 8, 24, 80],
            [x * 8, 30, 78],
            [x * 8, 33, 72],
            [x * 8, 35, 62],
          ],
          3.8,
        )
        for (const y of [6, 21]) tube(p, pearl, x * 8, y, 80, 4.7, 2)
      }
      tube(p, pearl, 0, 13, 83, 3, 29)
      plate(p, graphite, 0, 16, 79, 6, 31, 9)
      for (const x of sides) {
        pipe(
          p,
          pearl,
          [
            [x * 12, -5, 82],
            [x * 12, 18, 82],
            [x * 12, 29, 79],
            [x * 12, 37, 74],
            [x * 12, 38, 61],
          ],
          2.25,
        )
        for (const y of [2, 8, 21]) tube(p, steel, x * 12, y, 82, 3.8, 2, 1, 8)
        tube(p, zinc, x * 8, 33, 66, 2.7, 5, 1, 6)
      }
      tube(p, white, 0, 28, 83, 3.4, 2)
    } else {
      pipe(
        p,
        pearl,
        [
          [0, 24, 76],
          [0, 30, 75],
          [0, 34, 71],
          [0, 36, 60],
        ],
        2.6,
      )
    }
  })
}
function tower(g, service, vents) {
  caisson(g)
  drum(g, seam, 57, 42, 55)
  for (let i = 0; i < 4; i++) drum(g, zinc, 58, 43 + i * 3, 44.4 + i * 3)
  drum(g, pearl, 58, 54, 164)
  ring(g, steel, 0, 57, 0, 58, 0.65)
  ring(g, pearl, 0, 162, 0, 58, 0.8)
  radial(g, 2, service ? -0.8 : 1.12, p => {
    box(p, graphite, 0, 109, 58, 4.4, 109, 2)
    box(p, zinc, 2, 109, 59, 0.8, 109, 2)
    for (let j = 0; j < 9; j++) box(p, steel, 0, 60 + j * 12, 59, 1.5, 2, 0.8)
  })
  drum(g, zinc, 59, 164, 168)
  drum(g, pearl, 59, 168, 170)
  drum(g, graphite, 49, 170, 174)
  drum(g, navy, 47, 173, 178)
  drum(g, enamel, 47, 177, 187, 0.94)
  lathe(
    g,
    enamel,
    [
      [44, 186],
      [43, 189],
      [40, 190],
      [34, 190],
      [33, 185],
    ],
    64,
  )
  drum(g, steel, 34, 184, 187)
  drum(g, pearl, 33, 187, 189, 0.95)
  ring(g, zinc, 0, 188, 0, 33, 0.6)
  const slot = local(g, 0, 189, 3)
  slot.rotation.y = service ? -0.97 : 0.64
  box(slot, seam, 0, 0, 0, 2.4, 1, 40)
  for (const z of sides) tube(slot, graphite, 0, 0.2, z * 20, 1.8, 0.7, 1, 10)
  radial(g, 3, -0.71, p => {
    plate(p, steel, 0, 190, 38, 10, 5, 11)
    plate(p, white, 0, 192, 39, 5, 3, 9)
    tube(p, graphite, 0, 194, 41, 1, 0.9, 1, 6)
  })
  radial(g, 12, 0, p => {
    box(p, zinc, 0, 108, 58, 0.38, 105, 0.38)
    tube(p, white, 0, 169, 54, 1.05, 2, 1, 6)
  })
  radial(g, 4, 0, (p, i) => {
    if ((4 - i) % 4 < vents) {
      plate(p, zinc, 0, 135, 58, 35, 59, 9)
      tube(p, seam, 0, 137, 63, 15, 51)
      for (let j = 0; j < 15; j++) tube(p, white, 0, 114 + j * 3.2, 63, 16.3, 1.9, 1, 32)
      tube(p, graphite, 0, 162, 63, 14, 2)
    }
    const panel = local(p, 0, 0, 0)
    panel.rotation.y = PI / 4
    if (service || i === 2) {
      plate(panel, graphite, 0, 135, 58, 50, 53, 9)
      plate(panel, pearl, 0, 137, 64, 42, 17, 4)
      box(panel, zinc, 0, 136, 66, 34, 4, 1)
      for (let i = 0; i < 6; i++) box(panel, graphite, -14 + i * 5, 136, 67, 3, 1, 0.9)
      for (const x of sides) plate(panel, steel, x * 17, 82, 58, 2, 56, 3)
      for (const x of sides) tube(panel, white, x * 17, 141, 66, 1.6, 2, 1, 8).rotation.x = PI / 2
      plate(panel, pearl, 0, 81, 58, 30, 55, 6)
      for (const y of [69, 91]) plate(panel, white, -9, y, 62, 4, 13, 4)
      for (const y of [83, 90, 97]) box(panel, graphite, 6, y, 61, 0.9, 4, 1)
    } else {
      for (const y of [120, 137]) {
        plate(panel, steel, 2, y, 58, 7, 12, 4)
        tube(panel, white, -2, y, 60, 1.8, 9, 1, 8)
      }
    }
  })
}
function turntable(g) {
  drum(g, graphite, 147, 36, 55)
  drum(g, pearl, 151, 38, 51)
  drum(g, navy, 149, 55, 64)
  drum(g, steel, 144, 63, 66)
  radial(g, 6, 0.05, p => {
    tube(p, graphite, 0, 66, 125, 14, 1)
    tube(p, zinc, 0, 66.6, 125, 12, 0.5)
    for (const s of sides) box(p, graphite, 0, 67, 125, 2, 1, 25).rotation.y = s * 0.77
  })
  radial(g, 36, 0, p => {
    box(p, zinc, 0, 66, 139, 1, 1, 9)
    tube(p, seam, 0, 66, 143, 1, 1, 1, 6)
  })
  ring(g, graphite, 0, 66, 0, 104, 1)
  radial(g, 72, 0, p => box(p, seam, 0, 57, 148, 4, 7, 3))
  radial(g, 12, 0.16, p => {
    beam(p, zinc, vec(0, 104, 71), vec(0, 68, 124), 15, 12)
    for (const x of sides) beam(p, pearl, vec(6 * x, 104, 71), vec(6 * x, 68, 124), 2.6, 14)
    plate(p, steel, 0, 71, 125, 17, 10, 12)
    for (let j = 0; j < 4; j++) box(p, graphite, 0, 84 + j * 7, 119 - j * 10, 13, 1.3, 1.6)
    for (const x of sides) tube(p, white, 6 * x, 77, 125, 1.3, 2, 1, 6)
  })
  drum(g, graphite, 68, 66, 100)
  drum(g, steel, 75, 95, 101)
  drum(g, zinc, 56, 100, 145)
  drum(g, graphite, 61, 103, 136)
  drum(g, seam, 72, 136, 145)
  drum(g, steel, 74, 144, 157)
  drum(g, pearl, 69, 157, 200)
  drum(g, zinc, 76, 195, 206)
  drum(g, graphite, 71, 206, 214)
  drum(g, steel, 74, 214, 220)
  drum(g, graphite, 68, 220, 223)
  radial(g, 28, 0, p => tube(p, steel, 0, 221, 71, 1.6, 3, 1, 6))
  for (const [h, r] of [
    [100, 75],
    [148, 73],
    [159, 69],
    [197, 76],
    [205, 76],
    [216, 74],
  ])
    ring(g, pearl, 0, h, 0, r, 1.6)
  radial(g, 24, 0, (p, i) => {
    tube(p, graphite, 0, 208, 71, 1.8, 5, 1, 6)
    box(p, steel, 0, 176, 69, 0.65, 36, 1)
    if (i % 3 === 0) {
      plate(p, graphite, 0, 154, 73, 11, 14, 7)
      tube(p, white, 0, 161, 75, 2, 6)
      plate(p, steel, 0, 120, 63, 6, 27, 6)
      for (const x of sides)
        pipe(
          p,
          zinc,
          [
            [x * 6, 117, 60],
            [x * 6, 125, 65],
            [x * 6, 144, 65],
          ],
          1.8,
        )
      for (const x of sides) tube(p, pearl, x * 6, 131, 65, 2.2, 3, 1, 8)
    }
  })
}

assembly(72, '盟军船厂', 1964, 330, PI / 4, g => {
  g.scale.setScalar(foundationScale('GAYARD', 509, 560))
  g.userData.moorings = []
  turntable(g)
  for (const [x, z, yaw, service, vents] of [
    [-168, 126, -0.36, false, 2],
    [76, 199, -0.19, true, 4],
    [146, -122, 1.31, false, 1],
    [-91, -199, -0.55, false, 2],
  ]) {
    g.userData.moorings.push(x, z)
    const p = local(g, x, 0, z)
    p.rotation.y = yaw
    tower(p, service, vents)
    const bridge = local(g, 0, 0, 0)
    bridge.rotation.y = Math.atan2(x, z)
    plate(bridge, graphite, 0, 47, 148, 62, 23, 82)
    plate(bridge, steel, 0, 61, 148, 58, 6, 82)
    for (const x of sides)
      pipe(
        bridge,
        pearl,
        [
          [x * 24, 55, 131],
          [x * 24, 68, 131],
          [x * 24, 73, 137],
          [x * 24, 73, 156],
          [x * 24, 68, 163],
          [x * 24, 55, 163],
        ],
        2.5,
      )
  }
  serviceBerth(g)
  crane(g)
})

// Floating slip and a small service launch alongside the turntable.
function serviceBerth(g) {
  const berth = local(g, 130, 0, 62)
  berth.rotation.y = -0.44
  plate(berth, graphite, 32, 8, 0, 72, 13, 73)
  for (let i = 0; i < 24; i++) box(berth, zinc, 2 + i * 3, 15, 0, 2.1, 2, 72)
  for (const z of [-35, 0, 35]) {
    box(berth, steel, 34, 16, z, 76, 2, 2)
    for (let i = 0; i < 4; i++) tube(berth, graphite, 12 + i * 18, 18, z, 2, 5, 1, 8)
  }
  const launch = local(berth, 98, 3, -17)
  plate(launch, navy, 0, 3, 0, 51, 9, 26)
  tube(launch, navy, 25, 3, 0, 13, 9)
  plate(launch, enamel, 0, 8, 0, 51, 2, 24)
  tube(launch, enamel, 25, 8, 0, 12, 2)
  plate(launch, seam, 4, 9, 0, 32, 3, 15)
  plate(launch, zinc, -9, 12, 0, 8, 7, 18)
  plate(launch, pearl, 25, 10, 0, 3, 3, 7)
  for (const z of sides) {
    box(launch, steel, -1, 9, z * 12, 50, 1, 1)
    for (let j = 0; j < 3; j++) box(launch, pearl, 12 * j - 18, 9, z * 12, 2, 3, 2)
  }
}
