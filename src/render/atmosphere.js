import { soviet } from '../faction.js'
// Steam from the stacks, drawn as depth-tested soft parcels.
import vaporVertex from './shaders/vapor.vert.glsl?raw'
import vaporFragment from './shaders/vapor.frag.glsl?raw'
import * as T from 'three'
// Wind carries steam away from each stack in world space. A depth-tested
// cloud of soft parcels shares the opaque pass's depth buffer in every view.
import { base, createRandom } from '../engine/kit.js'
import { profileData } from '../world/calibration/profiles.js'
import { fitPoint } from '../world/calibration/registration.js'
import { stationData } from '../world/calibration/sections.js'
import { composeShader } from './shaders/compose.js'
import { isolateModel, time } from './uniforms.js'
import { noiseMap } from './textures.js'
const atmosphere = new T.Scene()
export let renderVapor
{
  // Carry the emission point through the same station and assembly
  // dimensions as the rim. It stays centred when a stack is rescaled.
  function vent(id, p) {
    p = fitPoint(id, new T.Vector3(...p)).toArray()
    const k = 19 * id * 4
    for (let i = 0; i < 3; i++) {
      const u = (p[i] - stationData[k + i]) / stationData[k + 4 + i]
      const j = Math.max(0, Math.min(15, Math.floor(u)))
      const a = stationData[k + 8 + 4 * j + i],
        b = stationData[k + 12 + 4 * j + i]
      p[i] += a + (b - a) * Math.max(0, Math.min(1, u - j))
    }
    const [x, z, height, , dx, dz, dy, angle, sx, sz, tx, tz, mid, leanX, leanZ, lift] = profileData.slice(
      id * 16,
      id * 16 + 16,
    )
    const t = Math.max(0, Math.min(1, p[1] / height)),
      a = Math.max(0, Math.min(1, (t - 0.29) / 0.66))
    const top = a * a * (3 - 2 * a)
    const u = (p[0] - x) * (1 + sx + tx * top) + leanX * top,
      v = (p[2] - z) * (1 + sz + tz * top) + leanZ * top
    const c = Math.cos(angle),
      sn = Math.sin(angle)
    return [x + dx + u * c + v * sn, p[1] * (1 + dy) + mid * 4 * t * (1 - t) + lift * top, z + dz - u * sn + v * c]
  }
  const anchors = soviet
    ? base.getObjectByName('精炼厂 · 熔炼车间').userData.vents
    : [vent(65, [-809.16, 167.71, -166.48]), vent(66, [-806.26, 169.12, -269.82])]
  const geometry = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry(2, 2)
  geometry.setIndex(quad.index)
  geometry.setAttribute('position', quad.attributes.position)
  // Seeded where the steam parcels used to start in a shared scene-wide stream.
  const random = createRandom(779856882)
  const params = [],
    origins = []
  function plume(xyz, count, spread = 0) {
    for (let i = 0; i < count; i++) {
      if (spread) {
        const a = random() * Math.PI * 2,
          r = spread * Math.sqrt(random())
        origins.push(xyz[0] + Math.cos(a) * r, xyz[1], xyz[2] + Math.sin(a) * r)
      } else origins.push(...xyz)
      params.push((i + random()) / count, random() * 6.28, random() * 6.28, random())
    }
  }
  for (const xyz of anchors) plume(xyz, 216)
  if (soviet) {
    // Four staggered layers share the same vents, each contributing 58 parcels per tower.
    const vents = base.getObjectByName('能源站 · 三塔核电站').userData.vents
    for (let layer = 0; layer < 4; layer++) {
      for (const xyz of vents) plume(xyz, 58, 18)
    }
  }
  geometry.setAttribute('origin', new T.InstancedBufferAttribute(new Float32Array(origins), 3))
  geometry.setAttribute('drift', new T.InstancedBufferAttribute(new Float32Array(params), 4))
  geometry.instanceCount = origins.length / 3
  const vapor = new T.ShaderMaterial({
    uniforms: { time, noiseMap: { value: noiseMap }, coverageScale: { value: 1 } },
    transparent: true,
    depthWrite: false,
    depthTest: true,
    vertexShader: composeShader(vaporVertex),
    fragmentShader: composeShader(vaporFragment),
  })
  const clouds = new T.Mesh(geometry, vapor)
  clouds.frustumCulled = false
  atmosphere.add(clouds)
  const sparse = new T.InstancedBufferGeometry()
  sparse.setIndex(quad.index)
  sparse.setAttribute('position', quad.attributes.position)
  for (const [name, source, size] of [
    ['origin', origins, 3],
    ['drift', params, 4],
  ]) {
    const data = []
    for (let i = 0; i < geometry.instanceCount; i += 3) data.push(...source.slice(i * size, (i + 1) * size))
    sparse.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(data), size))
  }
  sparse.instanceCount = geometry.instanceCount / 3
  renderVapor = (renderer, camera, fullQuality) => {
    if (isolateModel.value) return
    clouds.geometry = fullQuality ? geometry : sparse
    vapor.uniforms.coverageScale.value = fullQuality ? 1 : 3
    renderer.render(atmosphere, camera)
    return true
  }
}
