// Service road. Its damaged end is a closed irregular prism. Fracture
// networks, pale spalled margins and loose aggregate have independent meshes.
import * as T from 'three'
import { PI, R, ball, box, createRandom, part, vec } from '../../engine/kit.js'
import { road } from '../layout.js'
{
  const rand = createRandom(4316)
  const deck = road.children[0]
  road.remove(deck)
  for (const m of [...road.children]) {
    if (m.position.z < -702 && m.position.y > 1) {
      road.remove(m)
      continue
    }
    if (m.position.z < -642) m.visible = false
    if (m.visible === false) road.remove(m)
  }
  const section = (u, v, h) => vec((u - 738.5) / R, h, (v - 69) / R)
  const endShape = [
    [663, -443],
    [668, -444],
    [669, -452],
    [678, -455],
    [686, -468],
    [697, -468],
    [702, -476],
    [709, -472],
    [712, -463],
    [719, -458],
    [725, -462],
    [730, -457],
    [742, -451],
    [756, -454],
    [760, -448],
    [770, -449],
    [785, -434],
    [787, -428],
    [798, -430],
    [801, -423],
    [810, -417],
    [814, -412],
  ]
  const rim = []
  for (let i = 0; i < endShape.length - 1; i++) {
    const [a, b] = endShape[i],
      [c, d] = endShape[i + 1]
    const n = Math.max(2, Math.ceil((c - a) * 0.75))
    for (let j = 0; j < n; j++) rim.push([a + ((c - a) * j) / n, b + ((d - b) * j) / n + rand() * 2.2 - 1.1])
  }
  rim.push(endShape.at(-1))
  const strata = new Map()
  function pushTri(c, a, b, d) {
    if (!strata.has(c)) strata.set(c, [])
    strata.get(c).push(a.x, a.y, a.z, b.x, b.y, b.z, d.x, d.y, d.z)
  }
  function strip(c, a, b, d, e) {
    pushTri(c, a, b, d)
    pushTri(c, b, d, e)
  }
  const surface = 0xa5947c,
    blacktop = 0x5d5344
  for (let j = 0; j < rim.length - 1; j++) {
    const [a, b] = rim[j],
      [c, d] = rim[j + 1]
    const v = section(a, b, 0.5),
      w = section(c, d, 0.5)
    strip(surface, v, w, section(a, 598, 0.5), section(c, 598, 0.5))
    strip(blacktop, v, w, section(a, b, -2.05), section(c, d, -2.05))
    for (let k = 0; k < 2; k++) {
      const p = section(a, b - 3 + rand() * 9, 0.39)
      const size = 0.5 + Math.pow(rand(), 3) * 2.5
      part(road, ball, k ? 0x756755 : 0x9a8b76, p.x, p.y, p.z, size, 0.38 * size, size).userData.pose = 94
    }
  }
  for (const i of [0, rim.length - 1]) {
    const [u, v] = rim[i]
    strip(blacktop, section(u, v, 0.5), section(u, 598, 0.5), section(u, v, -2.05), section(u, 598, -2.05))
  }
  strip(blacktop, section(663, 598, 0.5), section(814, 598, 0.5), section(663, 598, -2.05), section(814, 598, -2.05))
  // Cap stones extend along the approach on either side.
  for (const side of [-1, 1]) {
    const u = 738.5 + side * 73.1
    for (let j = 0; j < (side < 0 ? 4 : 8); j++) {
      const v = (side < 0 ? -432 : -397) + j * (side < 0 ? 28 : 17.2),
        p = section(u, v, side < 0 ? 3.6 : 0.43)
      const length = (side < 0 ? 27 : 16.9) / R
      const c = box(
        road,
        j % 3 === 0 ? 0xb6ab99 : 0xc2b6a4,
        p.x,
        p.y,
        p.z,
        side < 0 ? 12 : 9,
        side < 0 ? 7.4 : 1.75,
        length,
      )
      c.rotation.y = rand() * 0.044 - 0.022
      c.rotation.x = rand() * 0.045 - 0.022
      c.userData.pose = 94
    }
  }
  // Fractures follow the local surface, continuing through the road paint.
  function fracture(path, width, irregular = 1) {
    let index = 0,
      previous
    for (let j = 0; j < path.length - 1; j++) {
      const [x, y] = path[j],
        [X, Y] = path[j + 1]
      const n = Math.max(2, Math.ceil(Math.hypot(X - x, 2 * (Y - y)) / 4.6))
      for (let k = 0; k <= n; k++) {
        if (k === 0 && j) continue
        const u = x + ((X - x) * k) / n + (k && k < n ? irregular * (rand() - 0.5) * 3 : 0)
        const v = y + ((Y - y) * k) / n + (k && k < n ? irregular * (rand() - 0.5) * 2 : 0)
        const next = section(0.5 * u + v, v - 0.5 * u, 0.72)
        if (previous) {
          const dir = next.clone().sub(previous).normalize()
          const s = vec(-dir.z, 0, dir.x).multiplyScalar((0.32 + rand() * 0.4) * width)
          const a = previous.clone().sub(s),
            b = previous.clone().add(s),
            c = next.clone().sub(s),
            d = next.clone().add(s)
          strip(index % 8 === 0 ? 0x65594c : 0x413830, a, b, c, d)
          if (index % 3) strip(0xc3b6a2, b, d, b.clone().addScaledVector(s, 0.65), d.clone().addScaledVector(s, 0.51))
        }
        previous = next
        index++
      }
    }
  }
  const heavy = [
    [
      [1091, 118],
      [1110, 125],
      [1120, 134],
      [1131, 135],
      [1146, 131],
      [1155, 136],
      [1165, 130],
      [1175, 131],
      [1182, 125],
    ],
    [
      [1167, 125],
      [1157, 134],
      [1175, 141],
      [1170, 151],
      [1182, 157],
      [1171, 166],
      [1169, 171],
      [1152, 174],
      [1147, 185],
      [1140, 188],
      [1156, 201],
    ],
    [
      [1128, 136],
      [1120, 147],
      [1102, 155],
      [1093, 162],
      [1080, 165],
      [1074, 178],
      [1067, 178],
      [1057, 194],
      [1069, 204],
      [1056, 217],
      [1052, 225],
    ],
    [
      [1175, 146],
      [1187, 147],
      [1199, 156],
      [1227, 158],
      [1233, 165],
      [1242, 166],
    ],
    [
      [1059, 203],
      [1081, 205],
      [1097, 213],
      [1119, 222],
      [1134, 219],
      [1153, 232],
      [1163, 227],
    ],
    [
      [1211, 184],
      [1218, 177],
      [1230, 172],
      [1232, 161],
    ],
    [
      [1045, 145],
      [1056, 144],
      [1063, 150],
      [1081, 151],
      [1088, 154],
      [1102, 155],
    ],
  ]
  for (const path of heavy) fracture(path, 1.3 + rand() * 0.95)
  for (const path of [
    [
      [982, 175],
      [1003, 182],
      [1001, 199],
      [991, 207],
      [972, 206],
      [961, 214],
      [939, 210],
      [930, 201],
    ],
    [
      [240, 548],
      [262, 556],
      [272, 571],
      [281, 572],
      [287, 580],
      [286, 586],
      [306, 596],
      [312, 606],
    ],
    [
      [336, 571],
      [347, 579],
      [367, 580],
      [376, 587],
      [391, 583],
      [410, 588],
    ],
    [
      [505, 512],
      [491, 526],
      [482, 532],
      [469, 531],
      [449, 540],
      [454, 556],
    ],
    [
      [236, 591],
      [241, 602],
      [231, 612],
      [220, 615],
      [207, 633],
      [198, 631],
      [182, 648],
    ],
    [
      [301, 529],
      [291, 534],
      [278, 536],
      [273, 550],
      [262, 557],
    ],
  ])
    fracture(path, 0.97, 1.21)
  for (let j = 0; j < 27; j++) {
    const chain = []
    let u = 668 + rand() * 140,
      v = rand() * 920 - 387,
      turn = rand() * PI * 2
    for (let i = 0; i < 7; i++) {
      chain.push([u - v, (u + v) * 0.5])
      turn += rand() * 1.28 - 0.64
      u += Math.cos(turn) * 7
      v += Math.sin(turn) * 7
      if (u < 663 || u > 814) break
    }
    fracture(chain, 0.71)
  }
  for (const [color, array] of strata) {
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(array, 3))
    geom.computeVertexNormals()
    const mesh = part(road, geom, color, 0, 0, 0)
    mesh.userData.pose = 94
  }
}
