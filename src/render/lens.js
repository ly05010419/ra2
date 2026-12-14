// Full-quality resolve pass: subpixel seams and narrow highlights.
import lensVertex from './shaders/lens.vert.glsl?raw'
import lensFragment from './shaders/lens.frag.glsl?raw'
import * as T from 'three'
// Resolve subpixel seams and narrow highlights at the end of the scene
// pass when inspecting the scene at full quality.
import { composeShader } from './shaders/compose.js'
export const optics = new T.Scene()
export const sensor = new T.WebGLRenderTarget(1, 1, { minFilter: T.LinearFilter, magFilter: T.LinearFilter })
sensor.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType)
export const lens = new T.ShaderMaterial({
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
export const screenSize = new T.Vector4()
