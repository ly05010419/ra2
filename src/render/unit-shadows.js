// Shadow casters for moving units and the tiled sun shadow map they update.
import * as T from 'three'
// A hull's fit is constant under the gameplay rig. Apply the same section
// and assembly fit once, then update only the unit pose in the live pass.
import { profileData } from '../world/calibration/profiles.js'
import { bayCount, bayData, bayWidth, stationData } from '../world/calibration/sections.js'
import { world } from '../world/index.js'
import { pass, sunlight, unitMotion } from './uniforms.js'
import { emptyDepth, movingLamp, shadowTileCount, shadowTileData, shadowTiles } from './targets.js'
import { fittedShadowLighting, lighting, mobileShadowLighting } from './materials.js'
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
    index: pose >= 78 ? pose - 78 + 13 : pose >= 52 ? pose - 52 : pose - 32 + 7,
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
