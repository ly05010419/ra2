// Uniform values shared by every lighting pass: time, sun, climate,
// calibrated coating response and the animated unit transforms.
import { soviet } from '../faction.js'
import climateData from '../data/climate.json'
import skySpectrum from '../data/sky-spectrum.json'
import * as T from 'three'
export const time = { value: 0 },
  pass = { value: 0 }
// Shared physical controls for the coast, ground cover, paved surfaces
// and sky light. All terms belong to materials or lighting, in world space.
export const climate = { value: new Float32Array(climateData) }
export const spectrum = { value: new Float32Array(skySpectrum) }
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
export const unitMotion = { value: Array.from({ length: soviet ? 15 : 13 }, () => new T.Matrix4()) }
export const strides = { value: Array.from({ length: 6 }, () => new T.Vector4()) }
export const terrainLightReady = { value: false }
export const coastFieldReady = { value: false }
export const excludeMoving = { value: false }

export const isolateModel = { value: false }
