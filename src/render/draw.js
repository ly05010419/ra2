import { renderAirships } from './airships.js'
// Per-frame draw: chooses materials, culls vegetation tiles and composes passes.
import * as T from 'three'
import { scene } from '../engine/kit.js'
import { world } from '../world/index.js'
import { terrainLightReady } from './uniforms.js'
import { lighting, setLiveMaterials, vegetationLighting } from './materials.js'
import { bakeTerrainLight } from './bake.js'
import { renderEnergy } from './energy.js'
import { renderVapor } from './atmosphere.js'
import { lens, optics, screenSize, sensor } from './lens.js'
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
    renderAirships(renderer, camera)
    if (renderEnergy(renderer, camera)) metrics?.record('other', renderer.info.render)
    if (renderVapor(renderer, camera, false)) metrics?.record('other', renderer.info.render)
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
  renderAirships(renderer, camera)
  if (renderEnergy(renderer, camera)) metrics?.record('other', renderer.info.render)
  if (renderVapor(renderer, camera, true)) metrics?.record('other', renderer.info.render)
  renderer.setRenderTarget(null)
  renderer.render(optics, camera)
  metrics?.record('other', renderer.info.render)
  renderer.autoClear = true
}
