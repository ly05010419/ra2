import * as T from 'three'
export const W = 2048,
  H = 1152,
  S = 0.5,
  C = Math.sqrt(1 - S * S),
  R = Math.SQRT1_2,
  PI = Math.PI
export const vec = (x, y, z) => new T.Vector3(x, y, z)
export function ground(u, v) {
  const a = u - W / 2,
    b = (v - H / 2) / S
  return vec((b + a) * R, 0, (b - a) * R)
}
export const scene = new T.Scene(),
  base = new T.Group()
scene.add(base)
// One shared stream for scene construction. Modules that need an
// independent sequence run inside withSeed, which restores the stream.
let seed = 47
export const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
export function withSeed(value, build) {
  const saved = seed
  seed = value
  try {
    return build()
  } finally {
    seed = saved
  }
}
export const navy = 0x203248,
  steel = 0x758693,
  blue = 0x365fa0,
  silver = 0xced4d2,
  dark = 0x20272e,
  gold = 0xe6a13e,
  black = 0x121923
const materials = new Map()
export function mat(color) {
  if (typeof color === 'object') return color
  if (!materials.has(color))
    materials.set(
      color,
      new T.MeshStandardMaterial({
        color,
        roughness: 0.72,
        metalness: [steel, silver, blue].includes(color) ? 0.28 : 0.03,
      }),
    )
  return materials.get(color)
}
export function group(x, y, yaw = 0) {
  const g = new T.Group()
  g.position.copy(ground(x, y))
  g.rotation.y = yaw
  base.add(g)
  return g
}
export function detailGroup(g) {
  g.userData.replaceWithBlender = true
  return g
}
export const cube = new T.BoxGeometry(),
  ball = new T.DodecahedronGeometry(1),
  tubes = new Map()
export function part(g, geo, col, x, y, z, w = 1, h = 1, d = 1) {
  const m = new T.Mesh(geo, mat(col))
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  g.add(m)
  return m
}
export const box = (g, c, x, y, z, w, h, d) => part(g, cube, c, x, y, z, w, h, d)
export function tube(g, c, x, y, z, r, h, top = 1, n = 24) {
  const id = n + '_' + top
  if (!tubes.has(id)) tubes.set(id, new T.CylinderGeometry(top, 1, 1, n))
  return part(g, tubes.get(id), c, x, y, z, r, h, r)
}
export function beam(g, c, a, b, w, d = w) {
  const delta = b.clone().sub(a),
    p = a.clone().lerp(b, 0.5)
  const m = box(g, c, p.x, p.y, p.z, w, delta.length(), d)
  m.quaternion.setFromUnitVectors(vec(0, 1, 0), delta.normalize())
  return m
}
