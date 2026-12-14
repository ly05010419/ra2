import lightingVertex from './shaders/lighting.vert.glsl?raw'
import lightingFragment from './shaders/lighting.frag.glsl?raw'
import coastBakeVertex from './shaders/coast-bake.vert.glsl?raw'
import coastBakeFragment from './shaders/coast-bake.frag.glsl?raw'
import mobileShadowFragment from './shaders/mobile-shadow.frag.glsl?raw'
import vaporVertex from './shaders/vapor.vert.glsl?raw'
import vaporFragment from './shaders/vapor.frag.glsl?raw'
import lensVertex from './shaders/lens.vert.glsl?raw'
import lensFragment from './shaders/lens.frag.glsl?raw'
import { composeShader } from './shaders/compose.js'
import '../world/index.js'
import climateData from '../data/climate.json'
import skySpectrum from '../data/sky-spectrum.json'
import * as T from 'three'
import { rand, scene } from '../engine/kit.js'
import { makeLobeMap, makeMilledMap, makeShelterMap, makeTemperMap, samples } from '../world/calibration/finishes.js'
import { makePanelMap } from '../world/calibration/panels.js'
import { profileData, profileMap } from '../world/calibration/profiles.js'
import { bayCount, bayData, bayMap, bayWidth, stationData, stations } from '../world/calibration/sections.js'
import { nurseryMap } from '../world/calibration/nursery.js'
import { world } from '../world/index.js'
export const time = { value: 0 },
  pass = { value: 0 }
// Shared physical controls for the coast, ground cover, paved surfaces
// and sky light. All terms belong to materials or lighting, in world space.
const climate = { value: new Float32Array(climateData) }
const spectrum = { value: new Float32Array(skySpectrum) }
export const sunlight = { value: new T.Vector2(1.464, 2.3435) }
export const intensity = { value: new T.Vector2(1.2137452, 1.0668196) }
// Insulated sheet, vent, crane, hangar, ducts, generator, stack, loading dock,
// refinery, barracks. Values are shared across complete material families.
export const coating = {
  value: new Float32Array([
    0.038, 0.028, -0.036, 0.014, 0.006, 0, -0.082, -0.002, 0.014, -0.03, -0.098, 0.022, 0.006, -0.004, -0.036, -0.012,
    0.01, -0.046, -0.078, 0.016, -0.062, -0.016, -0.072, -0.012, 0, 0.02, -0.064, 0.046, 0, 0.004, -0.082, -0.008,
    -0.002, -0.062, -0.018, 0.06, -0.028, -0.02, 0.018, 0.018, -0.014, -0.042, -0.024, 0.006, -0.046, 0.006, 0.038, 0,
    -0.042, -0.09, 0.002, 0.012, 0.046, 0.032, 0.066, -0.008, 0.016, -0.06, 0.076, 0.008, 0.044, 0.012, -0.034, 0.012,
    0.02, -0.008, -0.002, 0.01, -0.018, -0.014, -0.018, -0.006, -0.004, 0.066, 0.026, 0.02, -0.022, -0.026, -0.136,
    -0.002,
  ]),
}
const lamp = new T.WebGLRenderTarget(4096, 4096, { minFilter: T.NearestFilter, magFilter: T.NearestFilter })
const canopy = new T.WebGLRenderTarget(3072, 3072, { minFilter: T.NearestFilter, magFilter: T.NearestFilter })
const emptyDepth = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, T.RGBAFormat, T.UnsignedByteType)
emptyDepth.needsUpdate = true
export const unitMotion = { value: Array.from({ length: 13 }, () => new T.Matrix4()) }
export const strides = { value: Array.from({ length: 6 }, () => new T.Vector4()) }
const movingLamp = new T.WebGLRenderTarget(2048, 2048, { minFilter: T.NearestFilter, magFilter: T.NearestFilter })
for (const target of [lamp, movingLamp]) {
  const depth = new T.DepthTexture(target.width, target.height, T.UnsignedIntType)
  depth.compareFunction = T.LessEqualCompare
  depth.minFilter = depth.magFilter = T.LinearFilter
  target.depthTexture = depth
}
const terrainLightMap = new T.WebGLRenderTarget(4096, 4096)
const terrainLightReady = { value: false }
const coastField = new T.WebGLRenderTarget(2048, 2048, { depthBuffer: false })
const coastFieldReady = { value: false }
const shadowTileCount = 32
const shadowTileData = new Uint8Array(shadowTileCount * shadowTileCount)
const shadowTiles = new T.DataTexture(shadowTileData, shadowTileCount, shadowTileCount, T.RedFormat)
const excludeMoving = { value: false }
// Repeat a tile of random lattice values for live material noise. Filtering
// at the smoothed lattice coordinate replaces four hashes per noise sample.
function makeNoiseMap() {
  const size = 256,
    values = new Uint8Array(size * size)
  let seed = 0x143ca2bd
  for (let i = 0; i < values.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    values[i] = seed >>> 24
  }
  const texture = new T.DataTexture(values, size, size, T.RedFormat)
  texture.minFilter = texture.magFilter = T.LinearFilter
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.needsUpdate = true
  return texture
}
const noiseMap = makeNoiseMap()
const lobeTable = makeLobeMap()
// The coefficients in the source book are signed multiples of 1/255.
// Bias them into RGBA8 so hardware interpolation preserves the same ramp.
const lobeRamp = new T.DataTexture(
  Uint8Array.from(lobeTable.image.data, value => Math.round(value * 255) + 128),
  lobeTable.image.width,
  lobeTable.image.height,
)
lobeRamp.minFilter = lobeRamp.magFilter = T.LinearFilter
lobeRamp.needsUpdate = true
function makeWaveCells(noise) {
  const { data, width } = noise.image
  const corners = new Uint8Array(data.length * 4)
  for (let y = 0; y < width; y++) {
    const row = y * width,
      nextRow = ((y + 1) % width) * width
    for (let x = 0; x < width; x++) {
      const nextX = (x + 1) % width,
        i = 4 * (row + x)
      corners[i] = data[row + x]
      corners[i + 1] = data[row + nextX]
      corners[i + 2] = data[nextRow + x]
      corners[i + 3] = data[nextRow + nextX]
    }
  }
  const texture = new T.DataTexture(corners, width, width)
  texture.needsUpdate = true
  return texture
}
export const lighting = new T.ShaderMaterial({
  side: T.DoubleSide,
  uniforms: {
    time,
    pass,
    unitMotion,
    strides,
    excludeMoving,
    unitShadows: { value: emptyDepth },
    unitDepth: { value: movingLamp.depthTexture },
    sunDepth: { value: lamp.depthTexture },
    shadowTiles: { value: shadowTiles },
    drawUnitShadows: { value: false },
    terrainLightReady,
    terrainLightMap: { value: terrainLightMap.texture },
    coastFieldReady,
    coastField: { value: coastField.texture },
    sunlight,
    intensity,
    climate,
    spectrum,
    coating,
    noiseMap: { value: noiseMap },
    waveCells: { value: makeWaveCells(noiseMap) },
    temperMap: { value: makeTemperMap() },
    panelMap: { value: makePanelMap() },
    milledMap: { value: makeMilledMap() },
    shelterMap: { value: makeShelterMap() },
    lobeMap: { value: lobeTable },
    lobeRamp: { value: lobeRamp },
    stations: { value: stations },
    bayMap: { value: bayMap },
    nurseryMap: { value: nurseryMap },
    samples: { value: samples },
    profileMap: { value: profileMap },
    shadows: { value: emptyDepth },
    heights: { value: emptyDepth },
  },
  vertexShader: composeShader(lightingVertex),
  fragmentShader: composeShader(lightingFragment),
})
const liveLighting = new T.ShaderMaterial({
  side: lighting.side,
  uniforms: lighting.uniforms,
  defines: { LIVE_RENDERING: 1, RAPID_MATERIAL: 1 },
  vertexShader: lighting.vertexShader,
  fragmentShader: lighting.fragmentShader,
})
const structureLighting = new T.ShaderMaterial({
  side: lighting.side,
  uniforms: lighting.uniforms,
  defines: { LIVE_RENDERING: 1, STRUCTURES_ONLY: 1 },
  vertexShader: lighting.vertexShader,
  fragmentShader: lighting.fragmentShader,
})
// Large assemblies keep their calibrated shading. An assembly ID that is
// constant for the entire draw lets the GPU discard the other buildings'
// material and lighting branches.
const fixedStructureLighting = new Map(
  [41, 44, 48, 50, 65, 66, 78, 79].map(id => [
    id,
    new T.ShaderMaterial({
      side: lighting.side,
      uniforms: lighting.uniforms,
      defines: { LIVE_RENDERING: 1, STRUCTURES_ONLY: 1, FIXED_STRUCTURE_POSE: id + '.0' },
      vertexShader: lighting.vertexShader,
      fragmentShader: lighting.fragmentShader,
    }),
  ]),
)
const terrainLighting = new T.ShaderMaterial({
  side: lighting.side,
  uniforms: lighting.uniforms,
  defines: { LIVE_RENDERING: 1, TERRAIN_ONLY: 1 },
  vertexShader: lighting.vertexShader,
  fragmentShader: lighting.fragmentShader,
})
const vegetationLighting = new T.ShaderMaterial({
  side: lighting.side,
  uniforms: lighting.uniforms,
  defines: { LIVE_RENDERING: 1, VEGETATION_ONLY: 1 },
  vertexShader: lighting.vertexShader,
  fragmentShader: lighting.fragmentShader,
})
const terrainBakeLighting = new T.ShaderMaterial({
  side: lighting.side,
  uniforms: lighting.uniforms,
  defines: { LIVE_RENDERING: 1, GROUND_BAKE: 1 },
  vertexShader: lighting.vertexShader,
  fragmentShader: lighting.fragmentShader,
})
const coastBaker = new T.Scene()
const coastBakeMesh = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    defines: { LIVE_RENDERING: 1, COAST_BAKE: 1 },
    uniforms: { spectrum, noiseMap: { value: noiseMap } },
    vertexShader: composeShader(coastBakeVertex),
    fragmentShader: composeShader(coastBakeFragment),
  }),
)
coastBakeMesh.frustumCulled = false
coastBaker.add(coastBakeMesh)
const batchMaterials = world.children.map(batch => ({
  batch,
  original: batch.material,
  live: batch.userData.terrain
    ? terrainLighting
    : batch.userData.vegetation
      ? vegetationLighting
      : batch.userData.structures
        ? (fixedStructureLighting.get(batch.userData.structurePose) ?? structureLighting)
        : liveLighting,
}))
let usingLiveMaterials = false
export function setLiveMaterials(enabled) {
  if (enabled === usingLiveMaterials) return
  usingLiveMaterials = enabled
  for (const { batch, original, live } of batchMaterials) batch.material = enabled ? live : original
}
const mobileShadowLighting = new T.ShaderMaterial({
  side: lighting.side,
  uniforms: lighting.uniforms,
  defines: { MOBILE_SHADOW: 1 },
  vertexShader: lighting.vertexShader,
  fragmentShader: composeShader(mobileShadowFragment),
})
const fittedShadowLighting = new T.ShaderMaterial({
  side: lighting.side,
  uniforms: lighting.uniforms,
  defines: { MOBILE_SHADOW: 1, FITTED_UNIT_SHADOW: 1 },
  vertexShader: mobileShadowLighting.vertexShader,
  fragmentShader: mobileShadowLighting.fragmentShader,
})
// A hull's fit is constant under the gameplay rig. Apply the same section
// and assembly fit once, then update only the unit pose in the live pass.
function fitShadowHull(point, id) {
  const station = id * 76
  let x = (point.x - stationData[station]) / stationData[station + 4]
  let y = (point.y - stationData[station + 1]) / stationData[station + 5]
  let z = (point.z - stationData[station + 2]) / stationData[station + 6]
  if (stationData[station + 3] > 0.5) {
    const offset = (u, axis) => {
      const i = Math.max(0, Math.min(15, Math.floor(u)))
      const k = station + 8 + 4 * i + axis
      return T.MathUtils.lerp(stationData[k], stationData[k + 4], T.MathUtils.clamp(u - i, 0, 1))
    }
    point.x += offset(x, 0)
    point.y += offset(y, 1)
    point.z += offset(z, 2)
    const start = id * bayWidth * 4
    if (bayData[start + 3] > 0.5) {
      const unit = (bayCount - 1) / 16
      x = T.MathUtils.clamp(x * unit, 0, bayCount - 1)
      y = T.MathUtils.clamp(y * unit, 0, bayCount - 1)
      z = T.MathUtils.clamp(z * unit, 0, bayCount - 1)
      const i = Math.min(Math.floor(x), bayCount - 2),
        j = Math.min(Math.floor(y), bayCount - 2),
        k = Math.min(Math.floor(z), bayCount - 2)
      const fx = x - i,
        fy = y - j,
        fz = z - k
      const base = start + 4 * (i + bayCount * (j + k * bayCount))
      for (let dz = 0; dz < 2; dz++)
        for (let dy = 0; dy < 2; dy++)
          for (let dx = 0; dx < 2; dx++) {
            const n = base + 4 * (dx + dy * bayCount + dz * bayCount * bayCount)
            const weight = (dx ? fx : 1 - fx) * (dy ? fy : 1 - fy) * (dz ? fz : 1 - fz)
            point.x += weight * bayData[n]
            point.y += weight * bayData[n + 1]
            point.z += weight * bayData[n + 2]
          }
    }
  }
  const start = id * 16,
    height = profileData[start + 2]
  if (height < 1) return
  const t = point.y / height,
    arc = T.MathUtils.clamp(t, 0, 1)
  const a = T.MathUtils.clamp((t - 0.29) / 0.66, 0, 1),
    top = a * a * (3 - 2 * a)
  const px = profileData[start],
    pz = profileData[start + 1],
    angle = profileData[start + 7]
  const cos = Math.cos(angle),
    sin = Math.sin(angle)
  x = (point.x - px) * (1 + profileData[start + 8] + profileData[start + 10] * top) + profileData[start + 13] * top
  z = (point.z - pz) * (1 + profileData[start + 9] + profileData[start + 11] * top) + profileData[start + 14] * top
  point.x = cos * x + sin * z + px + profileData[start + 4]
  point.z = cos * z - sin * x + pz + profileData[start + 5]
  point.y =
    point.y * (1 + profileData[start + 6]) +
    4 * profileData[start + 12] * arc * (1 - arc) +
    profileData[start + 15] * top
}
// Merge the per-part draws into one caster. The vertex shader still applies
// the same hull transforms and infantry gait used in the camera pass.
export function makeUnitCasters() {
  const casters = new T.Scene()
  const transform = new T.Matrix4(),
    color = new T.Color(),
    point = new T.Vector3()
  let vertexCount = 0,
    indexCount = 0
  for (const batch of world.children) {
    const count = batch.userData.mobile.length,
      geometry = batch.geometry
    vertexCount += geometry.attributes.position.count * count
    indexCount += (geometry.index?.count ?? geometry.attributes.position.count) * count
  }
  const positions = new Float32Array(vertexCount * 3),
    poses = new Uint8Array(vertexCount)
  const fittedPositions = new Float32Array(positions.length)
  const triangles = new Uint32Array(indexCount)
  const bounds = new Map()
  let offset = 0,
    element = 0
  for (const batch of world.children) {
    const geometry = batch.geometry,
      position = geometry.attributes.position,
      index = geometry.index
    for (const source of batch.userData.mobile) {
      batch.getMatrixAt(source, transform)
      batch.getColorAt(source, color)
      const pose = Math.floor(color.g / 2)
      poses.fill(pose, offset, offset + position.count)
      if (!bounds.has(pose)) bounds.set(pose, new T.Box3())
      const box = bounds.get(pose)
      for (let i = 0; i < position.count; i++) {
        point.fromBufferAttribute(position, i).applyMatrix4(transform)
        box.expandByPoint(point)
        point.toArray(positions, (offset + i) * 3)
        if (pose >= 52) fitShadowHull(point, pose)
        point.toArray(fittedPositions, (offset + i) * 3)
      }
      const length = index?.count ?? position.count
      for (let i = 0; i < length; i++) triangles[element++] = offset + (index ? index.getX(i) : i)
      offset += position.count
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3))
  geometry.setAttribute('shadowPose', new T.BufferAttribute(poses, 1))
  geometry.setIndex(new T.BufferAttribute(triangles, 1))
  const fitted = weldUnitCasters(fittedPositions, poses, triangles)
  const caster = new T.Mesh(geometry, mobileShadowLighting)
  caster.frustumCulled = false
  casters.add(caster)
  casters.userData.original = geometry
  casters.userData.fitted = fitted
  // Include the fitted hull dimensions and the full swing of infantry
  // animation in the conservative broad phase for shadow texture lookups.
  casters.userData.bounds = Array.from(bounds, ([pose, box]) => ({
    index: pose >= 52 ? pose - 52 : pose - 32 + 7,
    box: box.expandByScalar(pose >= 52 ? 48 : 14),
  }))
  return casters
}
// Surface materials and normals split vertices in the visible model. The
// depth pass can share those vertices when position and unit pose agree.
function weldUnitCasters(positions, poses, triangles) {
  const remap = new Uint32Array(poses.length),
    welded = new Map()
  let count = 0
  for (let i = 0; i < poses.length; i++) {
    const j = i * 3,
      x = positions[j],
      y = positions[j + 1],
      z = positions[j + 2],
      pose = poses[i]
    const key = pose + ',' + x + ',' + y + ',' + z
    let vertex = welded.get(key)
    if (vertex === undefined) {
      vertex = count++
      welded.set(key, vertex)
    }
    remap[i] = vertex
  }
  const points = new Float32Array(count * 3),
    ids = new Uint8Array(count)
  for (let i = 0; i < poses.length; i++) {
    const from = i * 3,
      to = remap[i] * 3
    ids[remap[i]] = poses[i]
    points[to] = positions[from]
    points[to + 1] = positions[from + 1]
    points[to + 2] = positions[from + 2]
  }
  const indices = count <= 65536 ? new Uint16Array(triangles.length) : new Uint32Array(triangles.length)
  for (let i = 0; i < triangles.length; i++) indices[i] = remap[triangles[i]]
  const mesh = new T.BufferGeometry()
  mesh.setAttribute('position', new T.BufferAttribute(points, 3))
  mesh.setAttribute('shadowPose', new T.BufferAttribute(ids, 1))
  mesh.setIndex(new T.BufferAttribute(indices, 1))
  return mesh
}
const projectedBox = new T.Box3()
const solarProjection = new T.Matrix4()
function updateShadowTiles(casters) {
  shadowTileData.fill(0)
  const light = sunlight.value
  const projectTile = x => Math.floor((x / 3100 + 0.5) * shadowTileCount)
  let xMin = shadowTileCount,
    yMin = shadowTileCount,
    xMax = 0,
    yMax = 0
  for (const { index, box } of casters.userData.bounds) {
    const m = unitMotion.value[index].elements
    solarProjection.set(
      m[0] + light.x * m[1],
      m[4] + light.x * m[5],
      m[8] + light.x * m[9],
      m[12] + light.x * m[13],
      0,
      1,
      0,
      0,
      m[2] + light.y * m[1],
      m[6] + light.y * m[5],
      m[10] + light.y * m[9],
      m[14] + light.y * m[13],
      0,
      0,
      0,
      1,
    )
    projectedBox.copy(box).applyMatrix4(solarProjection).expandByScalar(6)
    const left = Math.max(0, projectTile(projectedBox.min.x))
    const right = Math.min(shadowTileCount - 1, projectTile(projectedBox.max.x))
    const top = Math.max(0, projectTile(projectedBox.min.z))
    const bottom = Math.min(shadowTileCount - 1, projectTile(projectedBox.max.z))
    if (right < left || bottom < top) continue
    xMin = Math.min(xMin, left)
    xMax = Math.max(xMax, right + 1)
    yMin = Math.min(yMin, top)
    yMax = Math.max(yMax, bottom + 1)
    for (let row = top; row <= bottom; row++)
      shadowTileData.fill(255, row * shadowTileCount + left, row * shadowTileCount + right + 1)
  }
  shadowTiles.needsUpdate = true
  const tileSize = movingLamp.width / shadowTileCount
  // Only these tiles are sampled in realtime. Clear and redraw their
  // union so a moving unit cannot leave depth behind in a visible tile.
  movingLamp.scissor.set(
    xMin * tileSize,
    yMin * tileSize,
    Math.max(0, xMax - xMin) * tileSize,
    Math.max(0, yMax - yMin) * tileSize,
  )
}
export function bakeUnitShadows(renderer, camera, casters, realtime = false) {
  updateShadowTiles(casters)
  movingLamp.scissorTest = realtime
  const caster = casters.children[0]
  caster.geometry = realtime ? casters.userData.fitted : casters.userData.original
  caster.material = realtime ? fittedShadowLighting : mobileShadowLighting
  pass.value = 1
  renderer.setClearColor(0x000000)
  const shadowMap = lighting.uniforms.unitShadows
  shadowMap.value = emptyDepth
  renderer.setRenderTarget(movingLamp)
  renderer.render(casters, camera)
  renderer.setRenderTarget(null)
  shadowMap.value = movingLamp.texture
  pass.value = 0
  lighting.uniforms.drawUnitShadows.value = true
}
export function bake(renderer, camera, sunOnly = false) {
  terrainLightReady.value = false
  setLiveMaterials(false)
  lighting.uniforms.shadows.value = emptyDepth
  lighting.uniforms.heights.value = emptyDepth
  scene.overrideMaterial = lighting
  excludeMoving.value = true
  renderer.setClearColor(0x000000)
  for (const [i, target] of [
    [1, lamp],
    [2, canopy],
  ]) {
    if (i === 2 && sunOnly) break
    pass.value = i
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
  }
  renderer.setRenderTarget(null)
  pass.value = 0
  excludeMoving.value = false
  lighting.uniforms.shadows.value = lamp.texture
  lighting.uniforms.heights.value = canopy.texture
}
// Cache the static diffuse response of the actual terrain surfaces in world
// coordinates. The camera, ripples, and unit shadows still render each frame.
function bakeTerrainLight(renderer, camera) {
  const scissor = renderer.getScissorTest()
  renderer.setScissorTest(false)
  if (!coastFieldReady.value) {
    renderer.setRenderTarget(coastField)
    renderer.render(coastBaker, camera)
    coastFieldReady.value = true
  }
  renderer.setClearColor(0, 0)
  scene.overrideMaterial = terrainBakeLighting
  for (const { batch } of batchMaterials) batch.visible = batch.userData.terrain || batch.userData.paving
  renderer.setRenderTarget(terrainLightMap)
  renderer.render(scene, camera)
  renderer.setRenderTarget(null)
  for (const { batch } of batchMaterials) batch.visible = true
  scene.overrideMaterial = lighting
  renderer.setScissorTest(scissor)
  renderer.setClearColor(0x090c10, 1)
  terrainLightReady.value = true
}

// Wind carries steam away from each stack in world space. A depth-tested
// cloud of soft parcels shares the opaque pass's depth buffer in every view.
const atmosphere = new T.Scene()
let renderVapor
{
  // Carry the emission point through the same station and assembly
  // dimensions as the rim. It stays centred when a stack is rescaled.
  function vent(id, p) {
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
  const anchors = [vent(65, [-809.16, 167.71, -166.48]), vent(66, [-806.26, 169.12, -269.82])]
  const geometry = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry(2, 2)
  geometry.setIndex(quad.index)
  geometry.setAttribute('position', quad.attributes.position)
  const params = [],
    origins = []
  const count = 216
  for (const xyz of anchors)
    for (let i = 0; i < count; i++) {
      origins.push(...xyz)
      params.push((i + rand()) / count, rand() * 6.28, rand() * 6.28, rand())
    }
  geometry.setAttribute('origin', new T.InstancedBufferAttribute(new Float32Array(origins), 3))
  geometry.setAttribute('drift', new T.InstancedBufferAttribute(new Float32Array(params), 4))
  geometry.instanceCount = 2 * count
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
    clouds.geometry = fullQuality ? geometry : sparse
    vapor.uniforms.coverageScale.value = fullQuality ? 1 : 3
    renderer.render(atmosphere, camera)
  }
}
// Resolve subpixel seams and narrow highlights at the end of the scene
// pass when inspecting the scene at full quality.
const optics = new T.Scene()
const sensor = new T.WebGLRenderTarget(1, 1, { minFilter: T.LinearFilter, magFilter: T.LinearFilter })
sensor.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType)
const lens = new T.ShaderMaterial({
  depthTest: false,
  depthWrite: false,
  uniforms: {
    exposureFrame: { value: sensor.texture },
    cameraDepth: { value: sensor.depthTexture },
    depthProjection: { value: new T.Vector3() },
    pixel: { value: new T.Vector2() },
  },
  vertexShader: composeShader(lensVertex),
  fragmentShader: composeShader(lensFragment),
})
const screenQuad = new T.Mesh(new T.PlaneGeometry(2, 2), lens)
screenQuad.frustumCulled = false
optics.add(screenQuad)
const screenSize = new T.Vector4()
const liveGeometry = world.children.flatMap(mesh => {
  const full = mesh.geometry,
    indices = full.userData.liveIndices
  if (!indices) return []
  const reduced = new T.BufferGeometry()
  for (const [name, attribute] of Object.entries(full.attributes)) reduced.setAttribute(name, attribute)
  reduced.setIndex(indices)
  return [{ mesh, full, reduced }]
})
const coastBatches = liveGeometry.filter(({ full }) => full.userData.coastline)
// Separate dense fields into frustum-cullable instance batches. The
// padding covers the fitted bush dimensions and full sway of the crown.
const vegetationTiles = new T.Group()
vegetationTiles.visible = false
scene.add(vegetationTiles)
const tiledVegetation = liveGeometry.filter(({ mesh }) => mesh.userData.vegetation && mesh.count >= 240)
for (const { mesh, reduced } of tiledVegetation) {
  const cells = new Map(),
    matrix = new T.Matrix4(),
    color = new T.Color()
  const stock = reduced.attributes.stock
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, matrix)
    const key = Math.floor(matrix.elements[12] / 410) + ',' + Math.floor(matrix.elements[14] / 410)
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push(i)
  }
  for (const indices of cells.values()) {
    const geometry = new T.BufferGeometry()
    for (const [name, attribute] of Object.entries(reduced.attributes)) geometry.setAttribute(name, attribute)
    geometry.setIndex(reduced.index)
    const grades = new T.InstancedBufferAttribute(new Float32Array(indices.length * 2), 2)
    geometry.setAttribute('stock', grades)
    const tile = new T.InstancedMesh(geometry, vegetationLighting, indices.length)
    for (const [i, index] of indices.entries()) {
      mesh.getMatrixAt(index, matrix)
      mesh.getColorAt(index, color)
      tile.setMatrixAt(i, matrix)
      tile.setColorAt(i, color)
      grades.setXY(i, stock.getX(index), stock.getY(index))
    }
    tile.computeBoundingSphere()
    tile.boundingSphere.radius += 92
    vegetationTiles.add(tile)
  }
}
export function drawWorld(renderer, camera, metrics, fullQuality = true, zoom = 1) {
  setLiveMaterials(!fullQuality)
  renderer.getViewport(screenSize)
  const w = screenSize.z * renderer.getPixelRatio(),
    h = screenSize.w * renderer.getPixelRatio()
  if (!fullQuality) {
    if (!terrainLightReady.value) bakeTerrainLight(renderer, camera)
    metrics?.resolution(Math.round(w), Math.round(h))
    for (const { mesh, reduced } of liveGeometry) mesh.geometry = reduced
    for (const { mesh } of coastBatches) mesh.renderOrder = 1
    const useTiles = zoom > 1.8
    if (useTiles) for (const { mesh } of tiledVegetation) mesh.visible = false
    vegetationTiles.visible = useTiles
    scene.overrideMaterial = null
    renderer.autoClear = false
    renderer.render(scene, camera)
    vegetationTiles.visible = false
    if (useTiles) for (const { mesh } of tiledVegetation) mesh.visible = true
    scene.overrideMaterial = lighting
    for (const { mesh } of coastBatches) mesh.renderOrder = 0
    for (const { mesh, full } of liveGeometry) mesh.geometry = full
    metrics?.record('scene', renderer.info.render)
    renderVapor(renderer, camera, false)
    metrics?.record('other', renderer.info.render)
    renderer.autoClear = true
    return
  }
  const sample = Math.max(1, Math.min(1.5, Math.sqrt(5400000 / (w * h))))
  sensor.setSize(Math.round(w * sample), Math.round(h * sample))
  metrics?.resolution(sensor.width, sensor.height)
  lens.uniforms.pixel.value.set(1 / w, 1 / h)
  const projection = camera.projectionMatrix.elements
  lens.uniforms.depthProjection.value.set(projection[10], projection[14], 0.5 * h * projection[5])
  renderer.setRenderTarget(sensor)
  renderer.render(scene, camera)
  // The vendored Three.js resets renderer.info on each render call.
  metrics?.record('scene', renderer.info.render)
  renderer.autoClear = false
  renderVapor(renderer, camera, true)
  metrics?.record('other', renderer.info.render)
  renderer.setRenderTarget(null)
  renderer.render(optics, camera)
  metrics?.record('other', renderer.info.render)
  renderer.autoClear = true
}
