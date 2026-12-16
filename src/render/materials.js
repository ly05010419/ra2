// The lighting material and its specialised variants. All variants share
// uniforms and shader stages; defines select the branches each one compiles.
import lightingVertex from './shaders/lighting.vert.glsl?raw'
import lightingFragment from './shaders/lighting.frag.glsl?raw'
import coastBakeVertex from './shaders/coast-bake.vert.glsl?raw'
import coastBakeFragment from './shaders/coast-bake.frag.glsl?raw'
import mobileShadowFragment from './shaders/mobile-shadow.frag.glsl?raw'
import '../world/index.js'
import * as T from 'three'
import { makeMilledMap, makeShelterMap, makeTemperMap, samples } from '../world/calibration/finishes.js'
import { makePanelMap } from '../world/calibration/panels.js'
import { profileMap } from '../world/calibration/profiles.js'
import { bayMap, stations } from '../world/calibration/sections.js'
import { nurseryMap } from '../world/calibration/nursery.js'
import { base, vec } from '../engine/kit.js'
import { soviet } from '../faction.js'
import { yardField } from '../world/buildings/yard-field.js'
import { world } from '../world/index.js'
import { composeShader } from './shaders/compose.js'
import {
  climate,
  coastFieldReady,
  coating,
  excludeMoving,
  intensity,
  pass,
  spectrum,
  strides,
  sunlight,
  terrainLightReady,
  time,
  unitMotion,
} from './uniforms.js'
import { coastField, emptyDepth, lamp, movingLamp, shadowTiles, terrainLightMap } from './targets.js'
import { lobeRamp, lobeTable, makeWaveCells, noiseMap } from './textures.js'
const dock = base.getObjectByName('盟军船厂')
export const lighting = new T.ShaderMaterial({
  side: T.DoubleSide,
  uniforms: {
    ...(soviet
      ? yardField(base.getObjectByName('装配厂 · 苏军建造厂'))
      : { ...yardField(dock, vec(224, 160, 208), 3), moorings: { value: new Float32Array(dock.userData.moorings) } }),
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
export const vegetationLighting = new T.ShaderMaterial({
  side: lighting.side,
  uniforms: lighting.uniforms,
  defines: { LIVE_RENDERING: 1, VEGETATION_ONLY: 1 },
  vertexShader: lighting.vertexShader,
  fragmentShader: lighting.fragmentShader,
})
export const terrainBakeLighting = new T.ShaderMaterial({
  side: lighting.side,
  uniforms: lighting.uniforms,
  defines: { LIVE_RENDERING: 1, GROUND_BAKE: 1 },
  vertexShader: lighting.vertexShader,
  fragmentShader: lighting.fragmentShader,
})
export const coastBaker = new T.Scene()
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
export const batchMaterials = world.children.map(batch => ({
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
export const mobileShadowLighting = new T.ShaderMaterial({
  side: lighting.side,
  uniforms: lighting.uniforms,
  defines: { MOBILE_SHADOW: 1 },
  vertexShader: lighting.vertexShader,
  fragmentShader: composeShader(mobileShadowFragment),
})
export const fittedShadowLighting = new T.ShaderMaterial({
  side: lighting.side,
  uniforms: lighting.uniforms,
  defines: { MOBILE_SHADOW: 1, FITTED_UNIT_SHADOW: 1 },
  vertexShader: mobileShadowLighting.vertexShader,
  fragmentShader: mobileShadowLighting.fragmentShader,
})
