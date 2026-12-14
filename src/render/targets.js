// Render targets and data textures written by the bake passes.
import * as T from 'three'
export const lamp = new T.WebGLRenderTarget(4096, 4096, { minFilter: T.NearestFilter, magFilter: T.NearestFilter })
export const canopy = new T.WebGLRenderTarget(3072, 3072, { minFilter: T.NearestFilter, magFilter: T.NearestFilter })
export const emptyDepth = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, T.RGBAFormat, T.UnsignedByteType)
emptyDepth.needsUpdate = true
export const movingLamp = new T.WebGLRenderTarget(2048, 2048, {
  minFilter: T.NearestFilter,
  magFilter: T.NearestFilter,
})
for (const target of [lamp, movingLamp]) {
  const depth = new T.DepthTexture(target.width, target.height, T.UnsignedIntType)
  depth.compareFunction = T.LessEqualCompare
  depth.minFilter = depth.magFilter = T.LinearFilter
  target.depthTexture = depth
}
export const terrainLightMap = new T.WebGLRenderTarget(4096, 4096)
export const coastField = new T.WebGLRenderTarget(2048, 2048, { depthBuffer: false })
export const shadowTileCount = 32
export const shadowTileData = new Uint8Array(shadowTileCount * shadowTileCount)
export const shadowTiles = new T.DataTexture(shadowTileData, shadowTileCount, shadowTileCount, T.RedFormat)
