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
  isolateModel,
  pass,
  spectrum,
  strides,
  sunlight,
  terrainLightReady,
  time,
  unitMotion,
} from './uniforms.js'
import { coastField, emptyDepth, lamp, movingLamp, shadowTiles, terrainLightMap } from './targets.js'
import { lobeRamp, lobeTable, noiseMap } from './textures.js'
// The waterline and the finish share a world-to-hull matrix updated by movement.
function vesselFrame(name) {
  const vessel = base.getObjectByName(name)
  return { value: vessel.userData.vessel.frame.copy(vessel.matrixWorld).invert() }
}
const dock = base.getObjectByName('盟军船厂')
const refinery = base.getObjectByName('精炼厂 · 熔炼车间')
// Share one RGBA volume between up to four buildings to keep the live shader
// within WebGL's texture-unit budget. Each channel has its own local frame.
function packedFields(textureName, size, fields) {
  const data = new Uint8Array(4 * size.x * size.y * size.z)
  const uniforms = {}
  let volume
  for (const [channel, [id, name, cell]] of fields.entries()) {
    const field = yardField(base.getObjectByName(name), size, cell)
    uniforms[id + 'Frame'] = field.yardFrame
    volume = field.yardVolume.value
    const src = volume.image.data
    for (let i = 0; i < src.length; i++) data[4 * i + channel] = src[i]
  }
  volume.image.data = data
  volume.format = T.RGBAFormat
  uniforms[textureName] = { value: volume }
  return uniforms
}
export const lighting = new T.ShaderMaterial({
  side: T.DoubleSide,
  uniforms: {
    ...(soviet
      ? {
          ...packedFields('yardVolume', vec(192, 128, 176), [
            ['yard', '装配厂 · 苏军建造厂', 2],
            ['lab', '作战实验室', 10],
            ['tower', '能源站 · 东侧磁能塔', 10],
            ['tank', '车辆 1', 0.8],
          ]),
          vehicleFrames: {
            value: [1, 2, 3, 4, 5, 6, 7].map(i =>
              base
                .getObjectByName('车辆 ' + i)
                .matrixWorld.clone()
                .invert(),
            ),
          },
          towerPositions: { value: base.children.filter(o => o.name.endsWith('磁能塔')).map(o => o.position) },
          isolateModel,
          foundation: { value: refinery.userData.foundation },
          ...packedFields('monumentVolume', vec(126, 192, 126), [
            ['radar', '雷达站 · 双碟天线', 8],
            ['barracks', '营房 · 苏军兵营', 8],
            ['reactor', '能源站 · 磁能反应炉', 11],
            ['orb', '能源站 · 能量球', 11],
          ]),
          launchFrame: vesselFrame('苏军快艇'),
          cruiserFrame: vesselFrame('苏军巡洋舰'),
          fieldOilOrigins: {
            value: base.children
              .filter(g => g.userData.fieldWell)
              .sort((a, b) => a.userData.fieldWell - b.userData.fieldWell)
              .map(g => g.position),
          },
          nuclearFrame: { value: base.getObjectByName('能源站 · 三塔核电站').matrixWorld.clone().invert() },
          dishFrame: { value: base.getObjectByName('雷达主碟').matrixWorld.clone().invert() },
          auxFrame: { value: base.getObjectByName('雷达副碟').matrixWorld.clone().invert() },
          ...packedFields('factoryVolume', vec(160, 136, 240), [
            ['factory', '车库 · 战车工厂', 6],
            ['silo', '苏军发射井', 4.5],
            ['oil', '科技钻油井', 3.5],
            ['dock', '苏军船厂', 6],
          ]),
          refineryFrame: { value: refinery.matrixWorld.clone().invert() },
        }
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
