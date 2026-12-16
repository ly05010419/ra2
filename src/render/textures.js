// Procedural lookup textures: lattice noise and lobe ramps.
import * as T from 'three'
// Repeat a tile of random lattice values for live material noise. Filtering
// at the smoothed lattice coordinate replaces four hashes per noise sample.
import { makeLobeMap } from '../world/calibration/finishes.js'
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
export const noiseMap = makeNoiseMap()
export const lobeTable = makeLobeMap()
// The coefficients in the source book are signed multiples of 1/255.
// Bias them into RGBA8 so hardware interpolation preserves the same ramp.
export const lobeRamp = new T.DataTexture(
  Uint8Array.from(lobeTable.image.data, value => Math.round(value * 255) + 128),
  lobeTable.image.width,
  lobeTable.image.height,
)
lobeRamp.minFilter = lobeRamp.magFilter = T.LinearFilter
lobeRamp.needsUpdate = true
