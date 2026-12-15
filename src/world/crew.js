import { soviet } from '../faction.js'
// Civilian yard crew. The local +Z axis is forward. Boot soles meet the
// slab so the lighting pass can cast contact and directional shadows.
import * as T from 'three'
import { PI, base, beam, box, group, part, tube, vec } from '../engine/kit.js'
{
  let state = 0x5ea237
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const denim = soviet ? 0x7c573c : 0x31588a,
    canvas = soviet ? 0x58533e : 0x464e50,
    vest = soviet ? 0x533a31 : 0x394659,
    hem = 0x192633
  const rubber = 0x181717,
    leather = 0x3c3025,
    webbing = 0x51483a,
    reflector = 0xc6b27a
  const shell = soviet ? 0xb33324 : 0x3a659c,
    trim = soviet ? 0xdeaa5a : 0x7596b3,
    glove = 0x987448,
    skin = 0xab7755
  const oval = new T.SphereGeometry(1, 10, 7)
  const lathe = (rows, n = 12) =>
    new T.LatheGeometry(
      rows.map(([r, y]) => new T.Vector2(r, y)),
      n,
    )
  const chest = lathe([
    [0, 0],
    [0.82, 0],
    [0.88, 0.18],
    [0.84, 0.33],
    [1, 0.73],
    [0.98, 0.86],
    [0.8, 0.96],
    [0.41, 1],
    [0, 1],
  ])
  const cap = lathe(
    [
      [0, 0],
      [0.95, 0],
      [1, 0.16],
      [0.96, 0.5],
      [0.82, 0.77],
      [0.55, 0.93],
      [0.27, 1],
      [0, 1],
    ],
    14,
  )
  const sleeve = lathe(
    [
      [0.64, -0.51],
      [0.92, -0.42],
      [1, -0.19],
      [0.87, 0.14],
      [0.92, 0.26],
      [0.74, 0.44],
      [0.58, 0.51],
    ],
    9,
  )
  const sole = lathe(
    [
      [0, 0],
      [0.86, 0],
      [1, 0.19],
      [0.97, 0.79],
      [0.8, 1],
      [0, 1],
    ],
    10,
  )
  const up = vec(0, 1, 0)
  function frame(parent, x, y, z) {
    const node = new T.Group()
    node.position.set(x, y, z)
    parent.add(node)
    return node
  }
  function round(g, col, p, w, h, d) {
    return part(g, oval, col, p.x, p.y, p.z, w, h, d)
  }
  function fabric(g, col, a, b, r, depth = 1) {
    const axis = b.clone().sub(a),
      p = a.clone().lerp(b, 0.5)
    const m = part(g, sleeve, col, p.x, p.y, p.z, r, axis.length() + 0.6, r * depth)
    m.quaternion.setFromUnitVectors(up, axis.normalize())
    return m
  }
  // Bend the two links in the plane selected by the knee or elbow pole.
  function hinge(a, b, pole, upper, lower) {
    const axis = b.clone().sub(a),
      d = axis.length()
    axis.normalize()
    const t = (upper * upper - lower * lower + d * d) / (2 * d)
    const r = Math.sqrt(Math.max(0.02, upper * upper - t * t))
    pole.addScaledVector(axis, -pole.dot(axis)).normalize()
    return a.clone().addScaledVector(axis, t).addScaledVector(pole, r)
  }
  function leg(g, side, hipY, foot) {
    const [lateral, stride, pitch] = foot
    const boot = frame(g, side * lateral, 0, stride)
    boot.rotation.set(pitch, side * 0.112, 0, 'YXZ')
    // During toe-off the heel rises about the front edge of the sole.
    boot.position.y = Math.max(4.688 * Math.sin(pitch), 5.22 * Math.sin(pitch) - 0.1387 * Math.cos(pitch))
    part(boot, sole, rubber, 0, 0, 1.42, 1.84, 0.73, 3.8)
    round(boot, leather, vec(0, 1.34, 1.52), 1.81, 1.16, 3.43)
    round(boot, leather, vec(0, 2.52, -0.1), 1.68, 2.03, 1.96)
    part(boot, sole, hem, 0, 3.55, -0.08, 1.85, 0.86, 1.99)
    const ankle = vec(0, 2.8, 0).applyQuaternion(boot.quaternion).add(boot.position)
    const hip = vec(side * 2.39, hipY, side * 0.35)
    const knee = hinge(hip, ankle, vec(side * 0.104, 0, 1), 11.47, 11.02)
    const thigh = fabric(g, canvas, hip, knee, 2.49, 1.05)
    const shin = fabric(g, canvas, knee, ankle, 1.97, 1.06)
    round(g, canvas, knee, 1.88, 1.99, 2.05)
    const pocket = hip.clone().lerp(knee, 0.38)
    const cargo = box(g, vest, pocket.x + side * 2.08, pocket.y, pocket.z, 0.97, 3.38, 3.07)
    cargo.quaternion.copy(thigh.quaternion)
    const cuff = knee.clone().lerp(ankle, 0.78)
    part(g, sole, hem, cuff.x, cuff.y, cuff.z, 1.82, 0.75, 1.95).quaternion.copy(shin.quaternion)
  }
  function arm(g, s, target, watch) {
    const shoulder = vec(s * 5.2, 13, 0.1),
      hand = vec(...target)
    const elbow = hinge(shoulder, hand, vec(s * 0.54, -1, -0.41), 7.52, 6.91)
    round(g, denim, shoulder, 1.99, 2.19, 2.29)
    fabric(g, denim, shoulder, elbow, 1.92)
    const band = shoulder.clone().lerp(elbow, 0.34)
    const direction = elbow.clone().sub(shoulder).normalize()
    part(g, sole, trim, band.x, band.y, band.z, 1.96, 0.64, 1.98).quaternion.setFromUnitVectors(up, direction)
    round(g, denim, elbow, 1.54, 1.67, 1.58)
    fabric(g, denim, elbow, hand, 1.54)
    const reach = hand.clone().sub(elbow).normalize()
    if (watch) {
      const wrist = hand.clone().addScaledVector(reach, -1.77)
      part(g, sole, hem, wrist.x, wrist.y, wrist.z, 1.56, 1.07, 1.56).quaternion.setFromUnitVectors(up, reach)
      box(g, trim, wrist.x, wrist.y + 1.21, wrist.z, 1.35, 0.48, 1.4)
    }
    const palm = hand.clone().addScaledVector(reach, 0.82)
    round(g, glove, palm, 1.08, 1.68, 1.13).quaternion.setFromUnitVectors(up, reach)
    round(g, glove, palm.clone().add(vec(-s * 0.88, 0.04, 0.62)), 0.5, 0.87, 0.57)
    return palm
  }
  function helmet(body, turn, nod) {
    const head = frame(body, 0, 21.32, 0.68)
    head.rotation.set(nod, turn, 0, 'YXZ')
    round(head, skin, vec(0, -0.52, 0.23), 2.72, 3.69, 2.88)
    round(head, skin, vec(0, -1.03, 2.97), 0.59, 0.78, 0.62)
    round(head, hem, vec(0, 0, -0.61), 2.88, 3.11, 2.65)
    for (const s of [-1, 1]) {
      round(head, skin, vec(s * 2.64, -0.37, 0.1), 0.47, 0.94, 0.62)
      beam(head, hem, vec(s * 2.78, 0.65, 0.95), vec(s * 1.72, -3.15, 1.44), 0.35)
    }
    part(head, cap, shell, 0, 0.4, -0.14, 3.38, 3.52, 3.75)
    part(head, sole, shell, 0, 0.45, 0.44, 3.68, 0.46, 4.24)
    part(head, sole, trim, 0, 0.83, 0.09, 3.54, 0.39, 3.98)
    round(head, shell, vec(0, 3.51, -0.14), 0.57, 0.62, 2.04)
  }
  function satchel(g, p) {
    const bag = frame(g, p.x, p.y, p.z)
    bag.rotation.x = -0.06
    box(bag, leather, 0, -4, 0, 3.22, 4.64, 6.94)
    box(bag, webbing, 0, -2.62, 0, 3.5, 1.46, 7.13)
    for (const s of [-1, 1]) {
      box(bag, hem, 0, -0.96, s * 1.61, 0.71, 2.05, 0.68)
      box(bag, reflector, s * 1.81, -3.2, 0, 0.23, 1.02, 1.13)
    }
    box(bag, hem, 0, 0.05, 0, 0.67, 0.67, 3.63)
  }
  function worker(id, u, v, heading, scale, hips, feet, stance, hands, kit) {
    const g = group(u, v, PI / 4 + heading)
    g.name = 'Crew ' + id
    g.position.y = 0.452
    g.scale.setScalar(scale)
    if (soviet && (id === 2 || id === 3)) {
      const yard = base.children.find(o => o.userData.crewStations)
      if (yard) {
        g.position.copy(yard.localToWorld(yard.userData.crewStations[id - 2].clone()))
        g.rotation.y = id === 2 ? PI - 0.34 : -0.27
        g.scale.multiplyScalar(0.7)
      }
    }
    for (let i = 0; i < 2; i++) leg(g, i * 2 - 1, hips, feet[i])
    round(g, canvas, vec(0, hips + 0.8, 0), 4.97, 3.28, 3.37)
    const body = frame(g, 0, hips, 0)
    const [lean, twist, turn, nod] = stance
    body.rotation.set(lean, twist, (random() - 0.5) * 0.064, 'YXZ')
    part(body, chest, denim, 0, 0.74, 0, 5.55, 15.3, 3.63)
    part(body, chest, vest, 0, 2.04, 0, 5.63, 13.61, 3.92)
    part(body, sole, hem, 0, 1.38, 0, 5.22, 1.44, 3.72)
    box(body, webbing, 0, 2.18, 3.72, 2.04, 0.96, 0.32)
    part(body, sole, trim, 0, 5.8, 0, 5.39, 0.72, 3.87)
    for (const s of [-1, 1]) {
      for (const front of [-1, 1]) {
        const ridge = vec(s * 3.09, 13.52, front * 3.31)
        beam(body, trim, vec(s * 2.31, 5.93, front * 3.61), ridge, 0.94, 0.46)
        beam(body, reflector, ridge, vec(s * 3.36, 15.78, front * 0.51), 0.87, 0.39)
      }
      box(body, webbing, s * 2.13, 7.74, 3.64, 2.42, 2.37, 0.82)
    }
    if (kit === 'pack') {
      box(body, webbing, 0, 10.43, -4.23, 7.37, 9.89, 3.72)
      box(body, leather, 0, 13.42, -4.63, 7.71, 2.22, 3.7)
      for (const s of [-1, 1]) box(body, hem, s * 2.23, 10.05, -6.14, 0.66, 9, 0.36)
    }
    tube(body, skin, 0, 16.91, 0.37, 1.81, 4.35, 1, 9)
    tube(body, denim, 0, 15.94, 0.09, 2.85, 1.72, 0.87, 10)
    helmet(body, turn, nod)
    const left = arm(body, -1, hands[0], id === 4)
    arm(body, 1, hands[1], false)
    if (kit === 'bag') satchel(body, left)
    g.traverse(o => {
      if (o.isMesh) o.userData.pose = 31 + id
    })
  }
  // Boots are lateral offset, stride and toe-off. Then torso lean, torso
  // yaw, head turn, head pitch and two independently placed wrists.
  worker(
    1,
    130,
    475,
    1.43,
    1.005,
    24.75,
    [
      [3.35, -1.18, 0],
      [3.32, 1.15, 0],
    ],
    [0.035, -0.09, 0.18, -0.08],
    [
      [-4.8, 21.8, 3.62],
      [5.41, 6.1, 7.72],
    ],
    'pack',
  )
  worker(
    2,
    120,
    515.8,
    1.88,
    0.984,
    23.12,
    [
      [2.9, 9.34, 0],
      [3.04, -9.36, 0.41],
    ],
    [0.082, 0.23, -0.27, 0.1],
    [
      [-7.54, 0.22, -4.65],
      [5.92, 3.48, 7.51],
    ],
    'pack',
  )
  worker(
    3,
    186,
    510.5,
    1.26,
    0.974,
    24.6,
    [
      [3.61, 1.87, 0],
      [3.58, -1.43, 0],
    ],
    [0.059, 0.09, 0.16, 0.03],
    [
      [-5.71, 4.25, 4.17],
      [5.46, 13.13, 10.89],
    ],
    'pack',
  )
  worker(
    4,
    1121,
    839.9,
    1.77,
    1.008,
    23.7,
    [
      [3.04, 6.45, 0],
      [2.99, -6.92, 0.22],
    ],
    [0.091, -0.14, 0.11, 0.24],
    [
      [-2.2, 7.56, 7.39],
      [1.44, 7.1, 7.33],
    ],
    'pack',
  )
  worker(
    5,
    1182,
    781.3,
    2.72,
    1.018,
    24.49,
    [
      [4.67, 2.26, 0],
      [4.12, -2.96, 0],
    ],
    [0.04, -0.04, 0.47, 0.031],
    [
      [-7.41, 0.03, 1.28],
      [5.4, 4.43, 5.5],
    ],
    'bag',
  )
  worker(
    6,
    1355,
    721.4,
    1.1,
    1.005,
    23.23,
    [
      [3.15, -7.41, 0.55],
      [2.77, 7.85, 0],
    ],
    [0.118, 0.18, -0.26, 0.046],
    [
      [-6.3, 11.05, 8.52],
      [7.42, 0.61, -4.2],
    ],
    'pack',
  )
}
