// Asphalt chips, wind-bent brier over the wall, slab splinters and the seaward grasses.
import * as T from 'three'
// Chips of fractured asphalt have broken off around the low wet spots.
import { PI, R, part, vec } from '../../../engine/kit.js'
import { grass, jitter, lowColors, natural, sample, site, stream } from './shared.js'
import { brush, clump, meadow, petals, stem } from './meadow.js'
import { fragment, rubble } from './apron.js'
import { fragments } from './plates.js'
stream.seed(28285)
for (const [u, v, w, d, n] of [
  [729, 217, 23.4, 21.2, 38],
  [739, 291, 16.7, 14.4, 31],
  [738.5, 337.5, 12.8, 9.4, 28],
]) {
  for (let i = 0; i < n; i++) {
    const k = i * 2.39996,
      t = (i % 7 ? 1.03 : 1.37) + 0.46 * jitter()
    const p = site(u, v, 0.63).add(natural(k, w * t))
    p.z += (d - w) * Math.sin(k) * t
    const size = (0.75 + 0.81 * sample()) * (i % 7 ? 1.1 : 0.71)
    const color = i % 11 ? 0x43392c : 0xe0d5c6
    const chip = part(meadow, fragment, color, p.x, p.y, p.z, size * 1.52, size * 0.46, size)
    chip.rotation.set(0.24 * jitter(), PI / 2 - k + 0.89 * jitter(), 0.17 * jitter())
    chip.userData.pose = 95
  }
  for (let i = 0; i < 5; i++) {
    const k = i * 2.4,
      t = w + 3 + sample() * 8
    rubble(u + t * R * Math.cos(k), v + t * R * Math.sin(k), 4, 5.3)
  }
}

// Sea winds have bent the woody stems back over the old wall. Growth
// is dense at the base, thinning to individual shoots at the top.
stream.seed(2341)
const brier = brush(13)
stream.seed(831765)
for (const [u, v, w, h] of [
  [1102, 744, 31, 86],
  [1124, 744, 30, 98],
  [1080, 744, 27, 52],
  [1202, 678, 15, 51],
  [1227, 680, 16, 42],
]) {
  const root = site(u, v)
  for (let i = 0; i < 9; i++) {
    const k = i * 2.39996,
      t = Math.sqrt(i / 9)
    const start = root.clone().add(natural(k, t * w * 0.39))
    const joint = start.clone().add(natural(k, t * w * 0.21, h * (0.18 + 0.16 * sample())))
    const end = root.clone().add(natural(k, t * w, h * (0.86 + 0.25 * jitter() - 0.35 * t * t)))
    const tip = joint.clone().lerp(end, 0.89)
    stem(start, joint, 0.49)
    stem(joint, tip, 0.38)
    const shade = i % 2 ? 0x414923 : 0x444e27
    const color = t > 0.6 ? 0x515326 : i % 2 ? 0x565c34 : 0x6d6f49
    const r = w * (0.28 + sample() * 0.27),
      height = h * (0.25 + 0.17 * sample())
    if (i % 2 === 0)
      part(
        meadow,
        brier,
        0x444e27,
        joint.x,
        joint.y - height * 0.82,
        joint.z,
        r * 1.11,
        height * 1.23,
        r * 1.11,
      ).rotation.y = -k
    if (v > 700)
      part(
        meadow,
        petals,
        i % 4 ? 0x565c34 : 0x6d6f49,
        end.x,
        end.y,
        end.z,
        r * 0.89,
        height * 0.65,
        r * 0.89,
      ).rotation.y = k
    part(meadow, brier, shade, tip.x, tip.y - height * 0.72, tip.z, r * 1.14, height * 0.92, r * 1.14).rotation.y = k
    part(meadow, brier, color, end.x, end.y - height * 0.55, end.z, 0.73 * r, height, 0.73 * r).rotation.y = -k
  }
}

// Splinters on the broken ends of the older slabs.
stream.seed(94035)
const support = new T.Raycaster(vec(0, 12, 0), vec(0, -1, 0))
for (const [u, v, r] of [
  [688, -450, 7],
  [695, -453, 9],
  [713, -451, 11],
  [737, -450, 14],
  [741, -439, 9],
]) {
  for (let i = 0; i < 17; i++) {
    const k = i * 2.4,
      t = Math.sqrt(sample())
    const p = site(u + r * t * Math.cos(k), v + r * t * Math.sin(k), 12)
    support.ray.origin.copy(p)
    const below = support.intersectObjects(fragments, false)[0]
    if (!below) continue
    p.y = below.point.y
    const size = 0.66 + sample() ** 3 * 1.25
    const c = i % 4 ? 0xb6a892 : 0xeaddcc
    const chip = part(meadow, fragment, c, p.x, p.y, p.z, size, 0.38 * size, size * 0.72)
    chip.rotation.set(0.39 * jitter(), k, 0.45 * jitter())
    chip.userData.pose = 95
  }
}

// Windblown soil has caught between the settled stones at the open end.
stream.seed(344113)
for (let i = 0; i < 462; i++) {
  const u = 1336 + 125 * sample(),
    v = -333 + 190 * sample()
  if ((u < 1402 && v < -310) || (v < -321 && u < 1418) || (u < 1360 && v < -287)) continue
  const r = 7.5 + 9 * sample()
  const color = lowColors[i % lowColors.length]
  clump(u, v, r, r * (0.61 + 0.56 * sample()), color)
}
stream.seed(62871)
for (let i = 0; i < 21; i++) {
  const u = 1455 + sample() * 26,
    v = -337 + sample() * 51
  const r = 6 + sample() * 8
  clump(u, v, r, r * (0.76 + 0.66 * sample()), i % 2 ? 0x414923 : 0x444e27, brier)
}

// Small gaps in the shade around the roots at the bend.
stream.seed(553197)
for (let i = 0; i < 118; i++) {
  const u = 1451 + 85 * sample(),
    v = 763 + 53 * sample()
  const r = 6 + sample() * 6
  clump(u, v, r, r * (0.5 + 0.32 * sample()), grass[i % grass.length])
}
