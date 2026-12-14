// 24° vertical field of view at 16:9 is a 48 mm full-frame equivalent.
import * as T from 'three'
import { H, PI, W, ground, vec } from '../engine/kit.js'
export const homePitch = (35.5 * PI) / 180
export const homeFocus = ground(914, 690)
export const makeCamera = () => new T.PerspectiveCamera(24, W / H, 25, 12000)
export function placeCamera(camera, focus, angle, pitch, zoom) {
  const distance = 624 / (zoom * Math.tan((camera.fov * PI) / 360))
  const direction = vec(Math.sin(angle) * Math.cos(pitch), Math.sin(pitch), Math.cos(angle) * Math.cos(pitch))
  camera.position.copy(focus).addScaledVector(direction, distance)
  camera.lookAt(focus)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
