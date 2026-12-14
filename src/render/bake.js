// One-off bakes of static sun shadows, canopy depth, terrain light and coast field.
import { scene } from '../engine/kit.js'
import { coastFieldReady, excludeMoving, pass, terrainLightReady } from './uniforms.js'
import { canopy, coastField, emptyDepth, lamp, terrainLightMap } from './targets.js'
import { batchMaterials, coastBaker, lighting, setLiveMaterials, terrainBakeLighting } from './materials.js'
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
export function bakeTerrainLight(renderer, camera) {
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
